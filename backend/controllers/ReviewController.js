import Review from '../models/Review.js';
import Product from '../models/Product.js';
import Doctor from '../models/Doctor.js';
import ReviewVote from '../models/ReviewVote.js';
import ReviewReport from '../models/ReviewReport.js';

// Create product review
export const createProductReview = async (req, res) => {
  try {
    const { rating, reviewType, title, content, isAnonymous } = req.body;
    const { productId } = req.params;
    const userId = req.user.id;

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

    const review = new Review({
      user: userId,
      product: productId,
      rating,
      reviewType,
      title,
      content,
      isAnonymous
      // status defaults to 'Approved' in the model
    });

    await review.save();
    await review.populate('user', 'name email');

    res.status(201).json({
      success: true,
      message: 'Review submitted successfully',
      data: review
    });
  } catch (error) {
    console.error('Error creating product review:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get product reviews
export const getProductReviews = async (req, res) => {
  try {
    const { productId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    // Only show approved reviews to public users
    const filter = { 
      product: productId,
      status: 'Approved' // Only show approved reviews, exclude pending and rejected
    };

    const reviews = await Review.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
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
    console.error('Error fetching product reviews:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get product review stats
export const getProductReviewStats = async (req, res) => {
  try {
    const { productId } = req.params;

    const stats = await Review.aggregate([
      { $match: { product: productId, status: 'Approved' } },
      {
        $group: {
          _id: null,
          totalReviews: { $sum: 1 },
          averageRating: { $avg: '$rating' },
          ratingDistribution: {
            $push: '$rating'
          }
        }
      }
    ]);

    if (stats.length > 0) {
      const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
      stats[0].ratingDistribution.forEach(rating => {
        distribution[rating]++;
      });

      res.json({
        success: true,
        data: {
          totalReviews: stats[0].totalReviews,
          averageRating: stats[0].averageRating,
          ratingDistribution: distribution
        }
      });
    } else {
      res.json({
        success: true,
        data: {
          totalReviews: 0,
          averageRating: 0,
          ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
        }
      });
    }
  } catch (error) {
    console.error('Error fetching review stats:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Create doctor review
export const createDoctorReview = async (req, res) => {
  try {
    const { rating, reviewType, title, content, isAnonymous } = req.body;
    const { doctorId } = req.params;
    const userId = req.user.id;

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

    const review = new Review({
      user: userId,
      doctor: doctorId,
      rating,
      reviewType,
      title,
      content,
      isAnonymous
      // status defaults to 'Approved' in the model
    });

    await review.save();
    await review.populate('user', 'name email');

    res.status(201).json({
      success: true,
      message: 'Review submitted successfully',
      data: review
    });
  } catch (error) {
    console.error('Error creating doctor review:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get doctor reviews
export const getDoctorReviews = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    // Only show approved reviews to public users
    const filter = { 
      doctor: doctorId,
      status: 'Approved' // Only show approved reviews, exclude pending and rejected
    };

    const reviews = await Review.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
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
    console.error('Error fetching doctor reviews:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get doctor review stats
export const getDoctorReviewStats = async (req, res) => {
  try {
    const { doctorId } = req.params;

    const stats = await Review.aggregate([
      { $match: { doctor: doctorId, status: 'Approved' } },
      {
        $group: {
          _id: null,
          totalReviews: { $sum: 1 },
          averageRating: { $avg: '$rating' },
          ratingDistribution: {
            $push: '$rating'
          }
        }
      }
    ]);

    if (stats.length > 0) {
      const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
      stats[0].ratingDistribution.forEach(rating => {
        distribution[rating]++;
      });

      res.json({
        success: true,
        data: {
          totalReviews: stats[0].totalReviews,
          averageRating: stats[0].averageRating,
          ratingDistribution: distribution
        }
      });
    } else {
      res.json({
        success: true,
        data: {
          totalReviews: 0,
          averageRating: 0,
          ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
        }
      });
    }
  } catch (error) {
    console.error('Error fetching review stats:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Update review
export const updateReview = async (req, res) => {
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
    if (review.user.toString() !== userId && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this review'
      });
    }

    const updateData = {};
    if (status) updateData.status = status;
    if (response) {
      updateData.response = response;
      updateData.responseDate = new Date();
    }

    const updatedReview = await Review.findByIdAndUpdate(id, updateData, { new: true })
      .populate('user', 'name email');

    res.json({
      success: true,
      message: 'Review updated successfully',
      data: updatedReview
    });
  } catch (error) {
    console.error('Error updating review:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Delete review
export const deleteReview = async (req, res) => {
  try {
    const { id } = req.params;

    const review = await Review.findById(id);
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    await Review.findByIdAndDelete(id);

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
};

// Vote on review helpfulness
export const voteOnReview = async (req, res) => {
  try {
    const { id } = req.params;
    const { isHelpful } = req.body;
    const userId = req.user.id;

    const review = await Review.findById(id);
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    // Check if user already voted
    const existingVote = await ReviewVote.findOne({
      review: id,
      user: userId
    });

    if (existingVote) {
      // Update existing vote
      existingVote.isHelpful = isHelpful;
      await existingVote.save();
    } else {
      // Create new vote
      await ReviewVote.create({
        review: id,
        user: userId,
        isHelpful: isHelpful
      });
    }

    // Update helpful votes count
    const helpfulCount = await ReviewVote.countDocuments({
      review: id,
      isHelpful: true
    });

    review.helpfulVotes = helpfulCount;
    await review.save();

    res.json({
      success: true,
      message: 'Vote recorded successfully',
      data: { helpfulVotes: helpfulCount }
    });
  } catch (error) {
    console.error('Error voting on review:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Report a review
export const reportReview = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason, description } = req.body;
    const userId = req.user.id;

    const review = await Review.findById(id);
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    // Check if user already reported this review
    const existingReport = await ReviewReport.findOne({
      review: id,
      user: userId
    });

    if (existingReport) {
      return res.status(400).json({
        success: false,
        message: 'You have already reported this review'
      });
    }

    // Create new report
    await ReviewReport.create({
      review: id,
      user: userId,
      reason: reason,
      description: description,
      status: 'pending'
    });

    res.json({
      success: true,
      message: 'Review reported successfully'
    });
  } catch (error) {
    console.error('Error reporting review:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get user reviews
export const getUserReviews = async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    // Check if user is requesting their own reviews or is admin
    if (req.user.id !== userId && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view these reviews'
      });
    }

    // Build filter - admins can see all reviews, users only see approved ones
    const filter = { user: userId };
    if (req.user.role !== 'admin') {
      filter.status = 'Approved'; // Only show approved reviews for non-admins
    }

    const reviews = await Review.find(filter)
      .populate('product', 'name')
      .populate('doctor', 'name')
      .sort({ createdAt: -1 })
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
    console.error('Error fetching user reviews:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};
