const express = require('express');
const Transaction = require('../models/Transaction');
const auth = require('../middleware/auth');

const router = express.Router();

// All routes are protected
router.use(auth);

// GET /api/transactions — get all transactions for current user
router.get('/', async (req, res) => {
  try {
    const transactions = await Transaction.find({ userId: req.user.userId })
      .sort({ date: -1 });
    return res.json({ success: true, data: transactions });
  } catch (err) {
    console.error('Get transactions error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// POST /api/transactions — create a new transaction
router.post('/', async (req, res) => {
  try {
    const { type, amount, category, description, date } = req.body;

    const transaction = await Transaction.create({
      userId: req.user.userId,
      type,
      amount,
      category,
      description: description || '',
      date,
    });

    return res.json({ success: true, data: transaction });
  } catch (err) {
    console.error('Create transaction error:', err);
    return res.status(500).json({ success: false, message: 'Failed to create transaction' });
  }
});

// PUT /api/transactions/:id — update a transaction
router.put('/:id', async (req, res) => {
  try {
    const { type, amount, category, description, date } = req.body;

    const transaction = await Transaction.findOne({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    transaction.type = type;
    transaction.amount = amount;
    transaction.category = category;
    transaction.description = description || '';
    transaction.date = date;
    await transaction.save();

    return res.json({ success: true, data: transaction });
  } catch (err) {
    console.error('Update transaction error:', err);
    return res.status(500).json({ success: false, message: 'Failed to update transaction' });
  }
});

// DELETE /api/transactions/:id — delete a transaction
router.delete('/:id', async (req, res) => {
  try {
    const transaction = await Transaction.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    return res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    console.error('Delete transaction error:', err);
    return res.status(500).json({ success: false, message: 'Failed to delete transaction' });
  }
});

module.exports = router;
