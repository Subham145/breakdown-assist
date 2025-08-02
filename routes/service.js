const express = require('express');
const { body, validationResult } = require('express-validator');
const Service = require('../models/Service');
const User = require('../models/User');
const Mechanic = require('../models/Mechanic');
const { authenticateToken } = require('../middleware/auth');
const { catchAsync } = require('../middleware/errorHandler');

const router = express.Router();

// Get service by ID
router.get('/:serviceId', authenticateToken, catchAsync(async (req, res) => {
  const { serviceId } = req.params;

  const service = await Service.findOne({ serviceId })
    .populate('customer', 'name phone')
    .populate('mechanic', 'name garageName phone currentLocation');

  if (!service) {
    return res.status(404).json({
      success: false,
      message: 'Service not found'
    });
  }

  // Check if user has access to this service
  if (req.userType === 'customer' && service.customer.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }

  if (req.userType === 'mechanic' && service.mechanic.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }

  res.json({
    success: true,
    data: service
  });
}));

// Add message to service
router.post('/:serviceId/messages', authenticateToken, [
  body('message').notEmpty().isLength({ max: 500 })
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
  const { message } = req.body;

  const service = await Service.findOne({ serviceId });

  if (!service) {
    return res.status(404).json({
      success: false,
      message: 'Service not found'
    });
  }

  // Check if user has access to this service
  if (req.userType === 'customer' && service.customer.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }

  if (req.userType === 'mechanic' && service.mechanic.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }

  const sender = req.userType;
  await service.addMessage(sender, message);

  res.json({
    success: true,
    message: 'Message added successfully',
    data: service.messages
  });
}));

// Add photo to service
router.post('/:serviceId/photos', authenticateToken, [
  body('url').notEmpty().isURL(),
  body('description').optional(),
  body('uploadedBy').isIn(['customer', 'mechanic'])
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
  const { url, description, uploadedBy } = req.body;

  const service = await Service.findOne({ serviceId });

  if (!service) {
    return res.status(404).json({
      success: false,
      message: 'Service not found'
    });
  }

  // Check if user has access to this service
  if (req.userType === 'customer' && service.customer.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }

  if (req.userType === 'mechanic' && service.mechanic.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }

  await service.addPhoto(url, description, uploadedBy);

  res.json({
    success: true,
    message: 'Photo added successfully',
    data: service.photos
  });
}));

// Update service tracking
router.put('/:serviceId/tracking', authenticateToken, [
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

  const { serviceId } = req.params;
  const { latitude, longitude } = req.body;

  const service = await Service.findOne({ serviceId });

  if (!service) {
    return res.status(404).json({
      success: false,
      message: 'Service not found'
    });
  }

  // Only mechanics can update tracking
  if (req.userType !== 'mechanic' || service.mechanic.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }

  service.tracking.mechanicLocation = {
    type: 'Point',
    coordinates: [longitude, latitude]
  };
  service.tracking.lastUpdated = new Date();

  await service.save();

  res.json({
    success: true,
    message: 'Tracking updated successfully',
    data: service.tracking
  });
}));

// Get service analytics
router.get('/analytics/overview', authenticateToken, catchAsync(async (req, res) => {
  const { startDate, endDate } = req.query;
  
  let dateFilter = {};
  if (startDate && endDate) {
    dateFilter = {
      createdAt: {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      }
    };
  }

  let matchCondition = dateFilter;
  
  if (req.userType === 'customer') {
    matchCondition.customer = req.user._id;
  } else if (req.userType === 'mechanic') {
    matchCondition.mechanic = req.user._id;
  }

  const analytics = await Service.aggregate([
    { $match: matchCondition },
    {
      $group: {
        _id: null,
        totalServices: { $sum: 1 },
        completedServices: {
          $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
        },
        cancelledServices: {
          $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] }
        },
        totalRevenue: {
          $sum: { $cond: [{ $eq: ['$status', 'completed'] }, '$totalAmount', 0] }
        },
        averageRating: { $avg: '$rating' },
        averageDuration: { $avg: '$estimatedDuration' }
      }
    }
  ]);

  const serviceTypeStats = await Service.aggregate([
    { $match: matchCondition },
    {
      $group: {
        _id: '$serviceType',
        count: { $sum: 1 },
        revenue: {
          $sum: { $cond: [{ $eq: ['$status', 'completed'] }, '$totalAmount', 0] }
        }
      }
    },
    { $sort: { count: -1 } }
  ]);

  const dailyStats = await Service.aggregate([
    { $match: matchCondition },
    {
      $group: {
        _id: {
          $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
        },
        count: { $sum: 1 },
        revenue: {
          $sum: { $cond: [{ $eq: ['$status', 'completed'] }, '$totalAmount', 0] }
        }
      }
    },
    { $sort: { _id: 1 } },
    { $limit: 30 }
  ]);

  res.json({
    success: true,
    data: {
      overview: analytics[0] || {
        totalServices: 0,
        completedServices: 0,
        cancelledServices: 0,
        totalRevenue: 0,
        averageRating: 0,
        averageDuration: 0
      },
      serviceTypeStats,
      dailyStats
    }
  });
}));

// Get nearby services (for mechanics)
router.get('/nearby', authenticateToken, catchAsync(async (req, res) => {
  if (req.userType !== 'mechanic') {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }

  const { latitude, longitude, radius = 20 } = req.query;

  if (!latitude || !longitude) {
    return res.status(400).json({
      success: false,
      message: 'Location coordinates are required'
    });
  }

  const nearbyServices = await Service.find({
    status: 'pending',
    location: {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [parseFloat(longitude), parseFloat(latitude)]
        },
        $maxDistance: radius * 1000 // Convert to meters
      }
    }
  })
  .populate('customer', 'name phone')
  .sort({ createdAt: -1 })
  .limit(20);

  res.json({
    success: true,
    data: nearbyServices
  });
}));

// Get service status timeline
router.get('/:serviceId/timeline', authenticateToken, catchAsync(async (req, res) => {
  const { serviceId } = req.params;

  const service = await Service.findOne({ serviceId });

  if (!service) {
    return res.status(404).json({
      success: false,
      message: 'Service not found'
    });
  }

  // Check if user has access to this service
  if (req.userType === 'customer' && service.customer.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }

  if (req.userType === 'mechanic' && service.mechanic.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }

  const timeline = [];

  // Service requested
  timeline.push({
    status: 'requested',
    timestamp: service.requestedAt,
    description: 'Service request created'
  });

  // Service accepted
  if (service.acceptedAt) {
    timeline.push({
      status: 'accepted',
      timestamp: service.acceptedAt,
      description: 'Service accepted by mechanic'
    });
  }

  // Service started
  if (service.startedAt) {
    timeline.push({
      status: 'started',
      timestamp: service.startedAt,
      description: 'Work started'
    });
  }

  // Service completed
  if (service.completedAt) {
    timeline.push({
      status: 'completed',
      timestamp: service.completedAt,
      description: 'Service completed'
    });
  }

  // Service cancelled
  if (service.cancelledAt) {
    timeline.push({
      status: 'cancelled',
      timestamp: service.cancelledAt,
      description: `Service cancelled by ${service.cancelledBy}`,
      reason: service.cancellationReason
    });
  }

  // Sort by timestamp
  timeline.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

  res.json({
    success: true,
    data: timeline
  });
}));

// Get service statistics
router.get('/statistics/summary', authenticateToken, catchAsync(async (req, res) => {
  const { period = 'month' } = req.query;
  
  let dateFilter = {};
  const now = new Date();
  
  switch (period) {
    case 'week':
      dateFilter = {
        createdAt: {
          $gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        }
      };
      break;
    case 'month':
      dateFilter = {
        createdAt: {
          $gte: new Date(now.getFullYear(), now.getMonth(), 1)
        }
      };
      break;
    case 'year':
      dateFilter = {
        createdAt: {
          $gte: new Date(now.getFullYear(), 0, 1)
        }
      };
      break;
  }

  let matchCondition = dateFilter;
  
  if (req.userType === 'customer') {
    matchCondition.customer = req.user._id;
  } else if (req.userType === 'mechanic') {
    matchCondition.mechanic = req.user._id;
  }

  const stats = await Service.aggregate([
    { $match: matchCondition },
    {
      $group: {
        _id: null,
        totalServices: { $sum: 1 },
        completedServices: {
          $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
        },
        pendingServices: {
          $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] }
        },
        inProgressServices: {
          $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] }
        },
        cancelledServices: {
          $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] }
        },
        totalRevenue: {
          $sum: { $cond: [{ $eq: ['$status', 'completed'] }, '$totalAmount', 0] }
        },
        averageRating: { $avg: '$rating' }
      }
    }
  ]);

  res.json({
    success: true,
    data: stats[0] || {
      totalServices: 0,
      completedServices: 0,
      pendingServices: 0,
      inProgressServices: 0,
      cancelledServices: 0,
      totalRevenue: 0,
      averageRating: 0
    }
  });
}));

module.exports = router; 