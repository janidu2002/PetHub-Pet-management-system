import User from '../models/User.js';
import Review from '../models/Review.js';
import ReviewReport from '../models/ReviewReport.js';
import Product from '../models/Product.js';
import Doctor from '../models/Doctor.js';
import Order from '../models/Order.js';
import Appointment from '../models/Appointment.js';

export const getAllAdmins = async (req, res) => {
  try {
    const admins = await User.find({ role: 'admin' }).select('-password');
    res.json({ success: true, admins });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
};

export const createAdmin = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ 
        success: false, 
        message: 'User already exists' 
      });
    }
    
    const admin = await User.create({
      name,
      email,
      password,
      role: 'admin'
    });
    
    res.status(201).json({
      success: true,
      admin: {
        _id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
};

export const updateAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email } = req.body;
    
    const admin = await User.findById(id);
    if (!admin || admin.role !== 'admin') {
      return res.status(404).json({ 
        success: false, 
        message: 'Admin not found' 
      });
    }
    
    if (email !== admin.email) {
      const emailExists = await User.findOne({ email });
      if (emailExists) {
        return res.status(400).json({ 
          success: false, 
          message: 'Email already in use' 
        });
      }
    }
    
    admin.name = name || admin.name;
    admin.email = email || admin.email;
    
    await admin.save();
    
    res.json({
      success: true,
      admin: {
        _id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
};

export const deleteAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (id === req.user._id.toString()) {
      return res.status(400).json({ 
        success: false, 
        message: 'Cannot delete your own admin account' 
      });
    }
    
    const admin = await User.findById(id);
    if (!admin || admin.role !== 'admin') {
      return res.status(404).json({ 
        success: false, 
        message: 'Admin not found' 
      });
    }
    
    await User.findByIdAndDelete(id);
    
    res.json({ 
      success: true, 
      message: 'Admin deleted successfully' 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
};

export const getDashboardStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ role: 'user' });
    const totalAdmins = await User.countDocuments({ role: 'admin' });
    const totalOrders = await Order.countDocuments();
    const totalAppointments = await Appointment.countDocuments({ status: { $ne: 'Cancelled' } });
    const totalProducts = await Product.countDocuments();
    const pendingReviews = await Review.countDocuments({ status: 'Pending' });
    
    const recentUsers = await User.find({ role: 'user' })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('-password');
    
    res.json({
      success: true,
      stats: {
        totalUsers,
        totalAdmins,
        totalOrders,
        totalAppointments,
        totalProducts,
        pendingReviews,
        recentUsers
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
};

// User Management Functions
export const getAllUsers = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', status = 'all' } = req.query;
    const skip = (page - 1) * limit;
    
    let query = { role: 'user' };
    
    // Add search functionality
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    
    // Add status filter
    if (status !== 'all') {
      query.isActive = status === 'active';
    }
    
    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await User.countDocuments(query);
    
    res.json({
      success: true,
      users,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
};

export const getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const user = await User.findById(id).select('-password');
    if (!user || user.role !== 'user') {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }
    
    res.json({
      success: true,
      user
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
};

export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, phone, address, bio } = req.body;
    
    const user = await User.findById(id);
    if (!user || user.role !== 'user') {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }
    
    if (email !== user.email) {
      const emailExists = await User.findOne({ email });
      if (emailExists) {
        return res.status(400).json({ 
          success: false, 
          message: 'Email already in use' 
        });
      }
    }
    
    user.name = name || user.name;
    user.email = email || user.email;
    user.phone = phone || user.phone;
    user.address = address || user.address;
    user.bio = bio || user.bio;
    
    await user.save();
    
    res.json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        address: user.address,
        bio: user.bio,
        isActive: user.isActive,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    
    const user = await User.findById(id);
    if (!user || user.role !== 'user') {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }
    
    await User.findByIdAndDelete(id);
    
    res.json({ 
      success: true, 
      message: 'User deleted successfully' 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
};

export const toggleUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    
    const user = await User.findById(id);
    if (!user || user.role !== 'user') {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }
    
    user.isActive = !user.isActive;
    await user.save();
    
    res.json({
      success: true,
      message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully`,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        isActive: user.isActive
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
};

// Review Management Functions

export const getAllReviews = async (req, res) => {
  try {
    const { page = 1, limit = 10, status = 'all', type = 'all', search = '' } = req.query;
    const skip = (page - 1) * limit;

    let filter = {};

    // Add status filter
    if (status !== 'all') {
      filter.status = status;
    }

    // Add type filter
    if (type !== 'all') {
      filter.reviewType = type;
    }

    // Add search filter
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { content: { $regex: search, $options: 'i' } },
        { 'user.name': { $regex: search, $options: 'i' } }
      ];
    }

    const reviews = await Review.find(filter)
      .populate('user', 'name email')
      .populate('product', 'name imageUrl')
      .populate('doctor', 'name title')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Review.countDocuments(filter);

    // Get report counts for each review
    const reviewIds = reviews.map(review => review._id);
    const reportCounts = await ReviewReport.aggregate([
      { $match: { review: { $in: reviewIds } } },
      { $group: { _id: '$review', count: { $sum: 1 } } }
    ]);

    const reportCountMap = {};
    reportCounts.forEach(item => {
      reportCountMap[item._id.toString()] = item.count;
    });

    // Add report counts to reviews
    const reviewsWithReports = reviews.map(review => ({
      ...review.toObject(),
      reportCount: reportCountMap[review._id.toString()] || 0
    }));

    res.json({
      success: true,
      reviews: reviewsWithReports,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const getReviewReports = async (req, res) => {
  try {
    const { id } = req.params;

    const reports = await ReviewReport.find({ review: id })
      .populate('user', 'name email')
      .populate('review')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      reports
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const moderateReview = async (req, res) => {
  try {
    const { id } = req.params;
    const { action, reason, response } = req.body;

    const review = await Review.findById(id);
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    // Check if review has reports - admins can only moderate reviews with reports
    const reportCount = await ReviewReport.countDocuments({ review: id });
    if (reportCount === 0) {
      return res.status(403).json({
        success: false,
        message: 'Admins can only moderate reviews that have been reported'
      });
    }

    switch (action) {
      case 'approve':
        review.status = 'Approved';
        break;
      case 'reject':
        review.status = 'Rejected';
        review.rejectionReason = reason;
        break;
      case 'respond':
        review.response = response;
        review.responseDate = new Date();
        review.status = 'Responded';
        break;
      case 'delete':
        await Review.findByIdAndDelete(id);
        
        // Update product ratings if it was a product review
        if (review.product) {
          await Review.calcAverageRatings(review.product, 'product');
        }
        
        return res.json({
          success: true,
          message: 'Review deleted successfully'
        });
      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid action'
        });
    }

    await review.save();

    // Update product ratings if it was a product review
    if (review.product) {
      await Review.calcAverageRatings(review.product, 'product');
    }

    res.json({
      success: true,
      message: `Review ${action}d successfully`,
      review
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
