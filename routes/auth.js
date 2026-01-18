const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { AppError } = require('../middleware/errorHandler');

const router = express.Router();

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET || 'your-secret-key-change-this',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const { username, email, password } = req.body;

    // Validation
    if (!username || !email || !password) {
      throw new AppError(
        'Validation error',
        400,
        'Username, email, and password are required'
      );
    }

    if (username.length < 3) {
      throw new AppError(
        'Validation error',
        400,
        'Username must be at least 3 characters'
      );
    }

    if (password.length < 6) {
      throw new AppError(
        'Validation error',
        400,
        'Password must be at least 6 characters'
      );
    }

    // Check if user exists
    const existingUser = await User.findOne({
      $or: [{ username }, { email }]
    });

    if (existingUser) {
      const field = existingUser.username === username ? 'Username' : 'Email';
      throw new AppError(
        'User already exists',
        400,
        `${field} is already taken`
      );
    }

    // Create user
    const user = await User.create({ username, email, password });

    // Generate token
    const token = generateToken(user._id);

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email
      }
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body;

    // Validation
    if (!username || !password) {
      throw new AppError(
        'Validation error',
        400,
        'Username and password are required'
      );
    }

    // Find user and include password
    const user = await User.findOne({ username }).select('+password');

    if (!user) {
      throw new AppError(
        'Invalid credentials',
        401,
        'Username or password is incorrect'
      );
    }

    // Check password
    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      throw new AppError(
        'Invalid credentials',
        401,
        'Username or password is incorrect'
      );
    }

    // Generate token
    const token = generateToken(user._id);

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;