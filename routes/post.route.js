import express from 'express';
import {
  commentPost,
  createPost,
  deletePost,
  getAllPosts,
  likePost,
  updatePost,
} from '../controllers/post.controller.js';
import { verifyUser } from '../middleware/verifyUser.js';
import { uploadImage } from '../utilities/imageUpload.js';

const router = express.Router();

router.get('/get', getAllPosts);

router.use(verifyUser);

router.post('/create', verifyUser, uploadImage.single('image'), createPost);
router.put('/update/:postId', updatePost);
router.delete('/delete/:postId', deletePost);
router.post('/like/:postId', likePost);
router.post('/comment/:postId', commentPost);

export default router;
