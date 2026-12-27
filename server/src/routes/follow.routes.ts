import { Router } from 'express';
import { authenticate } from '../middleware/authentication.js';
import { requireRole } from '../middleware/authorization.js';
import {
  followUser,
  unfollowUser,
  getFollowers,
  getFollowing,
  getFollowCounts,
} from '../controller/follow.controller.js';

const router: Router = Router();

router.post('/', authenticate, requireRole('USER'), followUser);
router.delete('/', authenticate, requireRole('USER'), unfollowUser);
router.get(
  '/:userId/followers',
  authenticate,
  requireRole('USER'),
  getFollowers
);
router.get(
  '/:userId/following',
  authenticate,
  requireRole('USER'),
  getFollowing
);
router.get(
  '/:userId/counts',
  authenticate,
  requireRole('USER'),
  getFollowCounts
);

export default router;
