const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Mechanic = require('../models/Mechanic');

// Verify JWT token
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access token is required'
      });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    
    // Find user based on user type
    let user = null;
    if (decoded.userType === 'customer') {
      user = await User.findById(decoded.userId);
    } else if (decoded.userType === 'mechanic') {
      user = await Mechanic.findById(decoded.userId);
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token'
      });
    }

    // Check if user is blocked
    if (user.isBlocked) {
      return res.status(403).json({
        success: false,
        message: 'Account is blocked. Please contact support.'
      });
    }

    // Add user info to request
    req.user = user;
    req.userType = decoded.userType;
    next();

  } catch (error) {
    console.error('Token verification error:', error);
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token has expired'
      });
    }
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token'
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Check if user is customer
const isCustomer = (req, res, next) => {
  if (req.userType !== 'customer') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Customer role required.'
    });
  }
  next();
};

// Check if user is mechanic
const isMechanic = (req, res, next) => {
  if (req.userType !== 'mechanic') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Mechanic role required.'
    });
  }
  next();
};

// Check if user is admin
const isAdmin = (req, res, next) => {
  if (req.userType !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin role required.'
    });
  }
  next();
};

// Check if mechanic is verified
const isMechanicVerified = (req, res, next) => {
  if (req.userType === 'mechanic' && !req.user.isVerified) {
    return res.status(403).json({
      success: false,
      message: 'Account not verified. Please complete verification process.'
    });
  }
  next();
};

// Check if user is online (for mechanics)
const isMechanicOnline = (req, res, next) => {
  if (req.userType === 'mechanic' && !req.user.isOnline) {
    return res.status(403).json({
      success: false,
      message: 'You must be online to perform this action.'
    });
  }
  next();
};

// Check if user is available (for mechanics)
const isMechanicAvailable = (req, res, next) => {
  if (req.userType === 'mechanic' && !req.user.isAvailable) {
    return res.status(403).json({
      success: false,
      message: 'You are currently unavailable.'
    });
  }
  next();
};

// Optional authentication (doesn't fail if no token)
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return next(); // Continue without user info
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    
    let user = null;
    if (decoded.userType === 'customer') {
      user = await User.findById(decoded.userId);
    } else if (decoded.userType === 'mechanic') {
      user = await Mechanic.findById(decoded.userId);
    }

    if (user && !user.isBlocked) {
      req.user = user;
      req.userType = decoded.userType;
    }

    next();

  } catch (error) {
    // Continue without user info if token is invalid
    next();
  }
};

// Rate limiting for specific endpoints
const createRateLimiter = (windowMs, maxRequests) => {
  const rateLimit = require('express-rate-limit');
  return rateLimit({
    windowMs,
    max: maxRequests,
    message: {
      success: false,
      message: 'Too many requests from this IP, please try again later.'
    },
    standardHeaders: true,
    legacyHeaders: false,
  });
};

// Specific rate limiters
const authRateLimit = createRateLimiter(15 * 60 * 1000, 5); // 5 attempts per 15 minutes
const otpRateLimit = createRateLimiter(60 * 1000, 3); // 3 OTP requests per minute
const serviceRequestLimit = createRateLimiter(60 * 1000, 2); // 2 service requests per minute

module.exports = {
  authenticateToken,
  isCustomer,
  isMechanic,
  isAdmin,
  isMechanicVerified,
  isMechanicOnline,
  isMechanicAvailable,
  optionalAuth,
  authRateLimit,
  otpRateLimit,
  serviceRequestLimit
}; 