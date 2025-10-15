import ServicePackage from '../models/ServicePackage.js';
import UserSubscription from '../models/UserSubscription.js';
import User from '../models/User.js';

// Get all active packages
export const getAllPackages = async (req, res) => {
  try {
    const packages = await ServicePackage.find({ isActive: true })
      .sort({ displayOrder: 1, createdAt: -1 });
    
    res.json({
      success: true,
      data: packages
    });
  } catch (error) {
    console.error('Error fetching packages:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get package by ID
export const getPackageById = async (req, res) => {
  try {
    const packageData = await ServicePackage.findById(req.params.id);
    
    if (!packageData) {
      return res.status(404).json({
        success: false,
        message: 'Package not found'
      });
    }
    
    res.json({
      success: true,
      data: packageData
    });
  } catch (error) {
    console.error('Error fetching package:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Create new package (admin only)
export const createPackage = async (req, res) => {
  try {
    const packageData = new ServicePackage(req.body);
    await packageData.save();
    
    res.status(201).json({
      success: true,
      message: 'Package created successfully',
      data: packageData
    });
  } catch (error) {
    console.error('Error creating package:', error);
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to create package'
    });
  }
};

// Update package (admin only)
export const updatePackage = async (req, res) => {
  try {
    const packageData = await ServicePackage.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!packageData) {
      return res.status(404).json({
        success: false,
        message: 'Package not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Package updated successfully',
      data: packageData
    });
  } catch (error) {
    console.error('Error updating package:', error);
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to update package'
    });
  }
};

// Delete package (admin only)
export const deletePackage = async (req, res) => {
  try {
    const packageData = await ServicePackage.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );
    
    if (!packageData) {
      return res.status(404).json({
        success: false,
        message: 'Package not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Package deactivated successfully'
    });
  } catch (error) {
    console.error('Error deactivating package:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Subscribe to package
export const subscribeToPackage = async (req, res) => {
  try {
    const { pets, paymentMethod = 'card' } = req.body;
    const packageId = req.params.id;
    const userId = req.user.id;
    
    // Check if package exists and is active
    const packageData = await ServicePackage.findById(packageId);
    if (!packageData || !packageData.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Package not found or inactive'
      });
    }
    
    // Check if user already has an active subscription for this package
    const existingSubscription = await UserSubscription.findOne({
      user: userId,
      package: packageId,
      status: { $in: ['active', 'pending'] }
    });
    
    if (existingSubscription) {
      return res.status(400).json({
        success: false,
        message: 'You already have an active subscription for this package'
      });
    }
    
    // Calculate end date based on billing cycle
    const startDate = new Date();
    const endDate = new Date();
    
    if (packageData.billingCycle === 'monthly') {
      endDate.setMonth(endDate.getMonth() + 1);
    } else if (packageData.billingCycle === 'yearly') {
      endDate.setFullYear(endDate.getFullYear() + 1);
    }
    
    // Create subscription
    const subscription = new UserSubscription({
      user: userId,
      package: packageId,
      startDate,
      endDate,
      status: 'pending',
      pets: pets || [],
      paymentDetails: {
        method: paymentMethod,
        amount: packageData.price,
        currency: 'USD'
      },
      nextBillingDate: endDate
    });
    
    await subscription.save();
    await subscription.populate('package', 'name price billingCycle services features');
    
    res.status(201).json({
      success: true,
      message: 'Subscription created successfully',
      data: subscription
    });
  } catch (error) {
    console.error('Error creating subscription:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get user subscriptions
export const getUserSubscriptions = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const subscriptions = await UserSubscription.find({ user: userId })
      .populate('package', 'name price billingCycle services features')
      .populate('pets', 'name type')
      .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      data: subscriptions
    });
  } catch (error) {
    console.error('Error fetching subscriptions:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Cancel subscription
export const cancelSubscription = async (req, res) => {
  try {
    const { reason } = req.body;
    const subscriptionId = req.params.id;
    const userId = req.user.id;
    
    const subscription = await UserSubscription.findOne({
      _id: subscriptionId,
      user: userId
    });
    
    if (!subscription) {
      return res.status(404).json({
        success: false,
        message: 'Subscription not found'
      });
    }
    
    if (subscription.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Subscription is already cancelled'
      });
    }
    
    subscription.status = 'cancelled';
    subscription.cancellationReason = reason;
    subscription.cancelledAt = new Date();
    
    await subscription.save();
    
    res.json({
      success: true,
      message: 'Subscription cancelled successfully'
    });
  } catch (error) {
    console.error('Error cancelling subscription:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get subscription usage
export const getSubscriptionUsage = async (req, res) => {
  try {
    const subscriptionId = req.params.id;
    const userId = req.user.id;
    
    const subscription = await UserSubscription.findOne({
      _id: subscriptionId,
      user: userId
    }).populate('package', 'limits benefits');
    
    if (!subscription) {
      return res.status(404).json({
        success: false,
        message: 'Subscription not found'
      });
    }
    
    // Calculate usage (this would be implemented based on actual usage tracking)
    const usage = {
      vetVisits: 0, // Would be calculated from actual appointments
      groomingSessions: 0, // Would be calculated from grooming records
      emergencyVisits: 0, // Would be calculated from emergency records
      phoneConsultations: 0 // Would be calculated from consultation records
    };
    
    res.json({
      success: true,
      data: {
        subscription,
        usage,
        limits: subscription.package.limits
      }
    });
  } catch (error) {
    console.error('Error fetching subscription usage:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get all packages for admin (including inactive)
export const getAllPackagesForAdmin = async (req, res) => {
  try {
    const packages = await ServicePackage.find()
      .sort({ displayOrder: 1, createdAt: -1 });
    
    res.json({
      success: true,
      data: packages
    });
  } catch (error) {
    console.error('Error fetching all packages:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get all subscriptions for admin
export const getAllSubscriptionsForAdmin = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    
    const filter = {};
    if (status) filter.status = status;
    
    const subscriptions = await UserSubscription.find(filter)
      .populate('user', 'name email')
      .populate('package', 'name price billingCycle')
      .populate('pets', 'name type')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await UserSubscription.countDocuments(filter);
    
    res.json({
      success: true,
      data: subscriptions,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });
  } catch (error) {
    console.error('Error fetching subscriptions:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Update subscription status (admin only)
export const updateSubscriptionStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const subscriptionId = req.params.id;
    
    const subscription = await UserSubscription.findById(subscriptionId);
    if (!subscription) {
      return res.status(404).json({
        success: false,
        message: 'Subscription not found'
      });
    }
    
    subscription.status = status;
    await subscription.save();
    
    res.json({
      success: true,
      message: 'Subscription status updated successfully'
    });
  } catch (error) {
    console.error('Error updating subscription status:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};
