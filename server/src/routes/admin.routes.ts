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
} from '../controller/admin.controller.js';
import {
  getOverviewStats,
  getRoleSchoolStats,
  getRecentEvents,
  getCommunityStats,
  getHelpTicketStats,
  getUserRegistrationAnalytics,
} from '../controller/analytics.controller.js';
import { adminMiddleware } from '../middleware/admin.middleware.js';
import {
  createHelpTicket,
  getHelpTickets,
  updateHelpTicketStatus,
} from '../controller/ticket.controller.js';

const router: express.Router = express.Router();

router.post('/login', loginAdmin);
router.get('/logout', logout);

// Self Profile & Password Routes
router.get('/profile', adminMiddleware, getAdminProfile);
router.put('/profile', adminMiddleware, updateAdminProfile);
router.put('/change-password', adminMiddleware, changeAdminPassword);
router.post('/upload', adminMiddleware, uploadAdminImage);

// Admin Management Routes
router.get('/admins', adminMiddleware, getAdmins);
router.post('/admins', adminMiddleware, createAdmin);
router.put('/admins/:id', adminMiddleware, updateAdmin);
router.delete('/admins/:id', adminMiddleware, deleteAdmin);

// Alumni & Students Management Routes
router.get('/alumni-students', adminMiddleware, getAlumniStudents);
router.post('/alumni-students', adminMiddleware, createAlumniStudent);
router.put('/alumni-students/:id', adminMiddleware, updateAlumniStudent);
router.delete('/alumni-students/:id', adminMiddleware, deleteAlumniStudent);

// Pending Registration Requests Routes
router.get('/pending-requests', adminMiddleware, getPendingRequests);
router.put(
  '/pending-requests/:id/approve',
  adminMiddleware,
  approvePendingRequest
);
router.delete(
  '/pending-requests/:id/decline',
  adminMiddleware,
  declinePendingRequest
);

// Super Admin Export Route
router.get('/export-users', adminMiddleware, exportUsersData);

// Analytics Routes
router.get('/analytics/overview', adminMiddleware, getOverviewStats);
router.get('/analytics/school/:role', adminMiddleware, getRoleSchoolStats);
router.get('/analytics/recent-events', adminMiddleware, getRecentEvents);
router.get('/analytics/community', adminMiddleware, getCommunityStats);
router.get('/analytics/help-tickets', adminMiddleware, getHelpTicketStats);
router.get(
  '/analytics/user-registrations',
  adminMiddleware,
  getUserRegistrationAnalytics
);

// Help Tickets management routes
router.post('/help-tickets', createHelpTicket); // Public endpoint for submitting tickets
router.get('/help-tickets', adminMiddleware, getHelpTickets); // Admin endpoint for listing tickets
router.patch(
  '/help-tickets/:id/status',
  adminMiddleware,
  updateHelpTicketStatus
); // Admin endpoint for updating status
router.put('/help-tickets/:id/status', adminMiddleware, updateHelpTicketStatus);

export default router;
