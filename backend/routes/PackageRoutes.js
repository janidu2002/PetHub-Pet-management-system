import express from 'express';
import ServicePackage from '../models/ServicePackage.js';
import UserSubscription from '../models/UserSubscription.js';
import User from '../models/User.js';
import { protect, adminOnly } from '../middleware/auth-middleware.js';

const router = express.Router();

// GET /api/packages - Get all active packages
router.get('/', async (req, res) => {
  try {
    const { billingCycle, sortBy = 'displayOrder' } = req.query;
    
    const filter = { isActive: true };
    if (billingCycle) {
      filter.billingCycle = billingCycle;
    }
    
    let sortObj = { displayOrder: 1, price: 1 };
    if (sortBy === 'price_low') sortObj = { price: 1 };
    if (sortBy === 'price_high') sortObj = { price: -1 };
    if (sortBy === 'name') sortObj = { name: 1 };
    
    const packages = await ServicePackage.find(filter)
      .sort(sortObj)
      .select('-__v');
    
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
});

// GET /api/packages/:id - Get specific package
router.get('/:id', async (req, res) => {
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
});

// POST /api/packages - Create new package (admin only)
router.post('/', protect, adminOnly, async (req, res) => {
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
});

// PUT /api/packages/:id - Update package (admin only)
router.put('/:id', protect, adminOnly, async (req, res) => {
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
});

// DELETE /api/packages/:id - Deactivate package (admin only)
router.delete('/:id', protect, adminOnly, async (req, res) => {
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
});

// POST /api/packages/:id/subscribe - Subscribe to package
router.post('/:id/subscribe', protect, async (req, res) => {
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
    
    // Check if user already has an active subscription
    const existingSubscription = await UserSubscription.findOne({
      user: userId,
      status: 'active'
    });
    
    if (existingSubscription) {
      return res.status(400).json({
        success: false,
        message: 'You already have an active subscription. Please cancel your current subscription first.'
      });
    }
    
    // Calculate subscription dates
    const startDate = new Date();
    const endDate = new Date();
    
    if (packageData.billingCycle === 'monthly') {
      endDate.setMonth(endDate.getMonth() + 1);
    } else {
      endDate.setFullYear(endDate.getFullYear() + 1);
    }
    
    // Create subscription
    const subscription = new UserSubscription({
      user: userId,
      package: packageId,
      startDate,
      endDate,
      pets: pets || [],
      paymentMethod,
      nextPaymentDate: endDate
    });
    
    await subscription.save();
    await subscription.populate('package', 'name price billingCycle');
    
    res.status(201).json({
      success: true,
      message: 'Successfully subscribed to package',
      data: subscription
    });
  } catch (error) {
    console.error('Error creating subscription:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// GET /api/packages/user/subscriptions - Get user's subscriptions
router.get('/user/subscriptions', protect, async (req, res) => {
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
    console.error('Error fetching user subscriptions:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// PUT /api/packages/subscriptions/:id/cancel - Cancel subscription
router.put('/subscriptions/:id/cancel', protect, async (req, res) => {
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
    
    if (subscription.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Subscription is not active'
      });
    }
    
    subscription.status = 'cancelled';
    subscription.cancellationDate = new Date();
    subscription.cancellationReason = reason;
    subscription.autoRenew = false;
    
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
});

// GET /api/packages/subscriptions/:id/usage - Get subscription usage
router.get('/subscriptions/:id/usage', protect, async (req, res) => {
  try {
    const subscriptionId = req.params.id;
    const userId = req.user.id;
    
    const subscription = await UserSubscription.findOne({
      _id: subscriptionId,
      user: userId
    }).populate('package', 'limits');
    
    if (!subscription) {
      return res.status(404).json({
        success: false,
        message: 'Subscription not found'
      });
    }
    
    const usage = {
      vetVisits: {
        used: subscription.usage.vetVisits,
        limit: subscription.package.limits.vetVisits,
        unlimited: subscription.package.limits.vetVisits === 0
      },
      groomingSessions: {
        used: subscription.usage.groomingSessions,
        limit: subscription.package.limits.groomingSessions,
        unlimited: subscription.package.limits.groomingSessions === 0
      },
      emergencyVisits: {
        used: subscription.usage.emergencyVisits,
        limit: subscription.package.limits.emergencyVisits,
        unlimited: subscription.package.limits.emergencyVisits === 0
      },
      phoneConsultations: {
        used: subscription.usage.phoneConsultations,
        limit: subscription.package.limits.phoneConsultations,
        unlimited: subscription.package.limits.phoneConsultations === 0
      }
    };
    
    res.json({
      success: true,
      data: usage
    });
  } catch (error) {
    console.error('Error fetching usage:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// GET /api/packages/admin/all - Get all packages for admin (including inactive)
router.get('/admin/all', protect, adminOnly, async (req, res) => {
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
});

// GET /api/packages/admin/subscriptions - Get all subscriptions for admin
router.get('/admin/subscriptions', protect, adminOnly, async (req, res) => {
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
});

export default router;
