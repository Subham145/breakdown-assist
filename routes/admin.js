const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const Mechanic = require('../models/Mechanic');
const Service = require('../models/Service');
const { isAdmin } = require('../middleware/auth');
const { catchAsync } = require('../middleware/errorHandler');
const { sendMechanicVerificationEmail } = require('../utils/notifications');

const router = express.Router();

// Get dashboard statistics
router.get('/dashboard', isAdmin, catchAsync(async (req, res) => {
  const totalCustomers = await User.countDocuments();
  const totalMechanics = await Mechanic.countDocuments();
  const verifiedMechanics = await Mechanic.countDocuments({ isVerified: true });
  const totalServices = await Service.countDocuments();
  const completedServices = await Service.countDocuments({ status: 'completed' });
  const totalRevenue = await Service.aggregate([
    { $match: { status: 'completed' } },
    { $group: { _id: null, total: { $sum: '$totalAmount' } } }
  ]);

  const recentServices = await Service.find()
    .populate('customer', 'name phone')
    .populate('mechanic', 'name garageName')
    .sort({ createdAt: -1 })
    .limit(10);

  const pendingVerifications = await Mechanic.countDocuments({ isVerified: false });

  res.json({
    success: true,
    data: {
      overview: {
        totalCustomers,
        totalMechanics,
        verifiedMechanics,
        totalServices,
        completedServices,
        totalRevenue: totalRevenue[0]?.total || 0,
        pendingVerifications
      },
      recentServices
    }
  });
}));

// Get all customers
router.get('/customers', isAdmin, catchAsync(async (req, res) => {
  const { page = 1, limit = 20, search, status } = req.query;
  
  let query = {};
  
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { phone: { $regex: search, $options: 'i' } }
    ];
  }
  
  if (status) {
    query.isActive = status === 'active';
  }

  const customers = await User.find(query)
    .select('-password')
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

  const total = await User.countDocuments(query);

  res.json({
    success: true,
    data: {
      customers,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    }
  });
}));

// Get all mechanics
router.get('/mechanics', isAdmin, catchAsync(async (req, res) => {
  const { page = 1, limit = 20, search, status, verification } = req.query;
  
  let query = {};
  
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { phone: { $regex: search, $options: 'i' } },
      { garageName: { $regex: search, $options: 'i' } }
    ];
  }
  
  if (status) {
    query.isActive = status === 'active';
  }
  
  if (verification) {
    query.isVerified = verification === 'verified';
  }

  const mechanics = await Mechanic.find(query)
    .select('-password')
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

  const total = await Mechanic.countDocuments(query);

  res.json({
    success: true,
    data: {
      mechanics,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    }
  });
}));

// Verify mechanic
router.put('/mechanics/:mechanicId/verify', isAdmin, [
  body('isVerified').isBoolean(),
  body('reason').optional()
], catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }

  const { mechanicId } = req.params;
  const { isVerified, reason } = req.body;

  const mechanic = await Mechanic.findById(mechanicId);
  
  if (!mechanic) {
    return res.status(404).json({
      success: false,
      message: 'Mechanic not found'
    });
  }

  mechanic.isVerified = isVerified;
  mechanic.documentsVerifiedAt = new Date();

  await mechanic.save();

  // Send notification email
  try {
    await sendMechanicVerificationEmail(mechanic.email, mechanic.name);
  } catch (error) {
    console.error('Verification email failed:', error);
  }

  res.json({
    success: true,
    message: `Mechanic ${isVerified ? 'verified' : 'unverified'} successfully`,
    data: mechanic
  });
}));

// Block/Unblock user
router.put('/users/:userId/block', isAdmin, [
  body('isBlocked').isBoolean(),
  body('reason').optional()
], catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }

  const { userId } = req.params;
  const { isBlocked, reason } = req.body;

  // Check if user exists
  let user = await User.findById(userId);
  let mechanic = null;

  if (!user) {
    mechanic = await Mechanic.findById(userId);
    if (!mechanic) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
  }

  if (user) {
    user.isBlocked = isBlocked;
    await user.save();
  } else {
    mechanic.isBlocked = isBlocked;
    await mechanic.save();
  }

  res.json({
    success: true,
    message: `User ${isBlocked ? 'blocked' : 'unblocked'} successfully`,
    data: user || mechanic
  });
}));

// Get all services
router.get('/services', isAdmin, catchAsync(async (req, res) => {
  const { page = 1, limit = 20, status, dateFrom, dateTo } = req.query;
  
  let query = {};
  
  if (status) {
    query.status = status;
  }
  
  if (dateFrom && dateTo) {
    query.createdAt = {
      $gte: new Date(dateFrom),
      $lte: new Date(dateTo)
    };
  }

  const services = await Service.find(query)
    .populate('customer', 'name phone')
    .populate('mechanic', 'name garageName')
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

// Get service analytics
router.get('/analytics/services', isAdmin, catchAsync(async (req, res) => {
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

  const serviceStats = await Service.aggregate([
    { $match: dateFilter },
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
        averageRating: { $avg: '$rating' }
      }
    }
  ]);

  const serviceTypeStats = await Service.aggregate([
    { $match: dateFilter },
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
    { $match: dateFilter },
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
      overview: serviceStats[0] || {
        totalServices: 0,
        completedServices: 0,
        cancelledServices: 0,
        totalRevenue: 0,
        averageRating: 0
      },
      serviceTypeStats,
      dailyStats
    }
  });
}));

// Get user analytics
router.get('/analytics/users', isAdmin, catchAsync(async (req, res) => {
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

  const customerStats = await User.aggregate([
    { $match: dateFilter },
    {
      $group: {
        _id: null,
        totalCustomers: { $sum: 1 },
        activeCustomers: {
          $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] }
        },
        blockedCustomers: {
          $sum: { $cond: [{ $eq: ['$isBlocked', true] }, 1, 0] }
        }
      }
    }
  ]);

  const mechanicStats = await Mechanic.aggregate([
    { $match: dateFilter },
    {
      $group: {
        _id: null,
        totalMechanics: { $sum: 1 },
        verifiedMechanics: {
          $sum: { $cond: [{ $eq: ['$isVerified', true] }, 1, 0] }
        },
        activeMechanics: {
          $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] }
        },
        onlineMechanics: {
          $sum: { $cond: [{ $eq: ['$isOnline', true] }, 1, 0] }
        }
      }
    }
  ]);

  res.json({
    success: true,
    data: {
      customers: customerStats[0] || {
        totalCustomers: 0,
        activeCustomers: 0,
        blockedCustomers: 0
      },
      mechanics: mechanicStats[0] || {
        totalMechanics: 0,
        verifiedMechanics: 0,
        activeMechanics: 0,
        onlineMechanics: 0
      }
    }
  });
}));

// Get system reports
router.get('/reports', isAdmin, catchAsync(async (req, res) => {
  const { reportType, startDate, endDate } = req.query;
  
  let dateFilter = {};
  if (startDate && endDate) {
    dateFilter = {
      createdAt: {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      }
    };
  }

  let reportData = {};

  switch (reportType) {
    case 'service_summary':
      reportData = await Service.aggregate([
        { $match: dateFilter },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            totalAmount: { $sum: '$totalAmount' }
          }
        }
      ]);
      break;

    case 'revenue_report':
      reportData = await Service.aggregate([
        { $match: { ...dateFilter, status: 'completed' } },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
            },
            revenue: { $sum: '$totalAmount' },
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]);
      break;

    case 'mechanic_performance':
      reportData = await Service.aggregate([
        { $match: { ...dateFilter, status: 'completed' } },
        {
          $group: {
            _id: '$mechanic',
            totalJobs: { $sum: 1 },
            totalEarnings: { $sum: '$totalAmount' },
            averageRating: { $avg: '$rating' }
          }
        },
        {
          $lookup: {
            from: 'mechanics',
            localField: '_id',
            foreignField: '_id',
            as: 'mechanic'
          }
        },
        { $unwind: '$mechanic' },
        {
          $project: {
            mechanicName: '$mechanic.name',
            garageName: '$mechanic.garageName',
            totalJobs: 1,
            totalEarnings: 1,
            averageRating: 1
          }
        },
        { $sort: { totalEarnings: -1 } }
      ]);
      break;

    default:
      return res.status(400).json({
        success: false,
        message: 'Invalid report type'
      });
  }

  res.json({
    success: true,
    data: reportData
  });
}));

module.exports = router; 