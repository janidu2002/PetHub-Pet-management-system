import mongoose from 'mongoose';

const servicePackageSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 500
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  billingCycle: {
    type: String,
    enum: ['monthly', 'yearly'],
    required: true
  },
  services: [{
    type: String,
    required: true
  }],
  features: [{
    type: String,
    required: true
  }],
  isActive: {
    type: Boolean,
    default: true
  },
  maxPets: {
    type: Number,
    default: 1,
    min: 1
  },
  discountPercentage: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  // Subscription limits
  limits: {
    vetVisits: {
      type: Number,
      default: 0 // 0 means unlimited
    },
    groomingSessions: {
      type: Number,
      default: 0
    },
    emergencyVisits: {
      type: Number,
      default: 0
    },
    phoneConsultations: {
      type: Number,
      default: 0
    }
  },
  // Benefits
  benefits: {
    priorityBooking: {
      type: Boolean,
      default: false
    },
    homeVisits: {
      type: Boolean,
      default: false
    },
    emergencyHotline: {
      type: Boolean,
      default: false
    },
    petInsurance: {
      type: Boolean,
      default: false
    },
    discountsOnProducts: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    }
  },
  // Display settings
  displayOrder: {
    type: Number,
    default: 0
  },
  isPopular: {
    type: Boolean,
    default: false
  },
  color: {
    type: String,
    default: '#3B82F6' // Default blue color
  }
}, {
  timestamps: true
});

// Index for efficient queries
servicePackageSchema.index({ isActive: 1, displayOrder: 1 });
servicePackageSchema.index({ billingCycle: 1, price: 1 });

const ServicePackage = mongoose.model('ServicePackage', servicePackageSchema);
export default ServicePackage;
