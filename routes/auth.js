const express = require('express');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const Mechanic = require('../models/Mechanic');
const { sendSMS, sendEmail } = require('../utils/notifications');

const router = express.Router();

// Generate JWT Token
const generateToken = (userId, userType) => {
  return jwt.sign(
    { userId, userType },
    process.env.JWT_SECRET || 'your-secret-key',
    { expiresIn: '7d' }
  );
};

// Customer Registration
router.post('/customer/register', [
  body('name').trim().isLength({ min: 2, max: 50 }).withMessage('Name must be between 2 and 50 characters'),
  body('email').isEmail().normalizeEmail().withMessage('Please enter a valid email'),
  body('phone').matches(/^[0-9]{10}$/).withMessage('Please enter a valid 10-digit phone number'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
  body('vehicleType').isIn(['two-wheeler', 'four-wheeler']).withMessage('Invalid vehicle type'),
  body('brand').notEmpty().withMessage('Vehicle brand is required'),
  body('model').notEmpty().withMessage('Vehicle model is required'),
  body('registrationNumber').notEmpty().withMessage('Registration number is required')
], async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const {
      name,
      email,
      phone,
      password,
      vehicleType,
      brand,
      model,
      registrationNumber,
      year,
      color,
      fuelType,
      latitude,
      longitude
    } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ email }, { phone }]
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email or phone number already exists'
      });
    }

    // Create new user
    const user = new User({
      name,
      email,
      phone,
      password,
      vehicles: [{
        vehicleType,
        brand,
        model,
        year: year || new Date().getFullYear(),
        registrationNumber,
        color,
        fuelType: fuelType || 'petrol'
      }],
      currentLocation: {
        type: 'Point',
        coordinates: [longitude || 0, latitude || 0]
      }
    });

    await user.save();

    // Generate token
    const token = generateToken(user._id, 'customer');

    // Send welcome SMS
    try {
      await sendSMS(phone, `Welcome to Breakdown Assist! Your account has been created successfully.`);
    } catch (error) {
      console.error('SMS sending failed:', error);
    }

    res.status(201).json({
      success: true,
      message: 'Customer registered successfully',
      data: {
        user: user.getPublicProfile(),
        token
      }
    });

  } catch (error) {
    console.error('Customer registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});

// Mechanic Registration
router.post('/mechanic/register', [
  body('name').trim().isLength({ min: 2, max: 50 }).withMessage('Name must be between 2 and 50 characters'),
  body('email').isEmail().normalizeEmail().withMessage('Please enter a valid email'),
  body('phone').matches(/^[0-9]{10}$/).withMessage('Please enter a valid 10-digit phone number'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
  body('garageName').notEmpty().withMessage('Garage name is required'),
  body('experience').isInt({ min: 0 }).withMessage('Experience must be a positive number'),
  body('specialization').isArray().withMessage('Specialization must be an array')
], async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const {
      name,
      email,
      phone,
      password,
      garageName,
      experience,
      specialization,
      latitude,
      longitude,
      address
    } = req.body;

    // Check if mechanic already exists
    const existingMechanic = await Mechanic.findOne({
      $or: [{ email }, { phone }]
    });

    if (existingMechanic) {
      return res.status(400).json({
        success: false,
        message: 'Mechanic with this email or phone number already exists'
      });
    }

    // Create new mechanic
    const mechanic = new Mechanic({
      name,
      email,
      phone,
      password,
      garageName,
      experience,
      specialization: specialization || ['general'],
      currentLocation: {
        type: 'Point',
        coordinates: [longitude || 0, latitude || 0]
      },
      serviceArea: {
        radius: 10,
        coordinates: [longitude || 0, latitude || 0]
      },
      address
    });

    await mechanic.save();

    // Generate token
    const token = generateToken(mechanic._id, 'mechanic');

    // Send welcome SMS
    try {
      await sendSMS(phone, `Welcome to Breakdown Assist! Your mechanic account has been created successfully. Please complete your verification.`);
    } catch (error) {
      console.error('SMS sending failed:', error);
    }

    res.status(201).json({
      success: true,
      message: 'Mechanic registered successfully. Please complete verification.',
      data: {
        mechanic: mechanic.getPublicProfile(),
        token
      }
    });

  } catch (error) {
    console.error('Mechanic registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});

// Customer Login
router.post('/customer/login', [
  body('email').isEmail().normalizeEmail().withMessage('Please enter a valid email'),
  body('password').notEmpty().withMessage('Password is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { email, password } = req.body;

    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check if user is blocked
    if (user.isBlocked) {
      return res.status(403).json({
        success: false,
        message: 'Account is blocked. Please contact support.'
      });
    }

    // Verify password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Generate token
    const token = generateToken(user._id, 'customer');

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: user.getPublicProfile(),
        token
      }
    });

  } catch (error) {
    console.error('Customer login error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});

// Mechanic Login
router.post('/mechanic/login', [
  body('email').isEmail().normalizeEmail().withMessage('Please enter a valid email'),
  body('password').notEmpty().withMessage('Password is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { email, password } = req.body;

    // Find mechanic
    const mechanic = await Mechanic.findOne({ email });
    if (!mechanic) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check if mechanic is blocked
    if (mechanic.isBlocked) {
      return res.status(403).json({
        success: false,
        message: 'Account is blocked. Please contact support.'
      });
    }

    // Verify password
    const isPasswordValid = await mechanic.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Update last login
    mechanic.lastLogin = new Date();
    await mechanic.save();

    // Generate token
    const token = generateToken(mechanic._id, 'mechanic');

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        mechanic: mechanic.getPublicProfile(),
        token
      }
    });

  } catch (error) {
    console.error('Mechanic login error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});

// Send OTP for phone verification
router.post('/send-otp', [
  body('phone').matches(/^[0-9]{10}$/).withMessage('Please enter a valid 10-digit phone number')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { phone } = req.body;

    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Store OTP in session or cache (implement your own storage)
    // For now, we'll just send it
    try {
      await sendSMS(phone, `Your Breakdown Assist verification code is: ${otp}. Valid for 10 minutes.`);
      
      res.json({
        success: true,
        message: 'OTP sent successfully'
      });
    } catch (error) {
      console.error('SMS sending failed:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to send OTP'
      });
    }

  } catch (error) {
    console.error('Send OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});

// Verify OTP
router.post('/verify-otp', [
  body('phone').matches(/^[0-9]{10}$/).withMessage('Please enter a valid 10-digit phone number'),
  body('otp').isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { phone, otp } = req.body;

    // Verify OTP (implement your own verification logic)
    // For now, we'll just return success
    res.json({
      success: true,
      message: 'Phone number verified successfully'
    });

  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});

// Forgot Password
router.post('/forgot-password', [
  body('email').isEmail().normalizeEmail().withMessage('Please enter a valid email')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { email } = req.body;

    // Check if user exists
    const user = await User.findOne({ email });
    const mechanic = await Mechanic.findOne({ email });

    if (!user && !mechanic) {
      return res.status(404).json({
        success: false,
        message: 'No account found with this email address'
      });
    }

    // Generate reset token
    const resetToken = jwt.sign(
      { email },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '1h' }
    );

    // Send reset email
    try {
      const resetLink = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;
      await sendEmail(email, 'Password Reset Request', `
        <h2>Password Reset Request</h2>
        <p>You have requested to reset your password.</p>
        <p>Click the link below to reset your password:</p>
        <a href="${resetLink}">Reset Password</a>
        <p>This link will expire in 1 hour.</p>
        <p>If you didn't request this, please ignore this email.</p>
      `);

      res.json({
        success: true,
        message: 'Password reset link sent to your email'
      });
    } catch (error) {
      console.error('Email sending failed:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to send reset email'
      });
    }

  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});

// Reset Password
router.post('/reset-password', [
  body('token').notEmpty().withMessage('Reset token is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { token, password } = req.body;

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    const { email } = decoded;

    // Find user
    let user = await User.findOne({ email });
    let mechanic = null;

    if (!user) {
      mechanic = await Mechanic.findOne({ email });
      if (!mechanic) {
        return res.status(404).json({
          success: false,
          message: 'Invalid reset token'
        });
      }
    }

    // Update password
    if (user) {
      user.password = password;
      await user.save();
    } else {
      mechanic.password = password;
      await mechanic.save();
    }

    res.json({
      success: true,
      message: 'Password reset successfully'
    });

  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({
      success: false,
      message: 'Invalid or expired reset token'
    });
  }
});

module.exports = router; 