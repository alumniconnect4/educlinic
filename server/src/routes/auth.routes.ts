import {
  login,
  logout,
  register,
  getCurrentUser,
} from '../controller/auth.controller.js';
import express from 'express';
import { authenticate } from '../middleware/authentication.js';
import { requireRole } from '../middleware/authorization.js';

const router: express.Router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/logout', logout);
router.get('/me', authenticate, requireRole('USER'), getCurrentUser);

export default router;
