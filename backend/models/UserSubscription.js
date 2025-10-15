import mongoose from 'mongoose';

const userSubscriptionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  package: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ServicePackage',
    required: true
  },
  startDate: {
    type: Date,
    required: true,
    default: Date.now
  },
  endDate: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'expired', 'cancelled', 'suspended'],
    default: 'active'
  },
  autoRenew: {
    type: Boolean,
    default: true
  },
  pets: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Pet'
  }],
  // Usage tracking
  usage: {
    vetVisits: {
      type: Number,
      default: 0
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
  // Payment information
  paymentMethod: {
    type: String,
    enum: ['card', 'bank_transfer', 'cash'],
    default: 'card'
  },
  lastPaymentDate: {
    type: Date
  },
  nextPaymentDate: {
    type: Date
  },
  // Cancellation info
  cancellationDate: {
    type: Date
  },
  cancellationReason: {
    type: String
  },
  // Notes
  notes: {
    type: String,
    maxlength: 500
  }
}, {
  timestamps: true
});

// Index for efficient queries
userSubscriptionSchema.index({ user: 1, status: 1 });
userSubscriptionSchema.index({ package: 1, status: 1 });
userSubscriptionSchema.index({ endDate: 1, status: 1 });

// Virtual for checking if subscription is active
userSubscriptionSchema.virtual('isActive').get(function() {
  const now = new Date();
  return this.status === 'active' && this.endDate > now;
});

// Virtual for days remaining
userSubscriptionSchema.virtual('daysRemaining').get(function() {
  const now = new Date();
  const diffTime = this.endDate - now;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

// Method to check if user can use a service
userSubscriptionSchema.methods.canUseService = function(serviceType) {
  if (this.status !== 'active') return false;
  
  const now = new Date();
  if (this.endDate <= now) return false;
  
  // Get package limits
  const packageLimits = this.package.limits;
  const currentUsage = this.usage[serviceType] || 0;
  const limit = packageLimits[serviceType] || 0;
  
  // If limit is 0, it means unlimited
  return limit === 0 || currentUsage < limit;
};

// Method to increment usage
userSubscriptionSchema.methods.incrementUsage = function(serviceType) {
  if (!this.canUseService(serviceType)) {
    throw new Error(`Cannot use ${serviceType} - limit exceeded or subscription inactive`);
  }
  
  this.usage[serviceType] = (this.usage[serviceType] || 0) + 1;
  return this.save();
};

const UserSubscription = mongoose.model('UserSubscription', userSubscriptionSchema);
export default UserSubscription;
