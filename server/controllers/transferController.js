const mongoose = require('mongoose');
const User = require('../models/User');
const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const { convertCurrency, previewConversion } = require('../services/exchangeService');
const { processTransfer } = require('../services/walletService');

// POST /api/transfer/send
const sendMoney = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const { recipientEmail, amount, note } = req.body;
    const sendAmount = parseFloat(amount);
    const sender = req.user;

    if (sender.email === recipientEmail)
      return res.status(400).json({ success: false, message: 'Cannot transfer to yourself' });

    const receiver = await User.findOne({ email: recipientEmail });
    if (!receiver) return res.status(404).json({ success: false, message: 'Recipient not found' });
    if (receiver.isFrozen) return res.status(400).json({ success: false, message: 'Recipient account is frozen' });

    const senderWallet = await Wallet.findOne({ userId: sender._id }).session(session);
    const receiverWallet = await Wallet.findOne({ userId: receiver._id }).session(session);
    if (!senderWallet || !receiverWallet) return res.status(404).json({ success: false, message: 'Wallet not found' });
    if (senderWallet.balance < sendAmount)
      return res.status(400).json({ success: false, message: `Insufficient balance. Available: ${senderWallet.balance} ${senderWallet.currency}` });

    const { convertedAmount, exchangeRate, fee } = convertCurrency(sendAmount, senderWallet.currency, receiverWallet.currency);

    const { sendTx } = await processTransfer(session, {
      senderWallet, receiverWallet, senderId: sender._id, receiverId: receiver._id,
      amount: sendAmount, convertedAmount, exchangeRate, fee,
      currencyFrom: senderWallet.currency, currencyTo: receiverWallet.currency, note,
    });

    await session.commitTransaction();
    res.json({
      success: true,
      message: `Transfer successful! ${receiver.name} received ${convertedAmount} ${receiverWallet.currency}`,
      data: {
        reference: sendTx.reference, amountSent: sendAmount, currencyFrom: senderWallet.currency,
        amountReceived: convertedAmount, currencyTo: receiverWallet.currency,
        exchangeRate, fee, newBalance: senderWallet.balance,
      },
    });
  } catch (e) { await session.abortTransaction(); next(e); }
  finally { session.endSession(); }
};

// GET /api/transfer/transactions
const getTransactions = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const filter = { $or: [{ senderId: req.user._id }, { receiverId: req.user._id }] };
    const [transactions, total] = await Promise.all([
      Transaction.find(filter)
        .populate('senderId', 'name email country')
        .populate('receiverId', 'name email country')
        .populate('agentId', 'name agentCode')
        .sort({ timestamp: -1 }).skip((page - 1) * limit).limit(limit),
      Transaction.countDocuments(filter),
    ]);
    res.json({ success: true, data: { transactions, pagination: { page, limit, total, pages: Math.ceil(total / limit) } } });
  } catch (e) { next(e); }
};

// GET /api/transfer/rate
const getRate = async (req, res, next) => {
  try {
    const { from, to, amount } = req.query;
    if (!from || !to || !amount) return res.status(400).json({ success: false, message: 'from, to, and amount required' });
    const result = previewConversion(parseFloat(amount), from, to);
    res.json({ success: true, data: result });
  } catch (e) { next(e); }
};

module.exports = { sendMoney, getTransactions, getRate };
