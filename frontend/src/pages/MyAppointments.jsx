import React, { useState, useEffect } from 'react';
import { Calendar, Clock, User, MapPin, Edit, Trash2, X, Check, History, Clock3 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import toast from 'react-hot-toast';

const MyAppointments = () => {
    const navigate = useNavigate();
    const [appointments, setAppointments] = useState([]);
    const [editingId, setEditingId] = useState(null);
    const [editForm, setEditForm] = useState({});
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);
    const [activeTab, setActiveTab] = useState('upcoming');

    useEffect(() => {
        fetchAppointments();
    }, []);

    const fetchAppointments = async () => {
        try {
            const { data } = await api.get('/appointments/my-appointments');
            if (data.success) {
                setAppointments(data.data);
            }
        } catch (error) {
            console.error('Error fetching appointments:', error);
        }
    };

    const handleEdit = (appointment) => {
        setEditingId(appointment._id);
        setEditForm({
            petName: appointment.petName,
            petType: appointment.petType,
            serviceType: appointment.serviceType,
            appointmentDate: appointment.appointmentDate,
            appointmentTime: appointment.appointmentTime,
            veterinarian: appointment.veterinarian,
            notes: appointment.notes || ''
        });
    };

    const handleUpdate = async (id) => {
        // Validate date - prevent past dates
        const selectedDate = new Date(editForm.appointmentDate);
        const today = new Date();
        today.setHours(0, 0, 0, 0); // Reset time to start of day for accurate comparison
        
        if (selectedDate < today) {
            toast.error('Cannot update appointments to past dates. Please select a future date.');
            return;
        }
        
        try {
            const { data } = await api.put(`/appointments/${id}`, editForm);
            if (data.success) {
                setAppointments(appointments.map(apt => 
                    apt._id === id ? data.data : apt
                ));
                setEditingId(null);
                toast.success('Appointment updated successfully!');
            }
        } catch (error) {
            toast.error('Failed to update appointment');
            console.error('Error updating appointment:', error);
        }
    };

    const handleDelete = async (id) => {
        try {
            const { data } = await api.delete(`/appointments/${id}`);
            if (data.success) {
                setAppointments(appointments.filter(apt => apt._id !== id));
                setShowDeleteConfirm(null);
                toast.success('Appointment deleted successfully!');
            }
        } catch (error) {
            toast.error('Failed to delete appointment');
            console.error('Error deleting appointment:', error);
        }
    };

    const cancelEdit = () => {
        setEditingId(null);
        setEditForm({});
    };

    // Filter appointments based on active tab
    const getFilteredAppointments = () => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (activeTab === 'upcoming') {
            return appointments.filter(appointment => {
                const appointmentDate = new Date(appointment.appointmentDate);
                return appointmentDate >= today && 
                       appointment.status !== 'Cancelled' && 
                       appointment.status !== 'Completed';
            }).sort((a, b) => new Date(a.appointmentDate) - new Date(b.appointmentDate));
        } else {
            return appointments.filter(appointment => {
                const appointmentDate = new Date(appointment.appointmentDate);
                return appointmentDate < today || 
                       appointment.status === 'Cancelled' || 
                       appointment.status === 'Completed';
            }).sort((a, b) => new Date(b.appointmentDate) - new Date(a.appointmentDate));
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'Completed':
                return 'bg-green-100 text-green-800';
            case 'Cancelled':
                return 'bg-red-100 text-red-800';
            case 'Confirmed':
                return 'bg-blue-100 text-blue-800';
            case 'Pending':
                return 'bg-yellow-100 text-yellow-800';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 py-8">
            <div className="max-w-4xl mx-auto px-4">
                <h2 className="text-2xl font-bold mb-6">My Appointments</h2>
                
                {/* Tab Navigation */}
                <div className="flex space-x-1 mb-6 bg-gray-200 p-1 rounded-lg w-fit">
                    <button
                        onClick={() => setActiveTab('upcoming')}
                        className={`flex items-center px-4 py-2 rounded-md font-medium transition-colors ${
                            activeTab === 'upcoming'
                                ? 'bg-white text-blue-600 shadow-sm'
                                : 'text-gray-600 hover:text-gray-900'
                        }`}
                    >
                        <Clock3 className="w-4 h-4 mr-2" />
                        Upcoming
                    </button>
                    <button
                        onClick={() => setActiveTab('history')}
                        className={`flex items-center px-4 py-2 rounded-md font-medium transition-colors ${
                            activeTab === 'history'
                                ? 'bg-white text-blue-600 shadow-sm'
                                : 'text-gray-600 hover:text-gray-900'
                        }`}
                    >
                        <History className="w-4 h-4 mr-2" />
                        History
                    </button>
                </div>
                
                <div className="space-y-4">
                    {getFilteredAppointments().length === 0 ? (
                        <div className="text-center py-12">
                            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                {activeTab === 'upcoming' ? (
                                    <Clock3 className="w-8 h-8 text-gray-400" />
                                ) : (
                                    <History className="w-8 h-8 text-gray-400" />
                                )}
                            </div>
                            <h3 className="text-lg font-medium text-gray-900 mb-2">
                                {activeTab === 'upcoming' ? 'No Upcoming Appointments' : 'No Appointment History'}
                            </h3>
                            <p className="text-gray-500">
                                {activeTab === 'upcoming' 
                                    ? 'You don\'t have any upcoming appointments scheduled.' 
                                    : 'You don\'t have any past appointments yet.'}
                            </p>
                            {activeTab === 'upcoming' && (
                                <button
                                    onClick={() => navigate('/appointments/book')}
                                    className="mt-4 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
                                >
                                    Book an Appointment
                                </button>
                            )}
                        </div>
                    ) : (
                        getFilteredAppointments().map(appointment => (
                        <div key={appointment._id} className="bg-white p-4 rounded-lg shadow-md">
                            {editingId === appointment._id ? (
                                // Edit Form
                                <div className="space-y-4">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium mb-1">Pet Name</label>
                                            <input
                                                type="text"
                                                value={editForm.petName}
                                                onChange={(e) => setEditForm({...editForm, petName: e.target.value})}
                                                className="w-full p-2 border rounded"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium mb-1">Pet Type</label>
                                            <input
                                                type="text"
                                                value={editForm.petType}
                                                onChange={(e) => setEditForm({...editForm, petType: e.target.value})}
                                                className="w-full p-2 border rounded"
                                            />
                                        </div>
                                    </div>
                                    
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Service Type</label>
                                        <select
                                            value={editForm.serviceType}
                                            onChange={(e) => setEditForm({...editForm, serviceType: e.target.value})}
                                            className="w-full p-2 border rounded"
                                        >
                                            <option value="Vaccination">Vaccination</option>
                                            <option value="Grooming">Grooming</option>
                                            <option value="Checkup">Checkup</option>
                                            <option value="Surgery">Surgery</option>
                                            <option value="Dental">Dental</option>
                                        </select>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium mb-1">Date</label>
                                            <input
                                                type="date"
                                                value={editForm.appointmentDate}
                                                onChange={(e) => setEditForm({...editForm, appointmentDate: e.target.value})}
                                                min={new Date().toISOString().split('T')[0]}
                                                className="w-full p-2 border rounded"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium mb-1">Time</label>
                                            <select
                                                value={editForm.appointmentTime}
                                                onChange={(e) => setEditForm({...editForm, appointmentTime: e.target.value})}
                                                className="w-full p-2 border rounded"
                                            >
                                                <option value="09:00 AM">09:00 AM</option>
                                                <option value="10:00 AM">10:00 AM</option>
                                                <option value="11:00 AM">11:00 AM</option>
                                                <option value="02:00 PM">02:00 PM</option>
                                                <option value="03:00 PM">03:00 PM</option>
                                                <option value="04:00 PM">04:00 PM</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium mb-1">Veterinarian</label>
                                        <input
                                            type="text"
                                            value={editForm.veterinarian}
                                            onChange={(e) => setEditForm({...editForm, veterinarian: e.target.value})}
                                            className="w-full p-2 border rounded"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium mb-1">Notes</label>
                                        <textarea
                                            value={editForm.notes}
                                            onChange={(e) => setEditForm({...editForm, notes: e.target.value})}
                                            className="w-full p-2 border rounded"
                                            rows="3"
                                        />
                                    </div>

                                    <div className="flex space-x-2">
                                        <button
                                            onClick={() => handleUpdate(appointment._id)}
                                            className="flex items-center px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                                        >
                                            <Check className="w-4 h-4 mr-1" />
                                            Save
                                        </button>
                                        <button
                                            onClick={cancelEdit}
                                            className="flex items-center px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
                                        >
                                            <X className="w-4 h-4 mr-1" />
                                            Cancel
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                // Display Mode
                                <div className="flex justify-between items-start">
                                    <div 
                                        className="flex-1 cursor-pointer hover:bg-gray-50 p-2 rounded transition-colors"
                                        onClick={() => navigate(`/appointments/${appointment._id}`)}
                                    >
                                        <div className="flex items-center justify-between mb-2">
                                            <h3 className="font-semibold text-lg">{appointment.petName} - {appointment.serviceType}</h3>
                                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(appointment.status)}`}>
                                                {appointment.status}
                                            </span>
                                        </div>
                                        <div className="mt-2 space-y-1">
                                            <p className="text-gray-600 flex items-center">
                                                <Calendar className="mr-2" size={16} />
                                                {new Date(appointment.appointmentDate).toLocaleDateString()}
                                            </p>
                                            <p className="text-gray-600 flex items-center">
                                                <Clock className="mr-2" size={16} />
                                                {appointment.appointmentTime}
                                            </p>
                                            <p className="text-gray-600 flex items-center">
                                                <User className="mr-2" size={16} />
                                                Dr. {appointment.veterinarian}
                                            </p>
                                            {appointment.notes && (
                                                <p className="text-gray-600 text-sm mt-2">
                                                    <strong>Notes:</strong> {appointment.notes}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    
                                    <div className="flex flex-col items-end space-y-2">
                                        {activeTab === 'upcoming' && (
                                            <div className="flex space-x-2">
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleEdit(appointment);
                                                    }}
                                                    className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                                                    title="Edit appointment"
                                                >
                                                    <Edit className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setShowDeleteConfirm(appointment._id);
                                                    }}
                                                    className="p-2 text-red-600 hover:bg-red-50 rounded"
                                                    title="Delete appointment"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        )}
                                        {activeTab === 'history' && (
                                            <div className="text-sm text-gray-500">
                                                {appointment.status === 'Completed' ? 'Completed' : 
                                                 appointment.status === 'Cancelled' ? 'Cancelled' : 'Past appointment'}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    ))
                    )}
                </div>

                {/* Delete Confirmation Modal */}
                {showDeleteConfirm && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                        <div className="bg-white rounded-lg p-6 w-96 max-w-md mx-4">
                            <h3 className="text-lg font-semibold mb-4">Confirm Delete</h3>
                            <p className="text-gray-600 mb-6">
                                Are you sure you want to delete this appointment? This action cannot be undone.
                            </p>
                            <div className="flex space-x-3">
                                <button
                                    onClick={() => setShowDeleteConfirm(null)}
                                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={() => handleDelete(showDeleteConfirm)}
                                    className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default MyAppointments;