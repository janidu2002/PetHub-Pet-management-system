import React, { useEffect, useState } from 'react';
import { 
  Star, 
  Check, 
  X, 
  Calendar, 
  DollarSign, 
  Users, 
  Heart, 
  Shield, 
  Home, 
  Phone,
  CreditCard,
  TrendingUp,
  AlertCircle,
  Clock,
  Zap
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const UserSubscriptionInterface = () => {
  const { user } = useAuth();
  const [packages, setPackages] = useState([]);
  const [userSubscriptions, setUserSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [showSubscribeModal, setShowSubscribeModal] = useState(false);
  const [billingCycle, setBillingCycle] = useState('monthly');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [packagesRes, subscriptionsRes] = await Promise.all([
        api.get('/packages'),
        api.get('/packages/user/subscriptions')
      ]);

      if (packagesRes.data.success) {
        setPackages(packagesRes.data.data);
      }

      if (subscriptionsRes.data.success) {
        setUserSubscriptions(subscriptionsRes.data.data);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      setError('Failed to load packages. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubscribe = async () => {
    if (!selectedPackage) return;

    try {
      const { data } = await api.post(`/packages/${selectedPackage._id}/subscribe`, {
        paymentMethod: 'card'
      });

      if (data.success) {
        alert('Successfully subscribed!');
        setShowSubscribeModal(false);
        setSelectedPackage(null);
        loadData();
      }
    } catch (error) {
      console.error('Error subscribing:', error);
      alert('Failed to subscribe. Please try again.');
    }
  };

  const handleCancelSubscription = async (subscriptionId) => {
    if (!window.confirm('Are you sure you want to cancel this subscription?')) {
      return;
    }

    try {
      const { data } = await api.put(`/packages/subscriptions/${subscriptionId}/cancel`, {
        reason: 'User requested cancellation'
      });

      if (data.success) {
        alert('Subscription cancelled successfully');
        loadData();
      }
    } catch (error) {
      console.error('Error cancelling subscription:', error);
      alert('Failed to cancel subscription. Please try again.');
    }
  };

  const getBenefitIcon = (benefit) => {
    switch (benefit) {
      case 'priorityBooking': return <Zap className="w-4 h-4 text-yellow-500" />;
      case 'homeVisits': return <Home className="w-4 h-4 text-green-500" />;
      case 'emergencyHotline': return <Phone className="w-4 h-4 text-red-500" />;
      case 'petInsurance': return <Shield className="w-4 h-4 text-blue-500" />;
      default: return <Check className="w-4 h-4 text-green-500" />;
    }
  };

  const getBenefitText = (benefit) => {
    switch (benefit) {
      case 'priorityBooking': return 'Priority Booking';
      case 'homeVisits': return 'Home Visits';
      case 'emergencyHotline': return '24/7 Emergency Hotline';
      case 'petInsurance': return 'Pet Insurance Coverage';
      default: return benefit;
    }
  };

  const formatPrice = (price, cycle) => {
    return `$${price}/${cycle === 'yearly' ? 'year' : 'month'}`;
  };

  const isSubscribedToPackage = (packageId) => {
    return userSubscriptions.some(sub => 
      sub.package._id === packageId && sub.status === 'active'
    );
  };

  const filteredPackages = packages.filter(pkg => pkg.billingCycle === billingCycle);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <X className="w-8 h-8 text-red-600" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Packages</h3>
          <p className="text-gray-500 mb-4">{error}</p>
          <button
            onClick={() => {
              setError(null);
              setLoading(true);
              loadData();
            }}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const activeSubscription = getActiveSubscription();

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">Service Packages</h1>
        <p className="text-xl text-gray-600 max-w-3xl mx-auto">
          Choose the perfect care plan for your beloved pets. All packages include comprehensive health monitoring and expert veterinary care.
        </p>
      </div>

      {/* Current Subscription Status */}
      {activeSubscription && (
        <div className="bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <Heart className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  Active Subscription: {activeSubscription.package.name}
                </h3>
                <p className="text-gray-600">
                  Expires on {new Date(activeSubscription.endDate).toLocaleDateString()}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-600">Days Remaining</p>
              <p className="text-2xl font-bold text-green-600">
                {Math.ceil((new Date(activeSubscription.endDate) - new Date()) / (1000 * 60 * 60 * 24))}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Billing Cycle Toggle */}
      <div className="flex justify-center">
        <div className="bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setBillingCycle('monthly')}
            className={`px-6 py-2 rounded-md font-medium transition-colors ${
              billingCycle === 'monthly'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Monthly
          </button>
          <button
            onClick={() => setBillingCycle('yearly')}
            className={`px-6 py-2 rounded-md font-medium transition-colors ${
              billingCycle === 'yearly'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Yearly
          </button>
        </div>
      </div>

      {/* Packages Grid */}
      {filteredPackages.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Heart className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No packages available</h3>
          <p className="text-gray-500">Please check back later for available service packages.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredPackages.map((pkg) => (
          <div
            key={pkg._id}
            className={`relative bg-white rounded-xl shadow-lg overflow-hidden transition-all duration-300 hover:shadow-xl hover:scale-105 ${
              pkg.isPopular && !isSubscribedToPackage(pkg._id) ? 'ring-2 ring-blue-500' : 
              isSubscribedToPackage(pkg._id) ? 'ring-2 ring-green-500' : ''
            }`}
          >
            {/* Popular Badge */}
            {pkg.isPopular && !isSubscribedToPackage(pkg._id) && (
              <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-2 bg-blue-500 text-white px-4 py-1 text-sm font-medium rounded-full z-10">
                Most Popular
              </div>
            )}
            
            {/* Current Plan Badge */}
            {isSubscribedToPackage(pkg._id) && (
              <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-2 bg-green-500 text-white px-4 py-1 text-sm font-medium rounded-full z-10">
                Current Plan
              </div>
            )}

            {/* Package Content */}
            <div className="p-8 text-center">
              {/* Icon */}
              <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${
                pkg.name === 'Basic Care' ? 'bg-green-100' :
                pkg.name === 'Premium Care' ? 'bg-blue-100' :
                'bg-purple-100'
              }`}>
                {pkg.name === 'Basic Care' ? (
                  <Heart className="w-8 h-8 text-green-600" />
                ) : pkg.name === 'Premium Care' ? (
                  <Star className="w-8 h-8 text-blue-600" />
                ) : (
                  <Shield className="w-8 h-8 text-purple-600" />
                )}
              </div>

              {/* Title */}
              <h3 className="text-2xl font-bold text-gray-900 mb-2">{pkg.name}</h3>
              
              {/* Subtitle */}
              <p className="text-gray-600 mb-6">{pkg.description}</p>

              {/* Price */}
              <div className="text-4xl font-bold text-gray-900 mb-8">
                {formatPrice(pkg.price, pkg.billingCycle)}
              </div>

              {/* Features */}
              <div className="mb-8">
                <ul className="space-y-3 text-left">
                  {pkg.services.slice(0, 4).map((service, index) => (
                    <li key={index} className="flex items-center text-gray-700">
                      <Check className="w-5 h-5 text-green-500 mr-3 flex-shrink-0" />
                      {service}
                    </li>
                  ))}
                  {pkg.benefits?.discountsOnProducts > 0 && (
                    <li className="flex items-center text-gray-700">
                      <Check className="w-5 h-5 text-green-500 mr-3 flex-shrink-0" />
                      {pkg.benefits.discountsOnProducts}% product discount
                    </li>
                  )}
                </ul>
              </div>

              {/* Subscribe Button */}
              <button
                onClick={() => {
                  setSelectedPackage(pkg);
                  setShowSubscribeModal(true);
                }}
                disabled={isSubscribedToPackage(pkg._id)}
                className={`w-full py-3 px-6 rounded-lg font-semibold transition-colors ${
                  isSubscribedToPackage(pkg._id)
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : pkg.name === 'Basic Care'
                    ? 'bg-green-600 text-white hover:bg-green-700'
                    : pkg.name === 'Premium Care'
                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                    : 'bg-purple-600 text-white hover:bg-purple-700'
                }`}
              >
                {isSubscribedToPackage(pkg._id) ? 'Already Subscribed' : 
                 pkg.name === 'Basic Care' ? 'Learn More' :
                 pkg.name === 'Premium Care' ? 'Subscribe Now' :
                 'Go Premium'}
              </button>
            </div>
          </div>
        ))}
        </div>
      )}

      {/* Subscription History */}
      {userSubscriptions.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Subscription History</h2>
          <div className="space-y-4">
            {userSubscriptions.map((subscription) => (
              <div key={subscription._id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-gray-900">{subscription.package.name}</h3>
                    <p className="text-sm text-gray-600">
                      {new Date(subscription.startDate).toLocaleDateString()} - {new Date(subscription.endDate).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center space-x-4">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                      subscription.status === 'active' ? 'bg-green-100 text-green-800' :
                      subscription.status === 'expired' ? 'bg-gray-100 text-gray-800' :
                      subscription.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {subscription.status.charAt(0).toUpperCase() + subscription.status.slice(1)}
                    </span>
                    {subscription.status === 'active' && (
                      <button
                        onClick={() => handleCancelSubscription(subscription._id)}
                        className="text-red-600 hover:text-red-800 text-sm font-medium"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Subscribe Modal */}
      {showSubscribeModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4">
              {isSubscribedToPackage(selectedPackage?._id) ? 
                `Already Subscribed to ${selectedPackage?.name}` : 
                `Subscribe to ${selectedPackage?.name}`}
            </h3>
            
            <div className="space-y-4 mb-6">
              <div className="flex justify-between">
                <span className="text-gray-600">Package:</span>
                <span className="font-medium">{selectedPackage?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Price:</span>
                <span className="font-medium">
                  {formatPrice(selectedPackage?.price, selectedPackage?.billingCycle)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Billing:</span>
                <span className="font-medium capitalize">{selectedPackage?.billingCycle}</span>
              </div>
            </div>

            {activeSubscription && !isSubscribedToPackage(selectedPackage?._id) && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <div className="flex items-start">
                  <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5 mr-2" />
                  <div className="text-sm text-blue-800">
                    <p className="font-medium mb-1">Important:</p>
                    <p>You can only have one active subscription at a time. Subscribing to a new package will replace your current subscription.</p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex space-x-4">
              <button
                onClick={() => {
                  setShowSubscribeModal(false);
                  setSelectedPackage(null);
                }}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                {isSubscribedToPackage(selectedPackage?._id) ? 'Close' : 'Cancel'}
              </button>
              {!isSubscribedToPackage(selectedPackage?._id) && (
                <button
                  onClick={handleSubscribe}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Confirm Subscription
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserSubscriptionInterface;
