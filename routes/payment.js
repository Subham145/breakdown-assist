const express = require('express');
const { body, validationResult } = require('express-validator');
const Service = require('../models/Service');
const { authenticateToken } = require('../middleware/auth');
const { catchAsync } = require('../middleware/errorHandler');
const { sendPaymentConfirmation } = require('../utils/notifications');

const router = express.Router();

// Initialize payment
router.post('/initialize', authenticateToken, [
  body('serviceId').notEmpty(),
  body('amount').isFloat({ min: 0 }),
  body('paymentMethod').isIn(['cod', 'upi', 'card', 'wallet'])
], catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }

  const { serviceId, amount, paymentMethod } = req.body;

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

  // Update service payment information
  service.paymentMethod = paymentMethod;
  service.totalAmount = amount;
  service.paymentStatus = 'pending';

  await service.save();

  // Generate payment ID (in real implementation, integrate with payment gateway)
  const paymentId = `PAY${Date.now()}${Math.random().toString(36).substr(2, 9)}`;

  res.json({
    success: true,
    message: 'Payment initialized successfully',
    data: {
      paymentId,
      amount,
      paymentMethod,
      serviceId
    }
  });
}));

// Process payment
router.post('/process', authenticateToken, [
  body('paymentId').notEmpty(),
  body('transactionId').optional(),
  body('status').isIn(['success', 'failed', 'pending'])
], catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }

  const { paymentId, transactionId, status } = req.body;

  // Find service by payment ID (in real implementation, maintain payment records)
  const service = await Service.findOne({ 
    serviceId: paymentId.replace('PAY', 'SRV') 
  });

  if (!service) {
    return res.status(404).json({
      success: false,
      message: 'Payment not found'
    });
  }

  // Check if user has access to this service
  if (req.userType === 'customer' && service.customer.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }

  // Update payment status
  service.paymentStatus = status;
  if (transactionId) {
    service.paymentId = transactionId;
  }

  await service.save();

  // Send confirmation if payment successful
  if (status === 'success') {
    try {
      const customer = await require('../models/User').findById(service.customer);
      if (customer) {
        await sendPaymentConfirmation(
          customer.phone,
          service.serviceId,
          service.totalAmount,
          service.paymentMethod
        );
      }
    } catch (error) {
      console.error('Payment confirmation notification failed:', error);
    }
  }

  res.json({
    success: true,
    message: `Payment ${status}`,
    data: {
      paymentId,
      status,
      transactionId,
      serviceId: service.serviceId
    }
  });
}));

// Get payment status
router.get('/status/:serviceId', authenticateToken, catchAsync(async (req, res) => {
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

  res.json({
    success: true,
    data: {
      serviceId: service.serviceId,
      paymentStatus: service.paymentStatus,
      paymentMethod: service.paymentMethod,
      amount: service.totalAmount,
      paymentId: service.paymentId
    }
  });
}));

// Refund payment
router.post('/refund', authenticateToken, [
  body('serviceId').notEmpty(),
  body('reason').notEmpty(),
  body('amount').isFloat({ min: 0 })
], catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }

  const { serviceId, reason, amount } = req.body;

  const service = await Service.findOne({ serviceId });

  if (!service) {
    return res.status(404).json({
      success: false,
      message: 'Service not found'
    });
  }

  // Only customers can request refunds
  if (req.userType !== 'customer' || service.customer.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }

  if (service.paymentStatus !== 'paid') {
    return res.status(400).json({
      success: false,
      message: 'Payment not completed'
    });
  }

  // Process refund (in real implementation, integrate with payment gateway)
  const refundId = `REF${Date.now()}${Math.random().toString(36).substr(2, 9)}`;

  // Update service payment status
  service.paymentStatus = 'refunded';
  service.additionalCharges.push({
    description: `Refund - ${reason}`,
    amount: -amount
  });

  await service.calculateTotalAmount();
  await service.save();

  res.json({
    success: true,
    message: 'Refund processed successfully',
    data: {
      refundId,
      amount,
      reason,
      serviceId
    }
  });
}));

// Get payment history
router.get('/history', authenticateToken, catchAsync(async (req, res) => {
  const { page = 1, limit = 10, status } = req.query;
  
  let query = {};
  
  if (req.userType === 'customer') {
    query.customer = req.user._id;
  } else if (req.userType === 'mechanic') {
    query.mechanic = req.user._id;
  }

  if (status) {
    query.paymentStatus = status;
  }

  const services = await Service.find(query)
    .populate('customer', 'name phone')
    .populate('mechanic', 'name garageName')
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

  const total = await Service.countDocuments(query);

  const paymentHistory = services.map(service => ({
    serviceId: service.serviceId,
    amount: service.totalAmount,
    paymentMethod: service.paymentMethod,
    paymentStatus: service.paymentStatus,
    paymentId: service.paymentId,
    createdAt: service.createdAt,
    customer: service.customer,
    mechanic: service.mechanic
  }));

  res.json({
    success: true,
    data: {
      payments: paymentHistory,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    }
  });
}));

// Get payment analytics
router.get('/analytics', authenticateToken, catchAsync(async (req, res) => {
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

  let matchCondition = { ...dateFilter };
  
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
        totalPayments: { $sum: 1 },
        totalAmount: { $sum: '$totalAmount' },
        paidAmount: {
          $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$totalAmount', 0] }
        },
        pendingAmount: {
          $sum: { $cond: [{ $eq: ['$paymentStatus', 'pending'] }, '$totalAmount', 0] }
        },
        failedAmount: {
          $sum: { $cond: [{ $eq: ['$paymentStatus', 'failed'] }, '$totalAmount', 0] }
        },
        refundedAmount: {
          $sum: { $cond: [{ $eq: ['$paymentStatus', 'refunded'] }, '$totalAmount', 0] }
        }
      }
    }
  ]);

  const paymentMethodStats = await Service.aggregate([
    { $match: matchCondition },
    {
      $group: {
        _id: '$paymentMethod',
        count: { $sum: 1 },
        totalAmount: { $sum: '$totalAmount' }
      }
    },
    { $sort: { count: -1 } }
  ]);

  const dailyPayments = await Service.aggregate([
    { $match: matchCondition },
    {
      $group: {
        _id: {
          $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
        },
        count: { $sum: 1 },
        amount: { $sum: '$totalAmount' }
      }
    },
    { $sort: { _id: 1 } },
    { $limit: 30 }
  ]);

  res.json({
    success: true,
    data: {
      overview: analytics[0] || {
        totalPayments: 0,
        totalAmount: 0,
        paidAmount: 0,
        pendingAmount: 0,
        failedAmount: 0,
        refundedAmount: 0
      },
      paymentMethodStats,
      dailyPayments
    }
  });
}));

module.exports = router; 