const jwt = require('jsonwebtoken');
const User = require('../models/User');

const auth = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.header('Authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        message: 'Authentication required',
        details: 'No token provided or invalid format. Use: Bearer <token>'
      });
    }

    const token = authHeader.replace('Bearer ', '');

    // Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key-change-this');
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
          message: 'Token expired',
          details: 'Please log in again'
        });
      }
      return res.status(401).json({
        message: 'Invalid token',
        details: 'Token verification failed'
      });
    }

    // Find user
    const user = await User.findById(decoded.userId);
    
    if (!user) {
      return res.status(401).json({
        message: 'User not found',
        details: 'The user associated with this token no longer exists'
      });
    }

    // Attach user to request
    req.user = {
      userId: user._id,
      username: user.username,
      email: user.email
    };

    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({
      message: 'Authentication error',
      details: 'An error occurred during authentication'
    });
  }
};

module.exports = auth;