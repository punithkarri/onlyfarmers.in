const jwt = require('jsonwebtoken');
const db = require('../config/database');

// Protect routes - verify JWT token
const protect = async (req, res, next) => {
  try {
    let token;

    // Check for token in headers
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    // Make sure token exists
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to access this route'
      });
    }

    try {
      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      // Get user from database
      const user = await db('users')
        .select('id', 'email', 'role', 'isActive', 'profileApproved')
        .where('id', decoded.id)
        .first();

      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'No user found with this token'
        });
      }

      if (!user.isActive) {
        return res.status(401).json({
          success: false,
          message: 'User account is deactivated'
        });
      }

      req.user = user;
      next();
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to access this route'
      });
    }
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error in authentication'
    });
  }
};

// Grant access to specific roles
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `User role ${req.user.role} is not authorized to access this route`
      });
    }
    next();
  };
};

// Check if user profile is approved (for buyers)
const requireApprovedProfile = (req, res, next) => {
  if (req.user.role === 'buyer' && !req.user.profileApproved) {
    return res.status(403).json({
      success: false,
      message: 'Your profile must be approved by admin before accessing this feature'
    });
  }
  next();
};

// Check if user has sufficient escrow balance (for buyers)
const requireEscrowBalance = async (req, res, next) => {
  try {
    if (req.user.role === 'buyer') {
      const user = await db('users')
        .select('escrowBalance')
        .where('id', req.user.id)
        .first();

      if (!user || user.escrowBalance <= 0) {
        return res.status(403).json({
          success: false,
          message: 'Insufficient escrow balance. Please deposit money to participate in auctions.'
        });
      }
    }
    next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error checking escrow balance'
    });
  }
};

module.exports = {
  protect,
  authorize,
  requireApprovedProfile,
  requireEscrowBalance
};
