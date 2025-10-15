import express from 'express';
import { 
    createAppointment, 
    getUserAppointments,
    getAppointmentById,
    getAllAppointments, 
    updateAppointmentStatus,
    updateAppointment,
    deleteAppointment,
    getAvailableTimeSlots
} from '../controllers/AppointmentController.js';
import { protect } from '../middleware/auth-middleware.js';

const router = express.Router();

router.post('/', protect, createAppointment);
router.get('/my-appointments', protect, getUserAppointments);
router.get('/available-slots', getAvailableTimeSlots); // Public endpoint for checking availability
router.get('/:id', protect, getAppointmentById);
router.get('/all', protect, getAllAppointments); // Admin only
router.put('/:id/status', protect, updateAppointmentStatus);
router.put('/:id', protect, updateAppointment);
router.delete('/:id', protect, deleteAppointment);

export default router;