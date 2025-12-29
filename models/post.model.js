import mongoose from 'mongoose';

const postSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: [100, 'name cannot be more than 100 characters'],
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: [1000, 'Description can not be more than 1000 characters'],
    },
    interest: {
      type: String,
      required: [true, 'please provide and interest category'],
      trim: true,
      enum: {
        values: ['technology', 'sports', 'music', 'art', 'animals'],
        message: 'please select a valid interest category',
      },
    },
    image: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

const Post = mongoose.model('Post', postSchema);
export default Post;
