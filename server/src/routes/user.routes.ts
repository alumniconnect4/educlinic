import express from 'express';
import { authenticate } from '../middleware/authentication.js';
import { requireRole } from '../middleware/authorization.js';
import {
  getAllUsers,
  getDevelopers,
  getUserById,
  blockUser,
  unblockUser,
  updateProfile,
} from '../controller/user.controller.js';

const router: express.Router = express.Router();

router.get('/', authenticate, requireRole('USER'), getAllUsers);
router.get('/developers', authenticate, requireRole('USER'), getDevelopers);
router.get('/:id', authenticate, requireRole('USER'), getUserById);
router.post('/:id/block', authenticate, requireRole('USER'), blockUser);
router.post('/:id/unblock', authenticate, requireRole('USER'), unblockUser);
router.put('/profile', authenticate, requireRole('USER'), updateProfile);

export default router;
