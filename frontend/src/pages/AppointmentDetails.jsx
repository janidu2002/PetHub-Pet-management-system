import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Calendar, Clock, User, PawPrint, Download, ArrowLeft, FileText } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';

const AppointmentDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [appointment, setAppointment] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadAppointment = async () => {
            try {
                const { data } = await api.get(`/appointments/${id}`);
                if (data.success) {
                    setAppointment(data.data);
                } else {
                    toast.error('Appointment not found');
                    navigate('/appointments');
                }
            } catch (error) {
                console.error('Failed to load appointment:', error);
                toast.error('Failed to load appointment details');
                navigate('/appointments');
            } finally {
                setLoading(false);
            }
        };
        loadAppointment();
    }, [id, navigate]);

    const generateReport = () => {
        if (!appointment) return;

        // Create new PDF document
        const doc = new jsPDF();
        
        // Set font and encoding
        doc.setFont('helvetica', 'normal');
        
        // Header
        doc.setFontSize(20);
        doc.setTextColor(40, 40, 40);
        doc.text('PET CARE APPOINTMENT REPORT', 20, 30);
        
        // Line under header
        doc.setLineWidth(0.5);
        doc.line(20, 35, 190, 35);
        
        // Logo/Icon placeholder
        doc.setFontSize(12);
        doc.text('PetHub Pet Care System', 20, 45);
        
        // Report generation date
        doc.setFontSize(10);
        doc.setTextColor(100, 100, 100);
        doc.text(`Report Generated: ${new Date().toLocaleString()}`, 20, 55);
        
        // Appointment Details Section
        doc.setFontSize(14);
        doc.setTextColor(40, 40, 40);
        doc.text('APPOINTMENT DETAILS', 20, 70);
        
        // Line under section header
        doc.setLineWidth(0.3);
        doc.line(20, 72, 80, 72);
        
        // Appointment details
        doc.setFontSize(11);
        doc.setTextColor(60, 60, 60);
        
        let yPosition = 85;
        const lineHeight = 7;
        
        // Pet Information
        doc.setFontSize(12);
        doc.setTextColor(40, 40, 40);
        doc.text('Pet Information:', 20, yPosition);
        yPosition += lineHeight;
        
        doc.setFontSize(11);
        doc.setTextColor(60, 60, 60);
        doc.text(`Pet Name: ${appointment.petName}`, 25, yPosition);
        yPosition += lineHeight;
        doc.text(`Pet Type: ${appointment.petType}`, 25, yPosition);
        yPosition += lineHeight + 3;
        
        // Service Information
        doc.setFontSize(12);
        doc.setTextColor(40, 40, 40);
        doc.text('Service Information:', 20, yPosition);
        yPosition += lineHeight;
        
        doc.setFontSize(11);
        doc.setTextColor(60, 60, 60);
        doc.text(`Service Type: ${appointment.serviceType}`, 25, yPosition);
        yPosition += lineHeight;
        doc.text(`Price: LKR ${getServicePrice(appointment.serviceType).toFixed(2)}`, 25, yPosition);
        yPosition += lineHeight;
        doc.text(`Veterinarian: Dr. ${appointment.veterinarian}`, 25, yPosition);
        yPosition += lineHeight + 3;
        
        // Schedule Information
        doc.setFontSize(12);
        doc.setTextColor(40, 40, 40);
        doc.text('Schedule Information:', 20, yPosition);
        yPosition += lineHeight;
        
        doc.setFontSize(11);
        doc.setTextColor(60, 60, 60);
        doc.text(`Date: ${new Date(appointment.appointmentDate).toLocaleDateString()}`, 25, yPosition);
        yPosition += lineHeight;
        doc.text(`Time: ${appointment.appointmentTime}`, 25, yPosition);
        yPosition += lineHeight + 3;
        
        // Payment Information
        doc.setFontSize(12);
        doc.setTextColor(40, 40, 40);
        doc.text('Payment Information:', 20, yPosition);
        yPosition += lineHeight;
        
        doc.setFontSize(11);
        doc.setTextColor(60, 60, 60);
        doc.text(`Payment Method: ${appointment.paymentMethod === 'cash' ? 'Cash on Arrival' : 'Saved Card'}`, 25, yPosition);
        yPosition += lineHeight;
        doc.text(`Status: ${appointment.status || 'Pending'}`, 25, yPosition);
        yPosition += lineHeight + 3;
        
        // Notes Section
        if (appointment.notes) {
            doc.setFontSize(12);
            doc.setTextColor(40, 40, 40);
            doc.text('Additional Notes:', 20, yPosition);
            yPosition += lineHeight;
            
            doc.setFontSize(11);
            doc.setTextColor(60, 60, 60);
            
            // Split long notes into multiple lines
            const notes = appointment.notes;
            const maxWidth = 160;
            const splitNotes = doc.splitTextToSize(notes, maxWidth);
            
            doc.text(splitNotes, 25, yPosition);
            yPosition += splitNotes.length * lineHeight + 3;
        }
        
        // Footer
        doc.setFontSize(10);
        doc.setTextColor(100, 100, 100);
        doc.text('---', 20, yPosition + 10);
        doc.text('This is an official appointment report from PetHub Pet Care System.', 20, yPosition + 20);
        doc.text('For any queries, please contact our customer service.', 20, yPosition + 30);
        
        // Add page border
        doc.setLineWidth(0.5);
        doc.rect(10, 10, 190, 280);
        
        // Save the PDF
        const fileName = `appointment-report-${appointment.petName}-${appointment.appointmentDate}.pdf`;
        doc.save(fileName);
        
        toast.success('PDF report generated and downloaded successfully!');
    };

    const getServicePrice = (serviceType) => {
        const prices = {
            'Vaccination': 3000.00,
            'Grooming': 2500.00,
            'Checkup': 2000.00,
            'Surgery': 15000.00,
            'Dental': 4500.00
        };
        return prices[serviceType] || 0;
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 py-8">
                <div className="max-w-4xl mx-auto px-4">
                    <div className="bg-white rounded-lg shadow-md p-8">
                        <div className="animate-pulse">
                            <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
                            <div className="h-4 bg-gray-200 rounded w-1/2 mb-4"></div>
                            <div className="h-32 bg-gray-200 rounded"></div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (!appointment) {
        return (
            <div className="min-h-screen bg-gray-50 py-8">
                <div className="max-w-4xl mx-auto px-4">
                    <div className="bg-white rounded-lg shadow-md p-8 text-center">
                        <h2 className="text-2xl font-bold text-gray-600 mb-4">Appointment Not Found</h2>
                        <p className="text-gray-500 mb-6">The appointment you're looking for doesn't exist.</p>
                        <button
                            onClick={() => navigate('/appointments')}
                            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
                        >
                            Back to Appointments
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 py-8">
            <div className="max-w-4xl mx-auto px-4">
                <div className="bg-white rounded-lg shadow-md p-8">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-6">
                        <button
                            onClick={() => navigate('/appointments')}
                            className="flex items-center text-gray-600 hover:text-gray-800"
                        >
                            <ArrowLeft className="w-4 h-4 mr-2" />
                            Back to Appointments
                        </button>
                        <button
                            onClick={generateReport}
                            className="flex items-center bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                        >
                            <Download className="w-4 h-4 mr-2" />
                            Generate Report
                        </button>
                    </div>

                    {/* Appointment Details */}
                    <div className="mb-8">
                        <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center">
                            <PawPrint className="mr-3" />
                            Appointment Details
                        </h1>
                        <p className="text-gray-600">Complete information about your pet care appointment</p>
                    </div>

                    {/* Details Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                        <div className="bg-gray-50 p-4 rounded-lg">
                            <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                                <PawPrint className="w-5 h-5 mr-2 text-blue-600" />
                                Pet Information
                            </h3>
                            <div className="space-y-2">
                                <p><span className="font-medium">Name:</span> {appointment.petName}</p>
                                <p><span className="font-medium">Type:</span> {appointment.petType}</p>
                            </div>
                        </div>

                        <div className="bg-gray-50 p-4 rounded-lg">
                            <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                                <Calendar className="w-5 h-5 mr-2 text-blue-600" />
                                Appointment Schedule
                            </h3>
                            <div className="space-y-2">
                                <p className="flex items-center">
                                    <Calendar className="w-4 h-4 mr-2" />
                                    {new Date(appointment.appointmentDate).toLocaleDateString()}
                                </p>
                                <p className="flex items-center">
                                    <Clock className="w-4 h-4 mr-2" />
                                    {appointment.appointmentTime}
                                </p>
                            </div>
                        </div>

                        <div className="bg-gray-50 p-4 rounded-lg">
                            <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                                <User className="w-5 h-5 mr-2 text-blue-600" />
                                Service Details
                            </h3>
                            <div className="space-y-2">
                                <p><span className="font-medium">Service:</span> {appointment.serviceType}</p>
                                <p><span className="font-medium">Price:</span> LKR {getServicePrice(appointment.serviceType).toFixed(2)}</p>
                                <p><span className="font-medium">Veterinarian:</span> Dr. {appointment.veterinarian}</p>
                            </div>
                        </div>

                        <div className="bg-gray-50 p-4 rounded-lg">
                            <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                                <FileText className="w-5 h-5 mr-2 text-blue-600" />
                                Payment & Status
                            </h3>
                            <div className="space-y-2">
                                <p><span className="font-medium">Payment Method:</span> {appointment.paymentMethod === 'cash' ? 'Cash on Arrival' : 'Saved Card'}</p>
                                <p><span className="font-medium">Status:</span> {appointment.status || 'Pending'}</p>
                            </div>
                        </div>
                    </div>

                    {/* Notes Section */}
                    {appointment.notes && (
                        <div className="bg-blue-50 p-4 rounded-lg">
                            <h3 className="font-semibold text-gray-900 mb-3">Additional Notes</h3>
                            <p className="text-gray-700">{appointment.notes}</p>
                        </div>
                    )}

                    {/* Report Info */}
                    <div className="mt-8 p-4 bg-green-50 rounded-lg">
                        <h3 className="font-semibold text-green-800 mb-2">PDF Report Generation</h3>
                        <p className="text-green-700 text-sm">
                            Click "Generate Report" to download a professional PDF report of this appointment. 
                            The PDF includes all appointment details, proper formatting, and can be used for your records or insurance purposes.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AppointmentDetails;
