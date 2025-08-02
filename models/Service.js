const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
  // Service Request Information
  serviceId: {
    type: String,
    unique: true,
    required: true
  },
  
  // Customer Information
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // Mechanic Information
  mechanic: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Mechanic',
    required: true
  },
  
  // Vehicle Information
  vehicle: {
    vehicleType: {
      type: String,
      enum: ['two-wheeler', 'four-wheeler'],
      required: true
    },
    brand: {
      type: String,
      required: true
    },
    model: {
      type: String,
      required: true
    },
    registrationNumber: {
      type: String,
      required: true
    },
    color: String,
    fuelType: {
      type: String,
      enum: ['petrol', 'diesel', 'electric', 'hybrid'],
      default: 'petrol'
    }
  },
  
  // Service Details
  serviceType: {
    type: String,
    required: true,
    enum: [
      'emergency_breakdown',
      'flat_tire',
      'battery_jump_start',
      'fuel_delivery',
      'towing_service',
      'general_repair',
      'maintenance',
      'diagnostic',
      'other'
    ]
  },
  
  description: {
    type: String,
    required: [true, 'Service description is required'],
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  
  // Location Information
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number],
      required: true
    },
    address: {
      street: String,
      city: String,
      state: String,
      pincode: String,
      landmark: String
    }
  },
  
  // Service Status
  status: {
    type: String,
    enum: [
      'pending',
      'accepted',
      'in_progress',
      'completed',
      'cancelled',
      'rejected'
    ],
    default: 'pending'
  },
  
  // Priority and Urgency
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'emergency'],
    default: 'medium'
  },
  
  isUrgent: {
    type: Boolean,
    default: false
  },
  
  // Timing Information
  requestedAt: {
    type: Date,
    default: Date.now
  },
  acceptedAt: Date,
  startedAt: Date,
  completedAt: Date,
  cancelledAt: Date,
  
  estimatedDuration: {
    type: Number, // in minutes
    default: 60
  },
  
  // Pricing Information
  basePrice: {
    type: Number,
    required: true,
    min: 0
  },
  
  additionalCharges: [{
    description: String,
    amount: {
      type: Number,
      min: 0
    }
  }],
  
  totalAmount: {
    type: Number,
    required: true,
    min: 0
  },
  
  // Payment Information
  paymentMethod: {
    type: String,
    enum: ['cod', 'upi', 'card', 'wallet'],
    required: true
  },
  
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending'
  },
  
  paymentId: String,
  
  // Communication
  messages: [{
    sender: {
      type: String,
      enum: ['customer', 'mechanic'],
      required: true
    },
    message: {
      type: String,
      required: true
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    isRead: {
      type: Boolean,
      default: false
    }
  }],
  
  // Photos and Documents
  photos: [{
    url: String,
    description: String,
    uploadedBy: {
      type: String,
      enum: ['customer', 'mechanic']
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Work Details
  workDone: {
    description: String,
    partsUsed: [{
      name: String,
      quantity: Number,
      cost: Number
    }],
    laborHours: Number,
    notes: String
  },
  
  // Rating and Review
  rating: {
    type: Number,
    min: 1,
    max: 5
  },
  
  review: {
    comment: String,
    submittedAt: Date
  },
  
  // Cancellation Information
  cancellationReason: String,
  cancelledBy: {
    type: String,
    enum: ['customer', 'mechanic', 'system']
  },
  
  // Tracking Information
  tracking: {
    mechanicLocation: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: [Number]
    },
    estimatedArrival: Date,
    actualArrival: Date,
    lastUpdated: {
      type: Date,
      default: Date.now
    }
  },
  
  // Emergency Information
  emergencyContact: {
    name: String,
    phone: String,
    relationship: String
  },
  
  // Additional Information
  specialInstructions: String,
  isScheduled: {
    type: Boolean,
    default: false
  },
  scheduledDate: Date,
  
  // System Information
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes
serviceSchema.index({ customer: 1, createdAt: -1 });
serviceSchema.index({ mechanic: 1, createdAt: -1 });
serviceSchema.index({ status: 1 });
serviceSchema.index({ location: '2dsphere' });
serviceSchema.index({ serviceId: 1 });
serviceSchema.index({ requestedAt: -1 });

// Generate service ID
serviceSchema.pre('save', function(next) {
  if (this.isNew && !this.serviceId) {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    this.serviceId = `SRV${timestamp}${random}`;
  }
  next();
});

// Calculate total amount
serviceSchema.methods.calculateTotalAmount = function() {
  let total = this.basePrice;
  
  if (this.additionalCharges && this.additionalCharges.length > 0) {
    total += this.additionalCharges.reduce((sum, charge) => sum + charge.amount, 0);
  }
  
  this.totalAmount = total;
  return this.save();
};

// Add message
serviceSchema.methods.addMessage = function(sender, message) {
  this.messages.push({
    sender,
    message,
    timestamp: new Date()
  });
  return this.save();
};

// Update status
serviceSchema.methods.updateStatus = function(newStatus) {
  this.status = newStatus;
  
  switch (newStatus) {
    case 'accepted':
      this.acceptedAt = new Date();
      break;
    case 'in_progress':
      this.startedAt = new Date();
      break;
    case 'completed':
      this.completedAt = new Date();
      break;
    case 'cancelled':
      this.cancelledAt = new Date();
      break;
  }
  
  return this.save();
};

// Add photo
serviceSchema.methods.addPhoto = function(url, description, uploadedBy) {
  this.photos.push({
    url,
    description,
    uploadedBy,
    uploadedAt: new Date()
  });
  return this.save();
};

// Calculate duration
serviceSchema.methods.getDuration = function() {
  if (this.completedAt && this.startedAt) {
    return Math.round((this.completedAt - this.startedAt) / (1000 * 60)); // in minutes
  }
  return null;
};

// Check if service is overdue
serviceSchema.methods.isOverdue = function() {
  if (this.status === 'in_progress' && this.startedAt) {
    const estimatedEnd = new Date(this.startedAt.getTime() + this.estimatedDuration * 60000);
    return new Date() > estimatedEnd;
  }
  return false;
};

// Get service summary
serviceSchema.methods.getSummary = function() {
  return {
    serviceId: this.serviceId,
    serviceType: this.serviceType,
    status: this.status,
    totalAmount: this.totalAmount,
    requestedAt: this.requestedAt,
    location: this.location,
    vehicle: this.vehicle
  };
};

module.exports = mongoose.model('Service', serviceSchema); 