import express from 'express';
import {
  createEvent,
  deleteEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  registerEvent,
  getEventRegistrations,
  unregisterEventRegistration,
} from '../controller/event.controller.js';
import { authenticate } from '../middleware/authentication.js';
import { requireRole } from '../middleware/authorization.js';

const router: express.Router = express.Router();

router.post('/create', authenticate, requireRole('ADMIN'), createEvent);
router.post('/register/:id', authenticate, requireRole('USER'), registerEvent);
router.get(
  '/registrations/:id/:limit/:offset',
  authenticate,
  requireRole('ADMIN'),
  getEventRegistrations
);
router.delete(
  '/registrations/:id',
  authenticate,
  requireRole('ADMIN'),
  unregisterEventRegistration
);
router.get('/all-events/:limit/:offset', getAllEvents);
router.get('/all/:limit/:offset', getAllEvents);
router.get('/:id', getEventById);
router.patch('/update/:id', authenticate, requireRole('ADMIN'), updateEvent);
router.delete('/delete/:id', authenticate, requireRole('ADMIN'), deleteEvent);

export default router;
