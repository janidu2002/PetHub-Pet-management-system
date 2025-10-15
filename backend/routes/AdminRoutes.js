import express from 'express';
import { 
  getAllAdmins, 
  createAdmin, 
  updateAdmin, 
  deleteAdmin,
  getDashboardStats,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  toggleUserStatus,
  getAllReviews,
  getReviewReports,
  moderateReview
} from '../controllers/AdminControllers.js';
import { protect, adminOnly } from '../middleware/auth-middleware.js';

const router = express.Router();

router.use(protect, adminOnly); // All routes require admin authentication

router.get('/admins', getAllAdmins);
router.post('/admins', createAdmin);
router.put('/admins/:id', updateAdmin);
router.delete('/admins/:id', deleteAdmin);
router.get('/stats', getDashboardStats);

// User Management Routes
router.get('/users', getAllUsers);
router.get('/users/:id', getUserById);
router.put('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);
router.patch('/users/:id/toggle-status', toggleUserStatus);

// Review Management Routes
router.get('/reviews', getAllReviews);
router.get('/reviews/:id/reports', getReviewReports);
router.patch('/reviews/:id/moderate', moderateReview);

export default router;