const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  type: {
    type: String,
    enum: ['income', 'expense'],
    required: true,
  },
  amount: {
    type: Number,
    required: true,
    min: 0,
  },
  category: {
    type: String,
    required: true,
    enum: [
      'Bills', 'Education', 'Entertainment', 'Food',
      'Freelance', 'Gifts', 'Health', 'Housing',
      'Savings', 'Salary', 'Shopping',
      'Subscriptions', 'Transport', 'Travel', 'Other',
    ],
  },
  description: {
    type: String,
    default: '',
  },
  date: {
    type: String,
    required: true,
  },
});

module.exports = mongoose.model('Transaction', transactionSchema);
