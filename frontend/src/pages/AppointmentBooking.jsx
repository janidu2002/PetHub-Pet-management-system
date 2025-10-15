import React, { useState, useEffect } from 'react';
import { Calendar, Clock, PawPrint } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../services/api';

const AppointmentBooking = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [formData, setFormData] = useState({
        petName: '',
        petType: '',
        serviceType: '',
        appointmentDate: '',
        appointmentTime: '',
        veterinarian: '',
        notes: '',
        paymentMethod: 'cash'
    });

    const [selectedServicePrice, setSelectedServicePrice] = useState(0);
    const [availableTimeSlots, setAvailableTimeSlots] = useState([]);
    const [bookedTimeSlots, setBookedTimeSlots] = useState([]);
    const [isLoadingSlots, setIsLoadingSlots] = useState(false);
    const [showBookingForm, setShowBookingForm] = useState(false);
    const [selectedDoctor, setSelectedDoctor] = useState(null);
    const [savedMethods, setSavedMethods] = useState([]);
    const [showPaymentForm, setShowPaymentForm] = useState(false);
    const [paymentForm, setPaymentForm] = useState({
        cardNumber: '',
        expiryDate: '',
        cvv: '',
        cardholderName: '',
        cardLabel: ''
    });
    const [validationErrors, setValidationErrors] = useState({
        cardNumber: '',
        expiryDate: '',
        cvv: '',
        cardholderName: ''
    });
    
    const serviceTypes = {
        'Vaccination': 3000.00,
        'Grooming': 2500.00,
        'Checkup': 2000.00,
        'Surgery': 15000.00,
        'Dental': 4500.00
    };
    
    const allTimeSlots = ['09:00 AM', '10:00 AM', '11:00 AM', '02:00 PM', '03:00 PM', '04:00 PM'];

    // Payment method functions (copied from Checkout.jsx)
    const formatCardNumber = (value) => {
        const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
        const matches = v.match(/\d{4,16}/g);
        const match = matches && matches[0] || '';
        const parts = [];
        for (let i = 0, len = match.length; i < len; i += 4) {
            parts.push(match.substring(i, i + 4));
        }
        if (parts.length) {
            return parts.join(' ');
        } else {
            return v;
        }
    };

    const validateCardNumber = (cardNumber) => {
        const cleaned = cardNumber.replace(/\s/g, '');
        if (cleaned.length < 13 || cleaned.length > 19) return false;
        
        const testCards = [
            '4111111111111111', '5555555555554444', '378282246310005', '6011111111111117',
            '4242424242424242', '4000000000000002', '4000000000000069', '4000000000000119'
        ];
        
        if (testCards.includes(cleaned)) return true;
        
        let sum = 0;
        let isEven = false;
        for (let i = cleaned.length - 1; i >= 0; i--) {
            let digit = parseInt(cleaned[i]);
            if (isEven) {
                digit *= 2;
                if (digit > 9) digit -= 9;
            }
            sum += digit;
            isEven = !isEven;
        }
        return sum % 10 === 0;
    };

    const validateExpiryDate = (expiryDate) => {
        if (!expiryDate || !expiryDate.includes('/')) return false;
        const [month, year] = expiryDate.split('/');
        const monthNum = parseInt(month);
        const yearNum = parseInt(year);
        const currentYear = new Date().getFullYear() % 100;
        const currentMonth = new Date().getMonth() + 1;
        
        if (monthNum < 1 || monthNum > 12) return false;
        if (yearNum < currentYear || (yearNum === currentYear && monthNum < currentMonth)) return false;
        return true;
    };

    const validateCVV = (cvv) => {
        return /^\d{3,4}$/.test(cvv);
    };

    const formatExpiryDate = (value) => {
        const v = value.replace(/\D/g, '');
        if (v.length >= 2) {
            return v.substring(0, 2) + '/' + v.substring(2, 4);
        }
        return v;
    };

    useEffect(() => {
        // Handle pre-selected doctor from doctor profile page
        if (location.state?.selectedDoctor) {
            const selectedDoctor = location.state.selectedDoctor;
            setSelectedDoctor(selectedDoctor);
            setFormData(prev => ({
                ...prev,
                veterinarian: selectedDoctor.name
            }));
            setShowBookingForm(true);
        }
    }, [location.state]);

    // Load payment methods
    useEffect(() => {
        const loadCards = async () => {
            try {
                const { data } = await api.get('/payment/methods');
                if (data.success) {
                    setSavedMethods(data.methods);
                }
            } catch (error) {
                console.error('Failed to load payment methods:', error);
            }
        };
        loadCards();
    }, []);

    // Check available time slots when doctor and date are selected
    useEffect(() => {
        const checkAvailableSlots = async () => {
            if (formData.veterinarian && formData.appointmentDate) {
                setIsLoadingSlots(true);
                try {
                    const { data } = await api.get('/appointments/available-slots', {
                        params: {
                            veterinarian: formData.veterinarian,
                            appointmentDate: formData.appointmentDate
                        }
                    });
                    
                    if (data.success) {
                        setAvailableTimeSlots(data.data.availableTimeSlots);
                        setBookedTimeSlots(data.data.bookedTimeSlots);
                        
                        // If currently selected time is no longer available, clear it
                        if (formData.appointmentTime && !data.data.availableTimeSlots.includes(formData.appointmentTime)) {
                            setFormData(prev => ({ ...prev, appointmentTime: '' }));
                        }
                    }
                } catch (error) {
                    console.error('Failed to check available slots:', error);
                    setAvailableTimeSlots(allTimeSlots); // Fallback to all slots
                    setBookedTimeSlots([]);
                } finally {
                    setIsLoadingSlots(false);
                }
            } else {
                setAvailableTimeSlots(allTimeSlots);
                setBookedTimeSlots([]);
            }
        };

        checkAvailableSlots();
    }, [formData.veterinarian, formData.appointmentDate]);

    const handleServiceChange = (serviceType) => {
        setFormData({...formData, serviceType});
        setSelectedServicePrice(serviceTypes[serviceType] || 0);
    };

    // Payment method handlers
    const handleCardNumberChange = (e) => {
        const formatted = formatCardNumber(e.target.value);
        setPaymentForm({...paymentForm, cardNumber: formatted});
        
        const isValid = validateCardNumber(formatted);
        setValidationErrors(prev => ({
            ...prev,
            cardNumber: formatted && !isValid ? 'Invalid card number. Try: 4111 1111 1111 1111 (Visa) or 5555 5555 5555 4444 (Mastercard)' : ''
        }));
    };

    const handleExpiryChange = (e) => {
        const formatted = formatExpiryDate(e.target.value);
        setPaymentForm({...paymentForm, expiryDate: formatted});
        
        const isValid = validateExpiryDate(formatted);
        setValidationErrors(prev => ({
            ...prev,
            expiryDate: formatted && !isValid ? 'Invalid expiry date' : ''
        }));
    };

    const handleCVVChange = (e) => {
        const value = e.target.value.replace(/\D/g, '').slice(0, 4);
        setPaymentForm({...paymentForm, cvv: value});
        
        const isValid = validateCVV(value);
        setValidationErrors(prev => ({
            ...prev,
            cvv: value && !isValid ? 'Invalid CVV' : ''
        }));
    };

    const handleCardholderNameChange = (e) => {
        const value = e.target.value;
        setPaymentForm({...paymentForm, cardholderName: value});
        
        const isValid = value.trim().length >= 2;
        setValidationErrors(prev => ({
            ...prev,
            cardholderName: value && !isValid ? 'Name must be at least 2 characters' : ''
        }));
    };

    const handleAddPaymentMethod = async () => {
        if (!paymentForm.cardNumber || !paymentForm.expiryDate || !paymentForm.cvv || !paymentForm.cardholderName) {
            alert('Please fill in all card details');
            return;
        }

        const isCardNumberValid = validateCardNumber(paymentForm.cardNumber);
        const isExpiryValid = validateExpiryDate(paymentForm.expiryDate);
        const isCVVValid = validateCVV(paymentForm.cvv);
        const isNameValid = paymentForm.cardholderName.trim().length >= 2;

        if (!isCardNumberValid) {
            alert('Please enter a valid card number');
            return;
        }

        if (!isExpiryValid) {
            alert('Please enter a valid expiry date');
            return;
        }

        if (!isCVVValid) {
            alert('Please enter a valid CVV');
            return;
        }

        if (!isNameValid) {
            alert('Please enter a valid cardholder name');
            return;
        }

        try {
            const cardNumber = paymentForm.cardNumber.replace(/\s/g, '');
            const [expMonth, expYear] = paymentForm.expiryDate.split('/');
            
            await api.post('/payment/methods', {
                brand: cardNumber.startsWith('4') ? 'Visa' : cardNumber.startsWith('5') ? 'Mastercard' : 'Unknown',
                last4: cardNumber.slice(-4),
                expMonth: parseInt(expMonth),
                expYear: parseInt(expYear),
                label: paymentForm.cardLabel || 'Card'
            });

            const { data } = await api.get('/payment/methods');
            if (data.success) {
                setSavedMethods(data.methods);
                setShowPaymentForm(false);
                setPaymentForm({
                    cardNumber: '',
                    expiryDate: '',
                    cvv: '',
                    cardholderName: '',
                    cardLabel: ''
                });
                setValidationErrors({
                    cardNumber: '',
                    expiryDate: '',
                    cvv: '',
                    cardholderName: ''
                });
                alert('Payment method added successfully!');
            }
        } catch (error) {
            const errorMessage = error.response?.data?.message || 'Failed to add payment method. Please try again.';
            alert(errorMessage);
            console.error('Add payment method error:', error);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        // Validate date - prevent past dates
        const selectedDate = new Date(formData.appointmentDate);
        const today = new Date();
        today.setHours(0, 0, 0, 0); // Reset time to start of day for accurate comparison
        
        if (selectedDate < today) {
            alert('Cannot book appointments for past dates. Please select a future date.');
            return;
        }
        
        // Check if selected time slot is still available
        if (!availableTimeSlots.includes(formData.appointmentTime)) {
            alert('The selected time slot is no longer available. Please choose another time.');
            return;
        }
        
        try {
            await api.post('/appointments', formData);
            alert('Appointment booked successfully!');
            setFormData({
                petName: '', petType: '', serviceType: '', 
                appointmentDate: '', appointmentTime: '', 
                veterinarian: '', notes: '', paymentMethod: 'cash'
            });
            setSelectedServicePrice(0);
            setAvailableTimeSlots(allTimeSlots);
            setShowBookingForm(false);
            setSelectedDoctor(null);
        } catch (error) {
            console.error('Error booking appointment:', error);
            const errorMessage = error.response?.data?.message || 'Failed to book appointment';
            alert(errorMessage);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 py-8">
            <div className="max-w-4xl mx-auto px-4">
                {/* Main Booking Form - Only show when a doctor is selected */}
                {showBookingForm && (
                    <div className="bg-white p-6 rounded-lg shadow-md">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-2xl font-bold flex items-center">
                                <PawPrint className="mr-2" /> Book Appointment
                            </h2>
                            <button
                                onClick={() => {
                                    if (selectedDoctor) {
                                        navigate(`/doctors/${selectedDoctor._id}`);
                                    } else {
                                        navigate('/doctors');
                                    }
                                }}
                                className="text-gray-500 hover:text-gray-700 text-xl font-bold"
                            >
                                ×
                            </button>
                        </div>
                        
                        {selectedDoctor && (
                            <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                                <p className="text-sm text-blue-800">
                                    <strong>Selected Doctor:</strong> {selectedDoctor.name} - {selectedDoctor.title}
                                </p>
                            </div>
                        )}
                
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium">Pet Name</label>
                            <input type="text" required 
                                value={formData.petName}
                                onChange={(e) => setFormData({...formData, petName: e.target.value})}
                                className="w-full p-2 border rounded" />
                        </div>
                        
                        <div>
                            <label className="block text-sm font-medium">Pet Type</label>
                            <input type="text" required 
                                value={formData.petType}
                                onChange={(e) => setFormData({...formData, petType: e.target.value})}
                                className="w-full p-2 border rounded" />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium">Service Type</label>
                        <select required 
                            value={formData.serviceType}
                            onChange={(e) => handleServiceChange(e.target.value)}
                            className="w-full p-2 border rounded">
                            <option value="">Select Service</option>
                            {Object.entries(serviceTypes).map(([service, price]) => (
                                <option key={service} value={service}>
                                    {service} - LKR {price.toFixed(2)}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium flex items-center">
                                <Calendar className="mr-1" size={16} /> Date
                            </label>
                            <input type="date" required 
                                value={formData.appointmentDate}
                                onChange={(e) => setFormData({...formData, appointmentDate: e.target.value})}
                                min={new Date().toISOString().split('T')[0]}
                                className="w-full p-2 border rounded" />
                        </div>
                        
                        <div>
                            <label className="block text-sm font-medium flex items-center">
                                <Clock className="mr-1" size={16} /> Time
                                {isLoadingSlots && (
                                    <span className="ml-2 text-xs text-blue-600">Checking availability...</span>
                                )}
                            </label>
                            <select required 
                                value={formData.appointmentTime}
                                onChange={(e) => setFormData({...formData, appointmentTime: e.target.value})}
                                disabled={isLoadingSlots}
                                className={`w-full p-2 border rounded ${isLoadingSlots ? 'bg-gray-100' : ''}`}>
                                <option value="">Select Time</option>
                                {allTimeSlots.map(time => {
                                    const isAvailable = availableTimeSlots.includes(time);
                                    const isBooked = bookedTimeSlots.includes(time);
                                    return (
                                        <option 
                                            key={time} 
                                            value={time}
                                            disabled={isBooked}
                                            className={isBooked ? 'text-gray-400 bg-gray-100' : ''}
                                        >
                                            {time} {isBooked ? '(Booked)' : ''}
                                        </option>
                                    );
                                })}
                            </select>
                            {bookedTimeSlots.length > 0 && (
                                <div className="mt-2">
                                    <p className="text-xs text-gray-600 mb-1">Time slot availability:</p>
                                    <div className="flex flex-wrap gap-2">
                                        {allTimeSlots.map(time => {
                                            const isAvailable = availableTimeSlots.includes(time);
                                            const isBooked = bookedTimeSlots.includes(time);
                                            return (
                                                <span 
                                                    key={time}
                                                    className={`px-2 py-1 text-xs rounded-full ${
                                                        isAvailable 
                                                            ? 'bg-green-100 text-green-800' 
                                                            : 'bg-red-100 text-red-800'
                                                    }`}
                                                >
                                                    {time} {isAvailable ? '✓' : '✗'}
                                                </span>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                            {availableTimeSlots.length === 0 && formData.veterinarian && formData.appointmentDate && (
                                <p className="text-xs text-red-600 mt-1">
                                    No available time slots for this doctor on the selected date
                                </p>
                            )}
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium">
                            Veterinarian
                            {location.state?.selectedDoctor && (
                                <span className="ml-2 text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                                    Pre-selected
                                </span>
                            )}
                        </label>
                        <input 
                            type="text"
                            value={formData.veterinarian}
                            readOnly
                            className={`w-full p-2 border rounded bg-gray-50 ${location.state?.selectedDoctor ? 'border-green-300 bg-green-50' : ''}`}
                        />
                        {location.state?.selectedDoctor && (
                            <p className="text-xs text-green-600 mt-1">
                                ✓ Doctor pre-selected from profile page
                            </p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium">Notes</label>
                        <textarea 
                            value={formData.notes}
                            onChange={(e) => setFormData({...formData, notes: e.target.value})}
                            className="w-full p-2 border rounded" rows="3" />
                    </div>

                    {/* Payment Section */}
                    <div className="border-t pt-4">
                        {selectedServicePrice > 0 && (
                            <div className="mb-4">
                                <div className="flex justify-between items-center mb-3">
                                    <span className="text-sm font-medium text-gray-700">Service price:</span>
                                    <span className="text-lg font-bold text-gray-900">LKR {selectedServicePrice.toFixed(2)}</span>
                                </div>
                            </div>
                        )}
                        
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-3">Payment Method</label>
                            
                            {/* Payment Method Selection */}
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 mb-2">Select Payment Method</label>
                                <select 
                                    className="w-full p-2 border rounded"
                                    value={formData.paymentMethod}
                                    onChange={(e) => {
                                        if (e.target.value === 'add_new') {
                                            setShowPaymentForm(true);
                                        } else {
                                            setFormData({...formData, paymentMethod: e.target.value});
                                        }
                                    }}
                                >
                                    <option value="cash">Cash on arrival</option>
                                    {savedMethods.map((method) => (
                                        <option key={method._id} value={method._id}>
                                            {method.label} •••• {method.last4} (exp {method.expMonth.toString().padStart(2, '0')}/{method.expYear})
                                        </option>
                                    ))}
                                    <option value="add_new">+ Add New Payment Method</option>
                                </select>
                            </div>

                            {/* Add New Payment Method Form */}
                            {showPaymentForm && (
                                <div className="mt-4 pt-4 border-t">
                                    <h3 className="font-medium mb-3">Add New Payment Method</h3>
                                    <div className="space-y-3">
                                        <div>
                                            <input 
                                                className={`border p-2 rounded w-full ${validationErrors.cardholderName ? 'border-red-500' : ''}`}
                                                placeholder="Cardholder Name" 
                                                value={paymentForm.cardholderName} 
                                                onChange={handleCardholderNameChange}
                                                required 
                                            />
                                            {validationErrors.cardholderName && (
                                                <p className="text-red-500 text-sm mt-1">{validationErrors.cardholderName}</p>
                                            )}
                                        </div>
                                        
                                        <div>
                                            <input 
                                                className={`border p-2 rounded w-full ${validationErrors.cardNumber ? 'border-red-500' : ''}`}
                                                placeholder="Card Number (4111 1111 1111 1111)" 
                                                value={paymentForm.cardNumber} 
                                                onChange={handleCardNumberChange}
                                                maxLength={19}
                                                required 
                                            />
                                            {validationErrors.cardNumber && (
                                                <p className="text-red-500 text-sm mt-1">{validationErrors.cardNumber}</p>
                                            )}
                                        </div>
                                        
                                        <div className="grid grid-cols-2 gap-3">
                                            <div>
                                                <input 
                                                    className={`border p-2 rounded w-full ${validationErrors.expiryDate ? 'border-red-500' : ''}`}
                                                    placeholder="MM/YY" 
                                                    value={paymentForm.expiryDate} 
                                                    onChange={handleExpiryChange}
                                                    maxLength={5}
                                                    required 
                                                />
                                                {validationErrors.expiryDate && (
                                                    <p className="text-red-500 text-sm mt-1">{validationErrors.expiryDate}</p>
                                                )}
                                            </div>
                                            <div>
                                                <input 
                                                    className={`border p-2 rounded w-full ${validationErrors.cvv ? 'border-red-500' : ''}`}
                                                    placeholder="CVV" 
                                                    value={paymentForm.cvv} 
                                                    onChange={handleCVVChange}
                                                    maxLength={4}
                                                    required 
                                                />
                                                {validationErrors.cvv && (
                                                    <p className="text-red-500 text-sm mt-1">{validationErrors.cvv}</p>
                                                )}
                                            </div>
                                        </div>
                                        
                                        <div>
                                            <input 
                                                className="border p-2 rounded w-full" 
                                                placeholder="Card label (e.g., Personal Card)" 
                                                value={paymentForm.cardLabel} 
                                                onChange={e=>setPaymentForm({...paymentForm, cardLabel:e.target.value})} 
                                            />
                                        </div>
                                        
                                        <div className="flex gap-2">
                                            <button
                                                type="button"
                                                onClick={handleAddPaymentMethod}
                                                className="flex-1 bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
                                            >
                                                Add Payment Method
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setShowPaymentForm(false)}
                                                className="px-4 py-2 border border-gray-300 text-gray-700 rounded hover:bg-gray-50"
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                            <button type="submit" className="w-full bg-blue-600 text-white p-3 rounded hover:bg-blue-700 font-medium">
                                {selectedServicePrice > 0 ? `Book & Pay LKR ${selectedServicePrice.toFixed(2)}` : 'Book Appointment'}
                            </button>
                        </form>
                    </div>
                )}
                
                {!showBookingForm && (
                    <div className="bg-white p-8 rounded-lg shadow-md text-center">
                        <h2 className="text-2xl font-bold text-gray-900 mb-4">Book an Appointment</h2>
                        <p className="text-gray-600 mb-6">Please select a doctor from the doctor profiles to book an appointment.</p>
                        <button
                            onClick={() => navigate('/doctors')}
                            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 font-medium"
                        >
                            Browse Doctors
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AppointmentBooking;