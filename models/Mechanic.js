const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const mechanicSchema = new mongoose.Schema({
  // Basic Information
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [50, 'Name cannot exceed 50 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    match: [/^[0-9]{10}$/, 'Please enter a valid 10-digit phone number']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters long']
  },
  
  // Profile Information
  profilePicture: {
    type: String,
    default: null
  },
  dateOfBirth: {
    type: Date
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other'],
    default: 'other'
  },
  
  // Professional Information
  garageName: {
    type: String,
    required: [true, 'Garage name is required'],
    trim: true
  },
  experience: {
    type: Number,
    required: [true, 'Experience in years is required'],
    min: [0, 'Experience cannot be negative']
  },
  specialization: [{
    type: String,
    enum: ['two-wheeler', 'four-wheeler', 'electric', 'diesel', 'petrol', 'general']
  }],
  certifications: [{
    name: String,
    issuingAuthority: String,
    issueDate: Date,
    expiryDate: Date,
    certificateNumber: String
  }],
  
  // Location Information
  address: {
    street: String,
    city: String,
    state: String,
    pincode: String,
    country: {
      type: String,
      default: 'India'
    }
  },
  currentLocation: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number],
      default: [0, 0]
    }
  },
  serviceArea: {
    radius: {
      type: Number,
      default: 10, // in kilometers
      min: 1,
      max: 50
    },
    coordinates: {
      type: [Number],
      default: [0, 0]
    }
  },
  
  // Business Information
  businessHours: {
    monday: { open: String, close: String, isOpen: { type: Boolean, default: true } },
    tuesday: { open: String, close: String, isOpen: { type: Boolean, default: true } },
    wednesday: { open: String, close: String, isOpen: { type: Boolean, default: true } },
    thursday: { open: String, close: String, isOpen: { type: Boolean, default: true } },
    friday: { open: String, close: String, isOpen: { type: Boolean, default: true } },
    saturday: { open: String, close: String, isOpen: { type: Boolean, default: true } },
    sunday: { open: String, close: String, isOpen: { type: Boolean, default: true } }
  },
  
  // Services and Pricing
  services: [{
    name: {
      type: String,
      required: true
    },
    description: String,
    basePrice: {
      type: Number,
      required: true,
      min: 0
    },
    isAvailable: {
      type: Boolean,
      default: true
    }
  }],
  
  // Account Status
  isVerified: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isBlocked: {
    type: Boolean,
    default: false
  },
  isOnline: {
    type: Boolean,
    default: false
  },
  isAvailable: {
    type: Boolean,
    default: true
  },
  
  // Verification Documents
  documents: {
    aadharCard: {
      number: String,
      image: String,
      isVerified: { type: Boolean, default: false }
    },
    panCard: {
      number: String,
      image: String,
      isVerified: { type: Boolean, default: false }
    },
    drivingLicense: {
      number: String,
      image: String,
      isVerified: { type: Boolean, default: false }
    },
    garageLicense: {
      number: String,
      image: String,
      isVerified: { type: Boolean, default: false }
    }
  },
  
  // Bank Information
  bankDetails: {
    accountNumber: String,
    ifscCode: String,
    accountHolderName: String,
    bankName: String
  },
  
  // Statistics
  totalJobs: {
    type: Number,
    default: 0
  },
  completedJobs: {
    type: Number,
    default: 0
  },
  cancelledJobs: {
    type: Number,
    default: 0
  },
  totalEarnings: {
    type: Number,
    default: 0
  },
  averageRating: {
    type: Number,
    default: 0
  },
  totalReviews: {
    type: Number,
    default: 0
  },
  
  // Preferences
  preferences: {
    maxDistance: {
      type: Number,
      default: 20, // in kilometers
      min: 5,
      max: 50
    },
    minOrderAmount: {
      type: Number,
      default: 100,
      min: 0
    },
    notifications: {
      email: { type: Boolean, default: true },
      sms: { type: Boolean, default: true },
      push: { type: Boolean, default: true }
    },
    language: {
      type: String,
      default: 'english'
    }
  },
  
  // Timestamps
  lastLogin: {
    type: Date,
    default: Date.now
  },
  lastActive: {
    type: Date,
    default: Date.now
  },
  emailVerifiedAt: Date,
  phoneVerifiedAt: Date,
  documentsVerifiedAt: Date
}, {
  timestamps: true
});

// Index for geospatial queries
mechanicSchema.index({ currentLocation: '2dsphere' });
mechanicSchema.index({ serviceArea: '2dsphere' });
mechanicSchema.index({ email: 1 });
mechanicSchema.index({ phone: 1 });
mechanicSchema.index({ isOnline: 1, isAvailable: 1 });

// Hash password before saving
mechanicSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
mechanicSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Get public profile (without sensitive data)
mechanicSchema.methods.getPublicProfile = function() {
  const mechanicObject = this.toObject();
  delete mechanicObject.password;
  delete mechanicObject.bankDetails;
  delete mechanicObject.documents;
  delete mechanicObject.__v;
  return mechanicObject;
};

// Update current location
mechanicSchema.methods.updateLocation = function(latitude, longitude) {
  this.currentLocation.coordinates = [longitude, latitude];
  this.serviceArea.coordinates = [longitude, latitude];
  this.lastActive = new Date();
  return this.save();
};

// Update online status
mechanicSchema.methods.updateOnlineStatus = function(isOnline) {
  this.isOnline = isOnline;
  this.lastActive = new Date();
  return this.save();
};

// Update availability
mechanicSchema.methods.updateAvailability = function(isAvailable) {
  this.isAvailable = isAvailable;
  return this.save();
};

// Add service
mechanicSchema.methods.addService = function(serviceData) {
  this.services.push(serviceData);
  return this.save();
};

// Remove service
mechanicSchema.methods.removeService = function(serviceId) {
  this.services = this.services.filter(service => 
    service._id.toString() !== serviceId.toString()
  );
  return this.save();
};

// Update statistics
mechanicSchema.methods.updateStats = function(jobAmount, rating, jobStatus = 'completed') {
  this.totalJobs += 1;
  
  if (jobStatus === 'completed') {
    this.completedJobs += 1;
    this.totalEarnings += jobAmount;
  } else if (jobStatus === 'cancelled') {
    this.cancelledJobs += 1;
  }
  
  if (rating) {
    const currentTotal = this.averageRating * this.totalReviews;
    this.totalReviews += 1;
    this.averageRating = (currentTotal + rating) / this.totalReviews;
  }
  
  return this.save();
};

// Check if mechanic is within service area
mechanicSchema.methods.isWithinServiceArea = function(customerLocation) {
  const distance = this.getDistanceFrom(customerLocation);
  return distance <= this.serviceArea.radius;
};

// Calculate distance from a point
mechanicSchema.methods.getDistanceFrom = function(point) {
  const R = 6371; // Earth's radius in kilometers
  const lat1 = this.currentLocation.coordinates[1];
  const lon1 = this.currentLocation.coordinates[0];
  const lat2 = point.coordinates[1];
  const lon2 = point.coordinates[0];
  
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
};

module.exports = mongoose.model('Mechanic', mechanicSchema); 