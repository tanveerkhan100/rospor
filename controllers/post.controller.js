import Like from '../models/like.model.js';
import Post from '../models/post.model.js';
import Comment from '../models/comment.model.js';
import { io } from '../app.js';

const createPost = async (req, res) => {
  console.log(req.body);
  const { id } = req.user;
  const { name, description, interest } = req.body;
  try {
    if (!name || !description || !interest) {
      res.status(400).json({ message: 'all fields are required' });
    }

    let imageUrl = '';
    if (req.file) {
      imageUrl = `${req.protocol}://${req.get('host')}/uploads/${
        req.file.filename
      }`;
    }

    const post = await Post.create({
      author: id,
      name,
      description,
      interest,
      image: imageUrl,
    });

    const populatedPost = await Post.findById(post._id).populate(
      'author',
      'name username avatar'
    );

    return res
      .status(201)
      .json({ message: 'post created', data: populatedPost });
  } catch (error) {
    res.status(500).json({ message: 'internal server error ' });
  }
};

// get posts
const getAllPosts = async (req, res) => {
  try {
    const { search } = req.query;

    const matchStage = {};
    if (search) {
      const searchTerm = search.trim();
      matchStage.$or = [
        { name: { $regex: searchTerm, $options: 'i' } },
        { description: { $regex: searchTerm, $options: 'i' } },
        { interest: { $regex: searchTerm, $options: 'i' } },
      ];
    }

    const userId = req.user?.id
      ? new mongoose.Types.ObjectId(req.user.id)
      : null;

    const posts = await Post.aggregate([
      { $match: matchStage },
      { $sort: { createdAt: -1, _id: -1 } },

      {
        $lookup: {
          from: 'users',
          localField: 'author',
          foreignField: '_id',
          as: 'author',
          pipeline: [{ $project: { name: 1, username: 1, avatar: 1 } }],
        },
      },
      { $unwind: '$author' },

      // likes
      {
        $lookup: {
          from: 'likes',
          localField: '_id',
          foreignField: 'postId',
          as: 'likes',
        },
      },

      {
        $lookup: {
          from: 'comments',
          let: { postId: '$_id' },
          pipeline: [
            { $match: { $expr: { $eq: ['$postId', '$$postId'] } } },
            { $sort: { createdAt: -1 } }, // newest comment first
            {
              $lookup: {
                from: 'users',
                localField: 'userId',
                foreignField: '_id',
                as: 'user',
                pipeline: [{ $project: { name: 1, username: 1, avatar: 1 } }],
              },
            },
            { $unwind: '$user' },
          ],
          as: 'comments',
        },
      },

      {
        $addFields: {
          likeCount: { $size: '$likes' },
          commentCount: { $size: '$comments' },
          likedByMe: userId ? { $in: [userId, '$likes.userId'] } : false,
        },
      },

      { $project: { likes: 0, comments: 0 } },
    ]);

    return res.status(200).json({
      success: true,
      count: posts.length,
      data: posts,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// update post
const updatePost = async (req, res) => {
  const { id } = req.user;
  const { postId } = req.params;
  const { name, interest, description } = req.body;

  try {
    const post = await Post.findById(postId);
    if (!post) {
      res.status(404).json({ message: 'post not found' });
    }

    if (post.author.toString() !== id) {
      res.status(403).json({ message: 'not allowed' });
    }

    const updatePost = await Post.findByIdAndUpdate(
      postId,
      { name, description, interest },
      { new: true }
    );

    res.status(200).json({ message: 'post updated', updatePost });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// delete post
const deletePost = async (req, res) => {
  const { id } = req.user;
  const { postId } = req.params;

  try {
    const post = await Post.findById(postId);
    if (!post) {
      res.status(404).json({ message: 'post not found' });
    }

    if (post.author.toString() !== id) {
      res.status(403).json({ message: 'not allowed to delete this post' });
    }

    await Post.findByIdAndDelete(postId);

    return res.status(200).json({
      message: 'post deleted',
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// like post
const likePost = async (req, res) => {
  const { id } = req.user;
  const { postId } = req.params;

  try {
    const post = await Post.findById(postId);
    if (!post) {
      return res.status(400).json({ message: 'post not found ' });
    }

    const existingLike = await Like.findOne({ userId: id, postId });

    if (existingLike) {
      await Like.deleteOne({ _id: existingLike._id });
      return res.status(200).json({ message: 'post disliked' });
    }

    await Like.create({
      userId: id,
      postId,
    });

    return res.status(201).json({ message: 'post liked' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// comment post
const commentPost = async (req, res) => {
  const { id } = req.user;
  const { postId } = req.params;
  const { comment } = req.body;

  try {
    const post = await Post.findById(postId);

    if (!post) {
      res.status(400).json({ message: 'not found' });
    }

    const commentPost = await Comment.create({
      userId: id,
      postId,
      comment,
    });

    const populatedComment = await Comment.findById(commentPost._id)
      .populate('userId', 'name username')
      .lean();

    io.to(`post:${postId}`).emit('postComment', {
      postId,
      comment: populatedComment,
    });

    res
      .status(201)
      .json({ message: 'comment post', comment: populatedComment });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export {
  createPost,
  likePost,
  commentPost,
  getAllPosts,
  updatePost,
  deletePost,
};
