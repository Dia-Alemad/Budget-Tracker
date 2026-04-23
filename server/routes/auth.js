const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

const BCRYPT_ROUNDS = 10;
const JWT_EXPIRY = '7d';

// Helper: sign JWT and set httpOnly cookie
const signAndSetCookie = (res, user) => {
  const token = jwt.sign(
    { userId: user._id, username: user.username },
    process.env.JWT_SECRET,
    { expiresIn: JWT_EXPIRY }
  );
  res.cookie('token', token, {
    httpOnly: true,
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
};

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { username, password } = req.body;

    // Validate username
    if (!username || username.trim().length < 3) {
      return res.json({ success: false, message: 'Username must be at least 3 characters' });
    }
    const cleanUsername = username.trim().toLowerCase();
    if (!/^[a-z0-9_]+$/.test(cleanUsername)) {
      return res.json({ success: false, message: 'Username can only contain lowercase letters, numbers, and underscores' });
    }

    // Validate password
    if (!password || password.length < 4) {
      return res.json({ success: false, message: 'Password must be at least 4 characters' });
    }

    // Check if username is taken
    const existing = await User.findOne({ username: cleanUsername });
    if (existing) {
      return res.json({ success: false, message: 'Username already taken' });
    }

    // Hash password and create user
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = await User.create({
      username: cleanUsername,
      passwordHash,
      settings: { currency: 'USD', displayName: '' },
    });

    signAndSetCookie(res, user);

    return res.json({ success: true, data: { username: user.username } });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.json({ success: false, message: 'Username and password are required' });
    }

    const cleanUsername = username.trim().toLowerCase();
    const user = await User.findOne({ username: cleanUsername });

    if (!user) {
      return res.json({ success: false, message: 'Invalid username or password' });
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res.json({ success: false, message: 'Invalid username or password' });
    }

    signAndSetCookie(res, user);

    return res.json({ success: true, data: { username: user.username } });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  res.clearCookie('token');
  return res.json({ success: true });
});

// GET /api/auth/me
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-passwordHash');
    if (!user) {
      return res.status(401).json({ success: false, message: 'User not found' });
    }
    return res.json({
      success: true,
      data: {
        username: user.username,
        settings: user.settings,
      },
    });
  } catch (err) {
    console.error('Me error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
