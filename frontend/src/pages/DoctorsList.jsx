import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Star, Calendar, Clock } from 'lucide-react';
import api from '../services/api';
import { getDoctorPhoto } from '../utils/doctorUtils';

const DoctorsList = () => {
    const navigate = useNavigate();
    const [doctors, setDoctors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [imageErrors, setImageErrors] = useState({});

    const handleImageError = (doctorId) => {
        setImageErrors(prev => ({ ...prev, [doctorId]: true }));
    };

    useEffect(() => {
        const loadDoctors = async () => {
            try {
                const { data } = await api.get('/doctors');
                if (data.success) {
                    setDoctors(data.data);
                }
            } catch (error) {
                console.error('Failed to load doctors:', error);
            } finally {
                setLoading(false);
            }
        };
        loadDoctors();
    }, []);

    const getDoctorPhotoSrc = (doctor) => {
        // If image failed to load, use fallback
        if (imageErrors[doctor._id]) {
            return '/petbg.jpg';
        }
        return getDoctorPhoto(doctor.name);
    };

    const handleCardClick = (doctorId) => {
        navigate(`/doctors/${doctorId}`);
    };


    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 py-8">
                <div className="max-w-7xl mx-auto px-4">
                    <div className="animate-pulse">
                        <div className="h-8 bg-gray-200 rounded w-1/4 mb-8"></div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {[1, 2, 3].map((i) => (
                                <div key={i} className="bg-white rounded-lg shadow-md p-6">
                                    <div className="flex items-start space-x-4">
                                        <div className="w-20 h-20 bg-gray-200 rounded-full"></div>
                                        <div className="flex-1">
                                            <div className="h-6 bg-gray-200 rounded w-3/4 mb-2"></div>
                                            <div className="h-4 bg-gray-200 rounded w-1/2 mb-4"></div>
                                            <div className="h-8 bg-gray-200 rounded w-full"></div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 py-8">
            <div className="max-w-7xl mx-auto px-4">
                {/* Header */}
                <div className="text-center mb-12">
                    <h1 className="text-4xl font-bold text-gray-900 mb-4">
                        Our <span className="text-blue-600">Expert Team</span>
                    </h1>
                    <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                        Meet our experienced veterinarians who are dedicated to providing the best care 
                        for your beloved pets with compassion and expertise.
                    </p>
                </div>

                {/* Doctors Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {doctors.map((doctor) => (
                        <div 
                            key={doctor._id} 
                            onClick={() => handleCardClick(doctor._id)}
                            className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-all duration-300 hover:scale-105 cursor-pointer"
                        >
                            {/* Doctor Photo */}
                            <div className="relative bg-gray-100">
                                <img
                                    src={getDoctorPhotoSrc(doctor)}
                                    alt={doctor.name}
                                    className="w-full h-64 object-cover object-center object-top"
                                    onError={() => handleImageError(doctor._id)}
                                    loading="lazy"
                                />
                            </div>

                            {/* Doctor Info */}
                            <div className="p-6">
                                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                                    {doctor.name}
                                </h3>
                                <p className="text-blue-600 font-medium mb-3">
                                    {doctor.title || 'Veterinarian'}
                                </p>
                                <p className="text-gray-600 mb-4">
                                    <strong>Specialization:</strong> {doctor.specialization || 'General Practice'}
                                </p>
                                
                                {/* Experience and Rating */}
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center text-sm text-gray-500">
                                        <Calendar className="w-4 h-4 mr-1" />
                                        {doctor.experienceYears || '5+'} years exp
                                    </div>
                                    <div className="flex items-center text-sm text-gray-500">
                                        <Star className="w-4 h-4 mr-1 text-yellow-400" />
                                        4.8/5.0
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Empty State */}
                {doctors.length === 0 && (
                    <div className="text-center py-12">
                        <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-gray-900 mb-2">No doctors available</h3>
                        <p className="text-gray-500">Please check back later for available veterinarians.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default DoctorsList;
