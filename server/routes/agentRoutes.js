const express = require('express');
const router = express.Router();
const { protect, agentOnly } = require('../middleware/authMiddleware');
const {
  getDashboard, agentDeposit, requestWithdrawal,
  authorizeWithdrawal, rejectWithdrawal,
  getPendingWithdrawals, getAgentTransactions, findAgent,
} = require('../controllers/agentController');

// Public (user-facing): find agent by code
router.get('/find/:code', protect, findAgent);

// User: request a cash withdrawal
router.post('/withdrawal/request', protect, requestWithdrawal);

// Agent-only routes
router.get('/dashboard', protect, agentOnly, getDashboard);
router.post('/deposit', protect, agentOnly, agentDeposit);
router.post('/withdrawal/authorize', protect, agentOnly, authorizeWithdrawal);
router.post('/withdrawal/reject', protect, agentOnly, rejectWithdrawal);
router.get('/pending-withdrawals', protect, agentOnly, getPendingWithdrawals);
router.get('/transactions', protect, agentOnly, getAgentTransactions);

module.exports = router;
