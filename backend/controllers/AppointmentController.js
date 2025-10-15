import Appointment from '../models/Appointment.js';

// Create new appointment
export const createAppointment = async (req, res) => {
    try {
        const { veterinarian, appointmentDate, appointmentTime } = req.body;
        
        // Check for existing appointment with same doctor, date, and time
        const existingAppointment = await Appointment.findOne({
            veterinarian,
            appointmentDate: new Date(appointmentDate),
            appointmentTime,
            status: { $ne: 'Cancelled' } // Only check non-cancelled appointments
        });
        
        if (existingAppointment) {
            return res.status(409).json({
                success: false,
                message: `Dr. ${veterinarian} already has an appointment at ${appointmentTime} on ${new Date(appointmentDate).toLocaleDateString()}. Please choose a different time slot.`
            });
        }
        
        const appointment = new Appointment({
            ...req.body,
            petOwner: req.user?._id
        });
        
        await appointment.save();
        res.status(201).json({ success: true, data: appointment });
    } catch (error) {
        // Handle MongoDB duplicate key error
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: 'This time slot is already booked for the selected doctor. Please choose a different time.'
            });
        }
        res.status(400).json({ success: false, error: error.message });
    }
};

// Get all appointments for a user
export const getUserAppointments = async (req, res) => {
    try {
        const appointments = await Appointment.find({ petOwner: req.user?._id });
        res.json ({ success: true, data: appointments });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// Get single appointment by ID
export const getAppointmentById = async (req, res) => {
    try {
        const appointment = await Appointment.findById(req.params.id);
        
        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: 'Appointment not found'
            });
        }
        
        // Check if user owns the appointment
        if (appointment.petOwner.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to view this appointment'
            });
        }
        
        res.json({ success: true, data: appointment });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// Get all appointments (Admin)
export const getAllAppointments = async (req, res) => {
    try {
        const appointments = await Appointment.find().populate('petOwner', 'name email');
        res.json({ success: true, data: appointments });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// Update appointment status
export const updateAppointmentStatus = async (req, res) => {
    try {
        const appointment = await Appointment.findByIdAndUpdate(
            req.params.id,
            { status: req.body.status },
            { new: true }
        );
        res.json({ success: true, data: appointment });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};

// Update appointment details
export const updateAppointment = async (req, res) => {
    try {
        const appointment = await Appointment.findById(req.params.id);
        
        if (!appointment) {
            return res.status(404).json({ success: false, message: 'Appointment not found' });
        }
        
        // Check if user owns the appointment
        if (appointment.petOwner.toString() !== req.user._id.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized to update this appointment' });
        }
        
        const updatedAppointment = await Appointment.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true }
        );
        
        res.json({ success: true, data: updatedAppointment });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};

// Delete appointment
export const deleteAppointment = async (req, res) => {
    try {
        const appointment = await Appointment.findById(req.params.id);
        
        if (!appointment) {
            return res.status(404).json({ success: false, message: 'Appointment not found' });
        }
        
        // Check if user owns the appointment
        if (appointment.petOwner.toString() !== req.user._id.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized to delete this appointment' });
        }
        
        await Appointment.findByIdAndDelete(req.params.id);
        res.json({ success: true, message: 'Appointment deleted successfully' });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};

// Check available time slots for a doctor on a specific date
export const getAvailableTimeSlots = async (req, res) => {
    try {
        const { veterinarian, appointmentDate } = req.query;
        
        if (!veterinarian || !appointmentDate) {
            return res.status(400).json({
                success: false,
                message: 'Veterinarian and appointment date are required'
            });
        }
        
        // Find all appointments for the doctor on the specified date
        const existingAppointments = await Appointment.find({
            veterinarian,
            appointmentDate: new Date(appointmentDate),
            status: { $ne: 'Cancelled' }
        });
        
        // Get booked time slots
        const bookedTimeSlots = existingAppointments.map(apt => apt.appointmentTime);
        
        // Define all available time slots
        const allTimeSlots = ['09:00 AM', '10:00 AM', '11:00 AM', '02:00 PM', '03:00 PM', '04:00 PM'];
        
        // Filter out booked time slots
        const availableTimeSlots = allTimeSlots.filter(time => !bookedTimeSlots.includes(time));
        
        res.json({
            success: true,
            data: {
                availableTimeSlots,
                bookedTimeSlots,
                allTimeSlots
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};