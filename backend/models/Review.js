import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // REVIEW TARGET (one of these will be populated)
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product'
  },
  doctor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Doctor'
  },
  
  // REVIEW CONTENT
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  reviewType: {
    type: String,
    enum: ['Review', 'Complaint', 'Suggestion'],
    default: 'Review'
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  content: {
    type: String,
    required: true,
    trim: true,
    maxlength: 1000
  },
  
  // STATUS & RESPONSES
  status: {
    type: String,
    enum: ['Pending', 'Approved', 'Rejected', 'Responded', 'Resolved', 'Closed'],
    default: 'Approved' // Auto-approve new reviews
  },
  isAnonymous: {
    type: Boolean,
    default: false
  },
  response: {
    type: String,
    trim: true,
    maxlength: 500
  },
  responseDate: {
    type: Date
  },
  rejectionReason: {
    type: String,
    trim: true,
    maxlength: 500
  },
  
  // METADATA
  verifiedPurchase: {
    type: Boolean,
    default: false
  },
  helpfulVotes: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Validation: Either product or doctor must be specified
reviewSchema.pre('validate', function(next) {
  if (!this.product && !this.doctor) {
    next(new Error('Review must be associated with either a product or a doctor'));
  } else if (this.product && this.doctor) {
    next(new Error('Review cannot be associated with both a product and a doctor'));
  } else {
    next();
  }
});

// Index for efficient queries
reviewSchema.index({ product: 1, createdAt: -1 });
reviewSchema.index({ doctor: 1, createdAt: -1 });
reviewSchema.index({ user: 1, createdAt: -1 });

// Static method to calculate average rating and update product/doctor
reviewSchema.statics.calcAverageRatings = async function(targetId, targetType) {
  const stats = await this.aggregate([
    {
      $match: { [targetType]: targetId, status: 'Approved' }
    },
    {
      $group: {
        _id: '$' + targetType,
        nRating: { $sum: 1 },
        avgRating: { $avg: '$rating' },
        rating5: { $sum: { $cond: [{ $eq: ['$rating', 5] }, 1, 0] } },
        rating4: { $sum: { $cond: [{ $eq: ['$rating', 4] }, 1, 0] } },
        rating3: { $sum: { $cond: [{ $eq: ['$rating', 3] }, 1, 0] } },
        rating2: { $sum: { $cond: [{ $eq: ['$rating', 2] }, 1, 0] } },
        rating1: { $sum: { $cond: [{ $eq: ['$rating', 1] }, 1, 0] } },
      }
    }
  ]);

  if (stats.length > 0) {
    const updateData = {
      averageRating: stats[0].avgRating,
      totalReviews: stats[0].nRating,
      ratingDistribution: {
        5: stats[0].rating5,
        4: stats[0].rating4,
        3: stats[0].rating3,
        2: stats[0].rating2,
        1: stats[0].rating1,
      }
    };
    
  try {
    if (targetType === 'product') {
      await mongoose.model('Product').findByIdAndUpdate(targetId, updateData);
    } else if (targetType === 'doctor') {
      await mongoose.model('Doctor').findByIdAndUpdate(targetId, updateData);
    }
  } catch (error) {
    console.error(`Error updating ${targetType} ratings:`, error);
  }
  } else {
    const resetData = {
      averageRating: 0,
      totalReviews: 0,
      ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
    };
    
    try {
      if (targetType === 'product') {
        await mongoose.model('Product').findByIdAndUpdate(targetId, resetData);
      } else if (targetType === 'doctor') {
        await mongoose.model('Doctor').findByIdAndUpdate(targetId, resetData);
      }
    } catch (error) {
      console.error(`Error resetting ${targetType} ratings:`, error);
    }
  }
};

// Post-save middleware to update average ratings
reviewSchema.post('save', async function() {
  if (this.product) {
    await this.constructor.calcAverageRatings(this.product, 'product');
  } else if (this.doctor) {
    await this.constructor.calcAverageRatings(this.doctor, 'doctor');
  }
});

// Post-remove middleware to update average ratings
reviewSchema.post('remove', async function() {
  if (this.product) {
    await this.constructor.calcAverageRatings(this.product, 'product');
  } else if (this.doctor) {
    await this.constructor.calcAverageRatings(this.doctor, 'doctor');
  }
});

const Review = mongoose.model('Review', reviewSchema);
export default Review;
