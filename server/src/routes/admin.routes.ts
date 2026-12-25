import express from 'express';
import {
  loginAdmin,
  logout,
  getAdmins,
  createAdmin,
  updateAdmin,
  deleteAdmin,
  getAlumniStudents,
  createAlumniStudent,
  updateAlumniStudent,
  deleteAlumniStudent,
  getPendingRequests,
  approvePendingRequest,
  declinePendingRequest,
  getAdminProfile,
  updateAdminProfile,
  changeAdminPassword,
  uploadAdminImage,
  exportUsersData,
  registerAnyUser,
} from '../controller/admin.controller.js';
import {
  getOverviewStats,
  getRoleSchoolStats,
  getRecentEvents,
  getCommunityStats,
  getHelpTicketStats,
  getUserRegistrationAnalytics,
} from '../controller/analytics.controller.js';
import { authenticate } from '../middleware/authentication.js';
import { requireRole } from '../middleware/authorization.js';
import {
  createHelpTicket,
  getHelpTickets,
  updateHelpTicketStatus,
} from '../controller/ticket.controller.js';

const router: express.Router = express.Router();

router.post('/login', loginAdmin);
router.get('/logout', logout);
router.post(
  '/register',
  authenticate,
  requireRole('SUPER_ADMIN'),
  registerAnyUser
);

// Self Profile & Password Routes
router.get('/profile', authenticate, requireRole('ADMIN'), getAdminProfile);
router.put('/profile', authenticate, requireRole('ADMIN'), updateAdminProfile);
router.put(
  '/change-password',
  authenticate,
  requireRole('ADMIN'),
  changeAdminPassword
);
router.post('/upload', authenticate, requireRole('ADMIN'), uploadAdminImage);

// Admin Management Routes (SUPER_ADMIN only)
router.get('/admins', authenticate, requireRole('SUPER_ADMIN'), getAdmins);
router.post('/admins', authenticate, requireRole('SUPER_ADMIN'), createAdmin);
router.put(
  '/admins/:id',
  authenticate,
  requireRole('SUPER_ADMIN'),
  updateAdmin
);
router.delete(
  '/admins/:id',
  authenticate,
  requireRole('SUPER_ADMIN'),
  deleteAdmin
);

// Alumni & Students Management Routes
router.get(
  '/alumni-students',
  authenticate,
  requireRole('ADMIN'),
  getAlumniStudents
);
router.post(
  '/alumni-students',
  authenticate,
  requireRole('ADMIN'),
  createAlumniStudent
);
router.put(
  '/alumni-students/:id',
  authenticate,
  requireRole('ADMIN'),
  updateAlumniStudent
);
router.delete(
  '/alumni-students/:id',
  authenticate,
  requireRole('ADMIN'),
  deleteAlumniStudent
);

// Pending Registration Requests Routes
router.get(
  '/pending-requests',
  authenticate,
  requireRole('ADMIN'),
  getPendingRequests
);
router.put(
  '/pending-requests/:id/approve',
  authenticate,
  requireRole('ADMIN'),
  approvePendingRequest
);
router.delete(
  '/pending-requests/:id/decline',
  authenticate,
  requireRole('ADMIN'),
  declinePendingRequest
);

// Super Admin Export Route
router.get(
  '/export-users',
  authenticate,
  requireRole('SUPER_ADMIN'),
  exportUsersData
);

// Analytics Routes
router.get(
  '/analytics/overview',
  authenticate,
  requireRole('ADMIN'),
  getOverviewStats
);
router.get(
  '/analytics/school/:role',
  authenticate,
  requireRole('ADMIN'),
  getRoleSchoolStats
);
router.get(
  '/analytics/recent-events',
  authenticate,
  requireRole('ADMIN'),
  getRecentEvents
);
router.get(
  '/analytics/community',
  authenticate,
  requireRole('ADMIN'),
  getCommunityStats
);
router.get(
  '/analytics/help-tickets',
  authenticate,
  requireRole('ADMIN'),
  getHelpTicketStats
);
router.get(
  '/analytics/user-registrations',
  authenticate,
  requireRole('ADMIN'),
  getUserRegistrationAnalytics
);

// Help Tickets management routes
router.post('/help-tickets', createHelpTicket); // Public endpoint for submitting tickets
router.get('/help-tickets', authenticate, requireRole('ADMIN'), getHelpTickets); // Admin endpoint for listing tickets
router.patch(
  '/help-tickets/:id/status',
  authenticate,
  requireRole('ADMIN'),
  updateHelpTicketStatus
); // Admin endpoint for updating status
router.put(
  '/help-tickets/:id/status',
  authenticate,
  requireRole('ADMIN'),
  updateHelpTicketStatus
);

export default router;
