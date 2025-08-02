const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const Service = require('../models/Service');
const Mechanic = require('../models/Mechanic');
const { isCustomer } = require('../middleware/auth');
const { catchAsync } = require('../middleware/errorHandler');
const { sendServiceRequestNotification } = require('../utils/notifications');

const router = express.Router();

// Get customer profile
router.get('/profile', isCustomer, catchAsync(async (req, res) => {
  const user = await User.findById(req.user._id).select('-password');
  
  res.json({
    success: true,
    data: user
  });
}));

// Update customer profile
router.put('/profile', isCustomer, [
  body('name').optional().trim().isLength({ min: 2, max: 50 }),
  body('phone').optional().matches(/^[0-9]{10}$/),
  body('dateOfBirth').optional().isISO8601(),
  body('gender').optional().isIn(['male', 'female', 'other'])
], catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }

  const { name, phone, dateOfBirth, gender, address } = req.body;
  
  const updateData = {};
  if (name) updateData.name = name;
  if (phone) updateData.phone = phone;
  if (dateOfBirth) updateData.dateOfBirth = dateOfBirth;
  if (gender) updateData.gender = gender;
  if (address) updateData.address = address;

  const user = await User.findByIdAndUpdate(
    req.user._id,
    updateData,
    { new: true, runValidators: true }
  ).select('-password');

  res.json({
    success: true,
    message: 'Profile updated successfully',
    data: user
  });
}));

// Update customer location
router.put('/location', isCustomer, [
  body('latitude').isFloat({ min: -90, max: 90 }),
  body('longitude').isFloat({ min: -180, max: 180 })
], catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }

  const { latitude, longitude } = req.body;
  
  await req.user.updateLocation(latitude, longitude);

  res.json({
    success: true,
    message: 'Location updated successfully'
  });
}));

// Add vehicle
router.post('/vehicles', isCustomer, [
  body('vehicleType').isIn(['two-wheeler', 'four-wheeler']),
  body('brand').notEmpty(),
  body('model').notEmpty(),
  body('registrationNumber').notEmpty(),
  body('year').isInt({ min: 1900, max: new Date().getFullYear() }),
  body('color').optional(),
  body('fuelType').optional().isIn(['petrol', 'diesel', 'electric', 'hybrid'])
], catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }

  const vehicleData = req.body;
  await req.user.addVehicle(vehicleData);

  const user = await User.findById(req.user._id).select('-password');

  res.json({
    success: true,
    message: 'Vehicle added successfully',
    data: user.vehicles
  });
}));

// Remove vehicle
router.delete('/vehicles/:vehicleId', isCustomer, catchAsync(async (req, res) => {
  const { vehicleId } = req.params;
  
  await req.user.removeVehicle(vehicleId);

  const user = await User.findById(req.user._id).select('-password');

  res.json({
    success: true,
    message: 'Vehicle removed successfully',
    data: user.vehicles
  });
}));

// Get nearby mechanics
router.get('/nearby-mechanics', isCustomer, catchAsync(async (req, res) => {
  const { latitude, longitude, radius = 20, vehicleType } = req.query;
  
  if (!latitude || !longitude) {
    return res.status(400).json({
      success: false,
      message: 'Location coordinates are required'
    });
  }

  const query = {
    isVerified: true,
    isActive: true,
    isOnline: true,
    isAvailable: true,
    currentLocation: {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [parseFloat(longitude), parseFloat(latitude)]
        },
        $maxDistance: radius * 1000 // Convert to meters
      }
    }
  };

  if (vehicleType) {
    query.specialization = vehicleType;
  }

  const mechanics = await Mechanic.find(query)
    .select('name garageName experience specialization averageRating totalReviews currentLocation')
    .limit(20);

  res.json({
    success: true,
    data: mechanics
  });
}));

// Request service
router.post('/request-service', isCustomer, [
  body('vehicleId').notEmpty(),
  body('serviceType').isIn([
    'emergency_breakdown',
    'flat_tire',
    'battery_jump_start',
    'fuel_delivery',
    'towing_service',
    'general_repair',
    'maintenance',
    'diagnostic',
    'other'
  ]),
  body('description').notEmpty().isLength({ max: 500 }),
  body('latitude').isFloat({ min: -90, max: 90 }),
  body('longitude').isFloat({ min: -180, max: 180 }),
  body('address').optional(),
  body('priority').optional().isIn(['low', 'medium', 'high', 'emergency']),
  body('isUrgent').optional().isBoolean(),
  body('paymentMethod').isIn(['cod', 'upi', 'card', 'wallet']),
  body('basePrice').isFloat({ min: 0 })
], catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }

  const {
    vehicleId,
    serviceType,
    description,
    latitude,
    longitude,
    address,
    priority,
    isUrgent,
    paymentMethod,
    basePrice
  } = req.body;

  // Find the vehicle
  const vehicle = req.user.vehicles.id(vehicleId);
  if (!vehicle) {
    return res.status(404).json({
      success: false,
      message: 'Vehicle not found'
    });
  }

  // Find nearby mechanics
  const nearbyMechanics = await Mechanic.find({
    isVerified: true,
    isActive: true,
    isOnline: true,
    isAvailable: true,
    currentLocation: {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [parseFloat(longitude), parseFloat(latitude)]
        },
        $maxDistance: 20 * 1000 // 20km radius
      }
    }
  }).limit(10);

  if (nearbyMechanics.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'No mechanics available in your area'
    });
  }

  // Create service request
  const service = new Service({
    customer: req.user._id,
    mechanic: nearbyMechanics[0]._id, // Assign to first available mechanic
    vehicle: {
      vehicleType: vehicle.vehicleType,
      brand: vehicle.brand,
      model: vehicle.model,
      registrationNumber: vehicle.registrationNumber,
      color: vehicle.color,
      fuelType: vehicle.fuelType
    },
    serviceType,
    description,
    location: {
      type: 'Point',
      coordinates: [parseFloat(longitude), parseFloat(latitude)],
      address
    },
    priority: priority || 'medium',
    isUrgent: isUrgent || false,
    paymentMethod,
    basePrice,
    totalAmount: basePrice
  });

  await service.save();

  // Send notification to mechanic
  try {
    await sendServiceRequestNotification(
      nearbyMechanics[0].phone,
      {
        serviceId: service.serviceId,
        vehicle: service.vehicle,
        location: service.location
      }
    );
  } catch (error) {
    console.error('Notification sending failed:', error);
  }

  res.status(201).json({
    success: true,
    message: 'Service request created successfully',
    data: service
  });
}));

// Get service history
router.get('/service-history', isCustomer, catchAsync(async (req, res) => {
  const { page = 1, limit = 10, status } = req.query;
  
  const query = { customer: req.user._id };
  if (status) {
    query.status = status;
  }

  const services = await Service.find(query)
    .populate('mechanic', 'name garageName phone')
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

  const total = await Service.countDocuments(query);

  res.json({
    success: true,
    data: {
      services,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    }
  });
}));

// Get service details
router.get('/services/:serviceId', isCustomer, catchAsync(async (req, res) => {
  const { serviceId } = req.params;

  const service = await Service.findOne({
    serviceId,
    customer: req.user._id
  }).populate('mechanic', 'name garageName phone currentLocation');

  if (!service) {
    return res.status(404).json({
      success: false,
      message: 'Service not found'
    });
  }

  res.json({
    success: true,
    data: service
  });
}));

// Cancel service
router.put('/services/:serviceId/cancel', isCustomer, [
  body('reason').optional()
], catchAsync(async (req, res) => {
  const { serviceId } = req.params;
  const { reason } = req.body;

  const service = await Service.findOne({
    serviceId,
    customer: req.user._id,
    status: { $in: ['pending', 'accepted'] }
  });

  if (!service) {
    return res.status(404).json({
      success: false,
      message: 'Service not found or cannot be cancelled'
    });
  }

  service.status = 'cancelled';
  service.cancelledAt = new Date();
  service.cancelledBy = 'customer';
  service.cancellationReason = reason;

  await service.save();

  res.json({
    success: true,
    message: 'Service cancelled successfully',
    data: service
  });
}));

// Rate service
router.post('/services/:serviceId/rate', isCustomer, [
  body('rating').isInt({ min: 1, max: 5 }),
  body('comment').optional().isLength({ max: 500 })
], catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }

  const { serviceId } = req.params;
  const { rating, comment } = req.body;

  const service = await Service.findOne({
    serviceId,
    customer: req.user._id,
    status: 'completed'
  });

  if (!service) {
    return res.status(404).json({
      success: false,
      message: 'Service not found or not completed'
    });
  }

  if (service.rating) {
    return res.status(400).json({
      success: false,
      message: 'Service already rated'
    });
  }

  service.rating = rating;
  if (comment) {
    service.review = {
      comment,
      submittedAt: new Date()
    };
  }

  await service.save();

  // Update mechanic statistics
  const mechanic = await Mechanic.findById(service.mechanic);
  if (mechanic) {
    await mechanic.updateStats(service.totalAmount, rating);
  }

  // Update customer statistics
  await req.user.updateStats(service.totalAmount, rating);

  res.json({
    success: true,
    message: 'Service rated successfully',
    data: service
  });
}));

// Add emergency contact
router.post('/emergency-contacts', isCustomer, [
  body('name').notEmpty(),
  body('phone').matches(/^[0-9]{10}$/),
  body('relationship').notEmpty()
], catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }

  const { name, phone, relationship } = req.body;

  req.user.emergencyContacts.push({
    name,
    phone,
    relationship
  });

  await req.user.save();

  res.json({
    success: true,
    message: 'Emergency contact added successfully',
    data: req.user.emergencyContacts
  });
}));

// Remove emergency contact
router.delete('/emergency-contacts/:contactId', isCustomer, catchAsync(async (req, res) => {
  const { contactId } = req.params;

  req.user.emergencyContacts = req.user.emergencyContacts.filter(
    contact => contact._id.toString() !== contactId
  );

  await req.user.save();

  res.json({
    success: true,
    message: 'Emergency contact removed successfully',
    data: req.user.emergencyContacts
  });
}));

// Update preferences
router.put('/preferences', isCustomer, [
  body('preferredPaymentMethod').optional().isIn(['cod', 'upi', 'card', 'wallet']),
  body('notifications.email').optional().isBoolean(),
  body('notifications.sms').optional().isBoolean(),
  body('notifications.push').optional().isBoolean(),
  body('language').optional().isIn(['english', 'hindi', 'tamil', 'telugu', 'kannada', 'malayalam'])
], catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }

  const { preferredPaymentMethod, notifications, language } = req.body;

  if (preferredPaymentMethod) {
    req.user.preferences.preferredPaymentMethod = preferredPaymentMethod;
  }

  if (notifications) {
    if (notifications.email !== undefined) {
      req.user.preferences.notifications.email = notifications.email;
    }
    if (notifications.sms !== undefined) {
      req.user.preferences.notifications.sms = notifications.sms;
    }
    if (notifications.push !== undefined) {
      req.user.preferences.notifications.push = notifications.push;
    }
  }

  if (language) {
    req.user.preferences.language = language;
  }

  await req.user.save();

  res.json({
    success: true,
    message: 'Preferences updated successfully',
    data: req.user.preferences
  });
}));

// Get customer statistics
router.get('/statistics', isCustomer, catchAsync(async (req, res) => {
  const totalServices = await Service.countDocuments({ customer: req.user._id });
  const completedServices = await Service.countDocuments({ 
    customer: req.user._id, 
    status: 'completed' 
  });
  const totalSpent = await Service.aggregate([
    { $match: { customer: req.user._id, status: 'completed' } },
    { $group: { _id: null, total: { $sum: '$totalAmount' } } }
  ]);

  const averageRating = await Service.aggregate([
    { $match: { customer: req.user._id, rating: { $exists: true } } },
    { $group: { _id: null, average: { $avg: '$rating' } } }
  ]);

  res.json({
    success: true,
    data: {
      totalServices,
      completedServices,
      totalSpent: totalSpent[0]?.total || 0,
      averageRating: averageRating[0]?.average || 0
    }
  });
}));

module.exports = router; 