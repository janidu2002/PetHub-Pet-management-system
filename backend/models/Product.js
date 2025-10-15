import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  category: { type: String, enum: ['Food', 'Toy', 'Accessory', 'Medicine'], required: true },
  price: { type: Number, required: true, min: 0 },
  description: { type: String },
  imageUrl: { type: String },
  inStock: { type: Boolean, default: true },
  stockQty: { type: Number, default: 0 },
  
  // PRODUCT DETAILS
  brand: { type: String },
  weight: { type: String },
  dimensions: { type: String },
  volume: { type: String },
  features: [{ type: String }],
  
  // REVIEW AGGREGATES
  averageRating: { type: Number, default: 0 },
  totalReviews: { type: Number, default: 0 },
  ratingDistribution: {
    5: { type: Number, default: 0 },
    4: { type: Number, default: 0 },
    3: { type: Number, default: 0 },
    2: { type: Number, default: 0 },
    1: { type: Number, default: 0 }
  }
}, { timestamps: true });

export default mongoose.model('Product', productSchema);


