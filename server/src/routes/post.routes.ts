import { Router } from 'express';
import { authenticate } from '../middleware/authentication.js';
import { requireRole } from '../middleware/authorization.js';
import {
  createPost,
  getAllPosts,
  getPostById,
  togglePostLike,
  createComment,
  getPostComments,
  getCommentReplies,
  toggleCommentLike,
  deleteComment,
  deletePost,
  uploadImage,
} from '../controller/post.controller.js';

const router: Router = Router();

router.get('/', authenticate, requireRole('USER'), getAllPosts);
router.get('/:id', authenticate, requireRole('USER'), getPostById);
router.get('/:id/comments', authenticate, requireRole('USER'), getPostComments);
router.get(
  '/comments/:commentId/replies',
  authenticate,
  requireRole('USER'),
  getCommentReplies
);
router.post('/', authenticate, requireRole('USER'), createPost);
router.post('/upload', authenticate, requireRole('USER'), uploadImage);
router.post('/:id/like', authenticate, requireRole('USER'), togglePostLike);
router.post('/:id/comments', authenticate, requireRole('USER'), createComment);
router.post(
  '/comments/:commentId/like',
  authenticate,
  requireRole('USER'),
  toggleCommentLike
);
router.delete('/:id', authenticate, requireRole('USER'), deletePost);
router.delete(
  '/comments/:commentId',
  authenticate,
  requireRole('USER'),
  deleteComment
);

export default router;
