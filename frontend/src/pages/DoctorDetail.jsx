import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, Star } from 'lucide-react';
import api from '../services/api';
import { getDoctorPhoto } from '../utils/doctorUtils';

const DoctorDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [doctor, setDoctor] = useState(null);
    const [loading, setLoading] = useState(true);
    const [imageError, setImageError] = useState(false);

    const handleImageError = () => {
        setImageError(true);
    };

    useEffect(() => {
        const loadDoctor = async () => {
            try {
                const { data } = await api.get(`/doctors/${id}`);
                if (data.success) {
                    setDoctor(data.data);
                }
            } catch (error) {
                console.error('Failed to load doctor:', error);
            } finally {
                setLoading(false);
            }
        };
        loadDoctor();
    }, [id]);

    const getDoctorPhotoSrc = () => {
        if (imageError) {
            return '/petbg.jpg';
        }
        return getDoctorPhoto(doctor?.name);
    };

    const handleBookAppointment = () => {
        navigate('/appointments/book', { state: { selectedDoctor: doctor } });
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 py-8">
                <div className="max-w-4xl mx-auto px-4">
                    <div className="bg-white rounded-lg shadow-md p-8">
                        <div className="animate-pulse">
                            <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
                            <div className="flex items-start space-x-6">
                                <div className="w-32 h-32 bg-gray-200 rounded-full"></div>
                                <div className="flex-1">
                                    <div className="h-8 bg-gray-200 rounded w-1/2 mb-2"></div>
                                    <div className="h-4 bg-gray-200 rounded w-1/3 mb-4"></div>
                                    <div className="flex space-x-2 mb-4">
                                        <div className="h-6 bg-gray-200 rounded w-24"></div>
                                        <div className="h-6 bg-gray-200 rounded w-16"></div>
                                        <div className="h-6 bg-gray-200 rounded w-20"></div>
                                    </div>
                                    <div className="h-10 bg-gray-200 rounded w-40"></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (!doctor) {
        return (
            <div className="min-h-screen bg-gray-50 py-8">
                <div className="max-w-4xl mx-auto px-4">
                    <div className="bg-white rounded-lg shadow-md p-8 text-center">
                        <h2 className="text-2xl font-bold text-gray-600 mb-4">Doctor Not Found</h2>
                        <p className="text-gray-500 mb-6">The doctor you're looking for doesn't exist.</p>
                        <button
                            onClick={() => navigate('/doctors')}
                            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
                        >
                            Back to Doctors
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
                    {/* Back Button */}
                    <button
                        onClick={() => navigate('/doctors')}
                        className="flex items-center text-gray-600 hover:text-gray-800 mb-6"
                    >
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        Back
                    </button>

                    {/* Doctor Profile */}
                    <div className="flex flex-col md:flex-row items-start space-y-6 md:space-y-0 md:space-x-8">
                        {/* Doctor Photo */}
                        <div className="flex-shrink-0">
                            <img
                                src={getDoctorPhotoSrc()}
                                alt={doctor.name}
                                className="w-32 h-32 rounded-full object-cover object-center object-top bg-gray-100 shadow-lg"
                                onError={handleImageError}
                                loading="lazy"
                            />
                        </div>

                        {/* Doctor Info */}
                        <div className="flex-1">
                            <h1 className="text-3xl font-bold text-gray-900 mb-2">{doctor.name}</h1>
                            <p className="text-xl text-gray-600 mb-4">{doctor.title || 'Veterinarian'}</p>

                            {/* Tags */}
                            <div className="flex flex-wrap gap-2 mb-6">
                                <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm font-medium">
                                    {doctor.specialization || 'General Practice'}
                                </span>
                                <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
                                    {doctor.experience || '5+'} yrs exp
                                </span>
                            </div>

                            {/* Book Button */}
                            <button
                                onClick={handleBookAppointment}
                                className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 font-medium transition-colors"
                            >
                                Book with Dr.
                            </button>
                        </div>
                    </div>

                    {/* About Section */}
                    <div className="mt-8 pt-8 border-t border-gray-200">
                        <h2 className="text-2xl font-bold text-gray-900 mb-4">About</h2>
                        <p className="text-gray-700 leading-relaxed">
                            {doctor.bio || `Dedicated veterinarian providing compassionate care for pets. Areas of interest include preventive care and client education. With ${doctor.experience || '5+'} years of experience in ${doctor.specialization || 'general veterinary practice'}, Dr. ${doctor.name?.split(' ')[1] || 'Smith'} is committed to ensuring the health and wellbeing of your beloved pets.`}
                        </p>
                    </div>

                    {/* Additional Info */}
                    <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="bg-gray-50 p-4 rounded-lg">
                            <div className="flex items-center mb-2">
                                <Calendar className="w-5 h-5 text-blue-600 mr-2" />
                                <h3 className="font-semibold text-gray-900">Availability</h3>
                            </div>
                            <p className="text-gray-600 text-sm">Monday - Friday: 9:00 AM - 5:00 PM</p>
                            <p className="text-gray-600 text-sm">Saturday: 9:00 AM - 2:00 PM</p>
                        </div>

                        <div className="bg-gray-50 p-4 rounded-lg">
                            <div className="flex items-center mb-2">
                                <Clock className="w-5 h-5 text-blue-600 mr-2" />
                                <h3 className="font-semibold text-gray-900">Consultation Time</h3>
                            </div>
                            <p className="text-gray-600 text-sm">30-45 minutes per appointment</p>
                        </div>

                        <div className="bg-gray-50 p-4 rounded-lg">
                            <div className="flex items-center mb-2">
                                <Star className="w-5 h-5 text-blue-600 mr-2" />
                                <h3 className="font-semibold text-gray-900">Rating</h3>
                            </div>
                            <p className="text-gray-600 text-sm">4.8/5.0 (Based on patient reviews)</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DoctorDetail;