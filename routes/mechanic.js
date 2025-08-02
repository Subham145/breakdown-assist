const express = require('express');
const { body, validationResult } = require('express-validator');
const Mechanic = require('../models/Mechanic');
const Service = require('../models/Service');
const { isMechanic, isMechanicVerified, isMechanicOnline, isMechanicAvailable } = require('../middleware/auth');
const { catchAsync } = require('../middleware/errorHandler');
const { sendServiceAcceptedNotification } = require('../utils/notifications');

const router = express.Router();

// Get mechanic profile
router.get('/profile', isMechanic, catchAsync(async (req, res) => {
  const mechanic = await Mechanic.findById(req.user._id).select('-password');
  
  res.json({
    success: true,
    data: mechanic
  });
}));

// Update mechanic profile
router.put('/profile', isMechanic, [
  body('name').optional().trim().isLength({ min: 2, max: 50 }),
  body('phone').optional().matches(/^[0-9]{10}$/),
  body('garageName').optional().notEmpty(),
  body('experience').optional().isInt({ min: 0 }),
  body('specialization').optional().isArray(),
  body('address').optional()
], catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }

  const { name, phone, garageName, experience, specialization, address } = req.body;
  
  const updateData = {};
  if (name) updateData.name = name;
  if (phone) updateData.phone = phone;
  if (garageName) updateData.garageName = garageName;
  if (experience) updateData.experience = experience;
  if (specialization) updateData.specialization = specialization;
  if (address) updateData.address = address;

  const mechanic = await Mechanic.findByIdAndUpdate(
    req.user._id,
    updateData,
    { new: true, runValidators: true }
  ).select('-password');

  res.json({
    success: true,
    message: 'Profile updated successfully',
    data: mechanic
  });
}));

// Update mechanic location
router.put('/location', isMechanic, [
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

// Update online status
router.put('/online-status', isMechanic, [
  body('isOnline').isBoolean()
], catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }

  const { isOnline } = req.body;
  
  await req.user.updateOnlineStatus(isOnline);

  res.json({
    success: true,
    message: `Status updated to ${isOnline ? 'online' : 'offline'}`
  });
}));

// Update availability
router.put('/availability', isMechanic, [
  body('isAvailable').isBoolean()
], catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }

  const { isAvailable } = req.body;
  
  await req.user.updateAvailability(isAvailable);

  res.json({
    success: true,
    message: `Availability updated to ${isAvailable ? 'available' : 'unavailable'}`
  });
}));

// Get job requests
router.get('/job-requests', isMechanic, isMechanicVerified, catchAsync(async (req, res) => {
  const { page = 1, limit = 10, status } = req.query;
  
  const query = { mechanic: req.user._id };
  if (status) {
    query.status = status;
  }

  const services = await Service.find(query)
    .populate('customer', 'name phone')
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

// Accept job
router.put('/jobs/:serviceId/accept', isMechanic, isMechanicVerified, isMechanicOnline, isMechanicAvailable, catchAsync(async (req, res) => {
  const { serviceId } = req.params;
  const { estimatedArrival } = req.body;

  const service = await Service.findOne({
    serviceId,
    mechanic: req.user._id,
    status: 'pending'
  });

  if (!service) {
    return res.status(404).json({
      success: false,
      message: 'Job request not found or already processed'
    });
  }

  service.status = 'accepted';
  service.acceptedAt = new Date();
  if (estimatedArrival) {
    service.tracking.estimatedArrival = new Date(estimatedArrival);
  }

  await service.save();

  // Send notification to customer
  try {
    const customer = await require('../models/User').findById(service.customer);
    if (customer) {
      await sendServiceAcceptedNotification(
        customer.phone,
        req.user.name,
        estimatedArrival || 'Within 30 minutes'
      );
    }
  } catch (error) {
    console.error('Notification sending failed:', error);
  }

  res.json({
    success: true,
    message: 'Job accepted successfully',
    data: service
  });
}));

// Reject job
router.put('/jobs/:serviceId/reject', isMechanic, isMechanicVerified, catchAsync(async (req, res) => {
  const { serviceId } = req.params;
  const { reason } = req.body;

  const service = await Service.findOne({
    serviceId,
    mechanic: req.user._id,
    status: 'pending'
  });

  if (!service) {
    return res.status(404).json({
      success: false,
      message: 'Job request not found or already processed'
    });
  }

  service.status = 'rejected';
  service.cancellationReason = reason;
  service.cancelledBy = 'mechanic';

  await service.save();

  res.json({
    success: true,
    message: 'Job rejected successfully',
    data: service
  });
}));

// Start job
router.put('/jobs/:serviceId/start', isMechanic, isMechanicVerified, catchAsync(async (req, res) => {
  const { serviceId } = req.params;

  const service = await Service.findOne({
    serviceId,
    mechanic: req.user._id,
    status: 'accepted'
  });

  if (!service) {
    return res.status(404).json({
      success: false,
      message: 'Job not found or not in accepted status'
    });
  }

  service.status = 'in_progress';
  service.startedAt = new Date();

  await service.save();

  res.json({
    success: true,
    message: 'Job started successfully',
    data: service
  });
}));

// Complete job
router.put('/jobs/:serviceId/complete', isMechanic, isMechanicVerified, [
  body('workDone.description').optional(),
  body('workDone.laborHours').optional().isFloat({ min: 0 }),
  body('workDone.notes').optional(),
  body('additionalCharges').optional().isArray()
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
  const { workDone, additionalCharges } = req.body;

  const service = await Service.findOne({
    serviceId,
    mechanic: req.user._id,
    status: 'in_progress'
  });

  if (!service) {
    return res.status(404).json({
      success: false,
      message: 'Job not found or not in progress'
    });
  }

  service.status = 'completed';
  service.completedAt = new Date();
  
  if (workDone) {
    service.workDone = workDone;
  }
  
  if (additionalCharges) {
    service.additionalCharges = additionalCharges;
  }

  await service.calculateTotalAmount();

  res.json({
    success: true,
    message: 'Job completed successfully',
    data: service
  });
}));

// Add service
router.post('/services', isMechanic, isMechanicVerified, [
  body('name').notEmpty(),
  body('description').optional(),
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

  const serviceData = req.body;
  await req.user.addService(serviceData);

  const mechanic = await Mechanic.findById(req.user._id).select('-password');

  res.json({
    success: true,
    message: 'Service added successfully',
    data: mechanic.services
  });
}));

// Remove service
router.delete('/services/:serviceId', isMechanic, isMechanicVerified, catchAsync(async (req, res) => {
  const { serviceId } = req.params;
  
  await req.user.removeService(serviceId);

  const mechanic = await Mechanic.findById(req.user._id).select('-password');

  res.json({
    success: true,
    message: 'Service removed successfully',
    data: mechanic.services
  });
}));

// Get job history
router.get('/job-history', isMechanic, catchAsync(async (req, res) => {
  const { page = 1, limit = 10, status } = req.query;
  
  const query = { mechanic: req.user._id };
  if (status) {
    query.status = status;
  }

  const services = await Service.find(query)
    .populate('customer', 'name phone')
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

// Get mechanic statistics
router.get('/statistics', isMechanic, catchAsync(async (req, res) => {
  const totalJobs = await Service.countDocuments({ mechanic: req.user._id });
  const completedJobs = await Service.countDocuments({ 
    mechanic: req.user._id, 
    status: 'completed' 
  });
  const cancelledJobs = await Service.countDocuments({ 
    mechanic: req.user._id, 
    status: 'cancelled' 
  });
  
  const totalEarnings = await Service.aggregate([
    { $match: { mechanic: req.user._id, status: 'completed' } },
    { $group: { _id: null, total: { $sum: '$totalAmount' } } }
  ]);

  const averageRating = await Service.aggregate([
    { $match: { mechanic: req.user._id, rating: { $exists: true } } },
    { $group: { _id: null, average: { $avg: '$rating' } } }
  ]);

  res.json({
    success: true,
    data: {
      totalJobs,
      completedJobs,
      cancelledJobs,
      totalEarnings: totalEarnings[0]?.total || 0,
      averageRating: averageRating[0]?.average || 0
    }
  });
}));

// Update business hours
router.put('/business-hours', isMechanic, isMechanicVerified, catchAsync(async (req, res) => {
  const { businessHours } = req.body;

  if (!businessHours || typeof businessHours !== 'object') {
    return res.status(400).json({
      success: false,
      message: 'Business hours data is required'
    });
  }

  req.user.businessHours = businessHours;
  await req.user.save();

  res.json({
    success: true,
    message: 'Business hours updated successfully',
    data: req.user.businessHours
  });
}));

// Update service area
router.put('/service-area', isMechanic, isMechanicVerified, [
  body('radius').isFloat({ min: 1, max: 50 })
], catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }

  const { radius } = req.body;
  
  req.user.serviceArea.radius = radius;
  await req.user.save();

  res.json({
    success: true,
    message: 'Service area updated successfully',
    data: req.user.serviceArea
  });
}));

// Update preferences
router.put('/preferences', isMechanic, [
  body('maxDistance').optional().isFloat({ min: 5, max: 50 }),
  body('minOrderAmount').optional().isFloat({ min: 0 }),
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

  const { maxDistance, minOrderAmount, notifications, language } = req.body;

  if (maxDistance) {
    req.user.preferences.maxDistance = maxDistance;
  }

  if (minOrderAmount) {
    req.user.preferences.minOrderAmount = minOrderAmount;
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

module.exports = router; 