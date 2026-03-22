const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');

// GET /api/wallet/balance
const getBalance = async (req, res, next) => {
  try {
    const wallet = await Wallet.findOne({ userId: req.user._id });
    if (!wallet) return res.status(404).json({ success: false, message: 'Wallet not found' });
    res.json({ success: true, data: { balance: wallet.balance, currency: wallet.currency } });
  } catch (e) { next(e); }
};

// POST /api/wallet/card-deposit  — simulated card payment
const cardDeposit = async (req, res, next) => {
  try {
    const { amount, cardNumber, cardExpiry, cardCvv, cardName, currency } = req.body;
    if (!amount || amount < 100) return res.status(400).json({ success: false, message: 'Minimum deposit is 100' });

    // Simulate card validation
    const cleanCard = cardNumber?.replace(/\s/g, '');
    if (!cleanCard || cleanCard.length < 16) return res.status(400).json({ success: false, message: 'Invalid card number' });
    if (!cardExpiry || !cardCvv || !cardName) return res.status(400).json({ success: false, message: 'All card details are required' });

    // Simulate processing delay (would be real gateway call)
    const wallet = await Wallet.findOne({ userId: req.user._id });
    if (!wallet) return res.status(404).json({ success: false, message: 'Wallet not found' });

    // Determine deposit currency and convert if needed
    const depositCurrency = (currency || wallet.currency).toUpperCase();
    let creditAmount = parseFloat(amount);

    // If depositing in different currency, convert
    if (depositCurrency !== wallet.currency) {
      const { convertCurrency } = require('../services/exchangeService');
      const { convertedAmount } = convertCurrency(creditAmount, depositCurrency, wallet.currency);
      creditAmount = convertedAmount;
    }

    wallet.balance = parseFloat((wallet.balance + creditAmount).toFixed(2));
    await wallet.save();

    await Transaction.create({
      senderId: req.user._id,
      receiverId: req.user._id,
      amount: parseFloat(amount),
      currencyFrom: depositCurrency,
      currencyTo: wallet.currency,
      exchangeRate: depositCurrency === wallet.currency ? 1 : (creditAmount / parseFloat(amount)),
      convertedAmount: creditAmount,
      fee: 0,
      type: 'card_deposit',
      status: 'completed',
      cardLast4: cleanCard.slice(-4),
      cardNetwork: cleanCard.startsWith('4') ? 'Visa' : cleanCard.startsWith('5') ? 'Mastercard' : 'Card',
    });

    res.json({
      success: true,
      message: `Card deposit of ${amount} ${depositCurrency} successful`,
      data: { balance: wallet.balance, currency: wallet.currency, credited: creditAmount },
    });
  } catch (e) { next(e); }
};

module.exports = { getBalance, cardDeposit };
