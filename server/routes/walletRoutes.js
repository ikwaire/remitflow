const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { getBalance, cardDeposit } = require('../controllers/walletController');

router.get('/balance', protect, getBalance);
router.post('/card-deposit', protect, cardDeposit);

module.exports = router;
