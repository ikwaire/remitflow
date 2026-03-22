const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/authMiddleware');
const {
  getDashboard, getAllUsers, getAllAgents, createAgent,
  approveAgent, toggleFreezeUser, updateKYC,
  getAllTransactions, getCommissionReport,
} = require('../controllers/adminController');

router.use(protect, adminOnly);

router.get('/dashboard', getDashboard);
router.get('/users', getAllUsers);
router.get('/agents', getAllAgents);
router.post('/agents/create', createAgent);
router.patch('/agents/:id/approve', approveAgent);
router.patch('/users/:id/freeze', toggleFreezeUser);
router.patch('/users/:id/kyc', updateKYC);
router.get('/transactions', getAllTransactions);
router.get('/commissions', getCommissionReport);

module.exports = router;
