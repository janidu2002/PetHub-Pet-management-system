// Simple test script to verify review system
const mongoose = require('mongoose');
require('dotenv').config();

// Import models
const Product = require('./backend/models/Product.js').default;
const Review = require('./backend/models/Review.js').default;
const User = require('./backend/models/User.js').default;

async function testReviewSystem() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Find a product
    const product = await Product.findOne();
    if (!product) {
      console.log('No products found');
      return;
    }
    console.log('Found product:', product.name);

    // Find a user
    const user = await User.findOne();
    if (!user) {
      console.log('No users found');
      return;
    }
    console.log('Found user:', user.name);

    // Check current product ratings
    console.log('Current product ratings:', {
      averageRating: product.averageRating,
      totalReviews: product.totalReviews
    });

    // Create a test review
    const review = new Review({
      user: user._id,
      product: product._id,
      rating: 5,
      reviewType: 'Review',
      title: 'Test Review',
      content: 'This is a test review',
      isAnonymous: false,
      status: 'Approved'
    });

    console.log('Creating review...');
    await review.save();
    console.log('Review created:', review._id);

    // Check updated product ratings
    const updatedProduct = await Product.findById(product._id);
    console.log('Updated product ratings:', {
      averageRating: updatedProduct.averageRating,
      totalReviews: updatedProduct.totalReviews
    });

    // Clean up - delete the test review
    await Review.findByIdAndDelete(review._id);
    console.log('Test review deleted');

  } catch (error) {
    console.error('Test failed:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

testReviewSystem();
