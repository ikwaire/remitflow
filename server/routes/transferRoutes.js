const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { sendMoney, getTransactions, getRate } = require('../controllers/transferController');

router.post('/send', protect, sendMoney);
router.get('/transactions', protect, getTransactions);
router.get('/rate', protect, getRate);

module.exports = router;
