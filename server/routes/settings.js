const express = require('express');
const bcrypt = require('bcrypt');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const auth = require('../middleware/auth');

const router = express.Router();

const BCRYPT_ROUNDS = 10;

// All routes are protected
router.use(auth);

// GET /api/settings — get current user's settings
router.get('/', async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    return res.json({ success: true, data: user.settings });
  } catch (err) {
    console.error('Get settings error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// PUT /api/settings — update settings (currency, displayName)
router.put('/', async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (req.body.currency !== undefined) {
      user.settings.currency = req.body.currency;
    }
    if (req.body.displayName !== undefined) {
      user.settings.displayName = req.body.displayName;
    }

    await user.save();
    return res.json({ success: true, data: user.settings });
  } catch (err) {
    console.error('Update settings error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// PUT /api/settings/password — change password
router.put('/password', async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword) {
      return res.json({ success: false, message: 'Enter your current password' });
    }
    if (!newPassword || newPassword.length < 4) {
      return res.json({ success: false, message: 'New password must be at least 4 characters' });
    }

    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const match = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!match) {
      return res.json({ success: false, message: 'Incorrect current password' });
    }

    user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await user.save();

    return res.json({ success: true });
  } catch (err) {
    console.error('Change password error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// DELETE /api/settings/data — clear all transactions and reset settings
router.delete('/data', async (req, res) => {
  try {
    await Transaction.deleteMany({ userId: req.user.userId });

    const user = await User.findById(req.user.userId);
    if (user) {
      user.settings = { currency: 'USD', displayName: '' };
      await user.save();
    }

    return res.json({ success: true });
  } catch (err) {
    console.error('Clear data error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// DELETE /api/settings/account — delete user and all their data
router.delete('/account', async (req, res) => {
  try {
    await Transaction.deleteMany({ userId: req.user.userId });
    await User.findByIdAndDelete(req.user.userId);

    res.clearCookie('token');
    return res.json({ success: true });
  } catch (err) {
    console.error('Delete account error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
