import express from 'express';
import Review from '../models/Review.js';
import Product from '../models/Product.js';
import Doctor from '../models/Doctor.js';
import { protect, adminOnly } from '../middleware/auth-middleware.js';
import {
  createProductReview,
  getProductReviews,
  getProductReviewStats,
  createDoctorReview,
  getDoctorReviews,
  getDoctorReviewStats,
  updateReview,
  deleteReview,
  getUserReviews,
  voteOnReview,
  reportReview
} from '../controllers/ReviewController.js';

const router = express.Router();

// Helper function to update product rating aggregates
const updateProductRatings = async (productId) => {
  try {
    const reviews = await Review.find({ product: productId, status: 'Approved' });
    
    if (reviews.length === 0) {
      await Product.findByIdAndUpdate(productId, {
        averageRating: 0,
        totalReviews: 0,
        ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
      });
      return;
    }

    const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
    const averageRating = totalRating / reviews.length;
    
    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach(review => {
      distribution[review.rating]++;
    });

    await Product.findByIdAndUpdate(productId, {
      averageRating: Math.round(averageRating * 10) / 10, // Round to 1 decimal
      totalReviews: reviews.length,
      ratingDistribution: distribution
    });
  } catch (error) {
    console.error('Error updating product ratings:', error);
  }
};

// POST /api/reviews/product/:productId - Create product review
router.post('/product/:productId', protect, async (req, res) => {
  try {
    const { rating, reviewType, title, content, isAnonymous } = req.body;
    const { productId } = req.params;
    const userId = req.user.id;

    // Validate required fields
    if (!rating || !title || !content) {
      return res.status(400).json({
        success: false,
        message: 'Rating, title, and content are required'
      });
    }

    // Check if product exists
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // Check if user already reviewed this product
    const existingReview = await Review.findOne({ 
      user: userId, 
      product: productId 
    });
    
    if (existingReview) {
      return res.status(400).json({
        success: false,
        message: 'You have already reviewed this product'
      });
    }

    // Create new review
    const review = new Review({
      user: userId,
      product: productId,
      rating,
      reviewType: reviewType || 'Review',
      title,
      content,
      isAnonymous: isAnonymous || false,
      verifiedPurchase: true // For now, assume all reviews are from verified purchases
    });

    await review.save();
    await review.populate('user', 'name email');

    // Update product rating aggregates
    await updateProductRatings(productId);

    res.status(201).json({
      success: true,
      message: 'Review created successfully',
      data: review
    });
  } catch (error) {
    console.error('Error creating review:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// GET /api/reviews/product/:productId - Get reviews for specific product
router.get('/product/:productId', async (req, res) => {
  try {
    const { productId } = req.params;
    const { page = 1, limit = 10, sort = 'newest' } = req.query;

    // Check if product exists
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // Build sort object
    let sortObj = { createdAt: -1 }; // Default: newest first
    if (sort === 'oldest') sortObj = { createdAt: 1 };
    if (sort === 'highest') sortObj = { rating: -1 };
    if (sort === 'lowest') sortObj = { rating: 1 };

    // Only show approved reviews to public users
    const filter = { 
      product: productId,
      status: 'Approved' // Only show approved reviews, exclude pending and rejected
    };

    const reviews = await Review.find(filter)
      .populate('user', 'name email')
      .sort(sortObj)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Review.countDocuments(filter);

    res.json({
      success: true,
      data: reviews,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });
  } catch (error) {
    console.error('Error fetching reviews:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// GET /api/reviews/product/:productId/stats - Get product rating statistics
router.get('/product/:productId/stats', async (req, res) => {
  try {
    const { productId } = req.params;

    const product = await Product.findById(productId).select('averageRating totalReviews ratingDistribution');
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    res.json({
      success: true,
      data: {
        averageRating: product.averageRating,
        totalReviews: product.totalReviews,
        ratingDistribution: product.ratingDistribution
      }
    });
  } catch (error) {
    console.error('Error fetching review stats:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// POST /api/reviews/service/:doctorId - Create service review
router.post('/service/:doctorId', protect, async (req, res) => {
  try {
    const { rating, reviewType, title, content, isAnonymous } = req.body;
    const { doctorId } = req.params;
    const userId = req.user.id;

    // Validate required fields
    if (!rating || !title || !content) {
      return res.status(400).json({
        success: false,
        message: 'Rating, title, and content are required'
      });
    }

    // Check if doctor exists
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found'
      });
    }

    // Check if user already reviewed this doctor
    const existingReview = await Review.findOne({ 
      user: userId, 
      doctor: doctorId 
    });
    
    if (existingReview) {
      return res.status(400).json({
        success: false,
        message: 'You have already reviewed this doctor'
      });
    }

    // Create new review
    const review = new Review({
      user: userId,
      doctor: doctorId,
      rating,
      reviewType: reviewType || 'Review',
      title,
      content,
      isAnonymous: isAnonymous || false
    });

    await review.save();
    await review.populate('user', 'name email');

    res.status(201).json({
      success: true,
      message: 'Review created successfully',
      data: review
    });
  } catch (error) {
    console.error('Error creating review:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// GET /api/reviews/service/:doctorId - Get reviews for specific doctor
router.get('/service/:doctorId', async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { page = 1, limit = 10, sort = 'newest' } = req.query;

    // Check if doctor exists
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found'
      });
    }

    // Build sort object
    let sortObj = { createdAt: -1 }; // Default: newest first
    if (sort === 'oldest') sortObj = { createdAt: 1 };
    if (sort === 'highest') sortObj = { rating: -1 };
    if (sort === 'lowest') sortObj = { rating: 1 };

    // Only show approved reviews to public users
    const filter = { 
      doctor: doctorId,
      status: 'Approved' // Only show approved reviews, exclude pending and rejected
    };

    const reviews = await Review.find(filter)
      .populate('user', 'name email')
      .sort(sortObj)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Review.countDocuments(filter);

    res.json({
      success: true,
      data: reviews,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });
  } catch (error) {
    console.error('Error fetching reviews:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// GET /api/reviews/user/:userId - Get user's reviews
router.get('/user/:userId', protect, async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    // Check if user is requesting their own reviews or is admin
    if (req.user.id !== userId && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const reviews = await Review.find({ user: userId })
      .populate('product', 'name imageUrl')
      .populate('doctor', 'name title')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Review.countDocuments({ user: userId });

    res.json({
      success: true,
      data: reviews,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });
  } catch (error) {
    console.error('Error fetching user reviews:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// PUT /api/reviews/:id - Update review (admin only for status updates)
router.put('/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, response } = req.body;
    const userId = req.user.id;

    const review = await Review.findById(id);
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    // Check if user can update this review
    const canUpdate = review.user.toString() === userId || req.user.role === 'admin';
    if (!canUpdate) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Update fields
    if (status) review.status = status;
    if (response) {
      review.response = response;
      review.responseDate = new Date();
    }

    await review.save();

    res.json({
      success: true,
      message: 'Review updated successfully',
      data: review
    });
  } catch (error) {
    console.error('Error updating review:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// DELETE /api/reviews/:id - Delete review
router.delete('/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const review = await Review.findById(id);
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    // Check if user can delete this review
    const canDelete = review.user.toString() === userId || req.user.role === 'admin';
    if (!canDelete) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    await Review.findByIdAndDelete(id);

    // Update product ratings if it was a product review
    if (review.product) {
      await updateProductRatings(review.product);
    }

    res.json({
      success: true,
      message: 'Review deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting review:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// POST /api/reviews/:id/vote - Vote on review helpfulness
router.post('/:id/vote', protect, voteOnReview);

// POST /api/reviews/:id/report - Report a review
router.post('/:id/report', protect, reportReview);

export default router;
