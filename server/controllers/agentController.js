const mongoose = require('mongoose');
const User = require('../models/User');
const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const { convertCurrency, AGENT_COMMISSION_PERCENT } = require('../services/exchangeService');

/**
 * AGENT CONTROLLER
 * Agents operate physical outlets — they:
 *  1. Accept cash deposits from users and credit their wallets
 *  2. Authorize cash withdrawals (user requests, agent approves + pays cash)
 */

// GET /api/agent/dashboard — agent stats
const getDashboard = async (req, res, next) => {
  try {
    const agent = req.user;
    const [pendingWithdrawals, recentTx, totalTxCount] = await Promise.all([
      Transaction.find({ agentId: agent._id, type: 'agent_withdrawal', status: 'awaiting_agent' })
        .populate('senderId', 'name email phone country'),
      Transaction.find({ agentId: agent._id })
        .populate('senderId', 'name email country')
        .sort({ timestamp: -1 }).limit(10),
      Transaction.countDocuments({ agentId: agent._id, status: 'completed' }),
    ]);

    const earningsTx = await Transaction.find({ agentId: agent._id, status: 'completed' });
    const totalCommission = earningsTx.reduce((s, t) => s + (t.agentCommission || 0), 0);

    res.json({
      success: true,
      data: {
        agent: { name: agent.name, agentCode: agent.agentCode, agentLocation: agent.agentLocation, country: agent.country },
        stats: { pendingWithdrawals: pendingWithdrawals.length, totalTransactions: totalTxCount, totalCommission: parseFloat(totalCommission.toFixed(2)) },
        pendingWithdrawals,
        recentTransactions: recentTx,
      },
    });
  } catch (e) { next(e); }
};

// POST /api/agent/deposit — agent credits a user's wallet with cash
const agentDeposit = async (req, res, next) => {
  try {
    const { userEmail, amount, currency } = req.body;
    const agent = req.user;

    if (!userEmail || !amount || !currency)
      return res.status(400).json({ success: false, message: 'userEmail, amount, and currency are required' });
    if (amount < 100)
      return res.status(400).json({ success: false, message: 'Minimum deposit amount is 100' });

    const user = await User.findOne({ email: userEmail, role: 'user' });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    if (user.isFrozen) return res.status(400).json({ success: false, message: 'User account is frozen' });

    const userWallet = await Wallet.findOne({ userId: user._id });
    if (!userWallet) return res.status(404).json({ success: false, message: 'User wallet not found' });

    const depositCurrency = currency.toUpperCase();
    let creditAmount = parseFloat(amount);
    let exchangeRate = 1;

    // Convert if currencies differ
    if (depositCurrency !== userWallet.currency) {
      const result = convertCurrency(creditAmount, depositCurrency, userWallet.currency);
      creditAmount = result.convertedAmount;
      exchangeRate = result.exchangeRate;
    }

    // Agent earns commission on deposit
    const agentCommission = parseFloat((parseFloat(amount) * AGENT_COMMISSION_PERCENT).toFixed(2));

    // Credit user wallet
    userWallet.balance = parseFloat((userWallet.balance + creditAmount).toFixed(2));
    await userWallet.save();

    // Track agent earnings
    await User.findByIdAndUpdate(agent._id, { $inc: { agentTotalEarnings: agentCommission } });

    await Transaction.create({
      senderId: user._id,
      receiverId: user._id,
      agentId: agent._id,
      amount: parseFloat(amount),
      currencyFrom: depositCurrency,
      currencyTo: userWallet.currency,
      exchangeRate,
      convertedAmount: creditAmount,
      fee: 0,
      agentCommission,
      type: 'agent_deposit',
      status: 'completed',
      note: `Cash deposit by agent ${agent.agentCode}`,
    });

    res.json({
      success: true,
      message: `Successfully deposited ${creditAmount} ${userWallet.currency} to ${user.name}'s wallet`,
      data: { userNewBalance: userWallet.balance, currency: userWallet.currency, agentCommission },
    });
  } catch (e) { next(e); }
};

// POST /api/agent/withdrawal/request — USER initiates cash withdrawal request
const requestWithdrawal = async (req, res, next) => {
  try {
    const { amount, agentCode } = req.body;
    const user = req.user;
    const withdrawAmount = parseFloat(amount);

    if (!agentCode) return res.status(400).json({ success: false, message: 'Agent code is required' });
    if (withdrawAmount < 100) return res.status(400).json({ success: false, message: 'Minimum withdrawal is 100' });

    const agent = await User.findOne({ agentCode: agentCode.toUpperCase(), role: 'agent', isAgentApproved: true });
    if (!agent) return res.status(404).json({ success: false, message: 'Invalid agent code or agent not active' });

    const userWallet = await Wallet.findOne({ userId: user._id });
    if (!userWallet) return res.status(404).json({ success: false, message: 'Wallet not found' });
    if (userWallet.balance < withdrawAmount)
      return res.status(400).json({ success: false, message: `Insufficient balance. Available: ${userWallet.balance} ${userWallet.currency}` });

    // HOLD: debit wallet immediately, pend agent approval
    userWallet.balance = parseFloat((userWallet.balance - withdrawAmount).toFixed(2));
    await userWallet.save();

    const tx = await Transaction.create({
      senderId: user._id,
      agentId: agent._id,
      amount: withdrawAmount,
      currencyFrom: userWallet.currency,
      currencyTo: userWallet.currency,
      exchangeRate: 1,
      convertedAmount: withdrawAmount,
      fee: 0,
      type: 'agent_withdrawal',
      status: 'awaiting_agent', // waiting for agent to authorize
      note: `Cash withdrawal at agent ${agentCode}`,
    });

    res.json({
      success: true,
      message: `Withdrawal request sent to agent ${agentCode}. Show the reference to the agent.`,
      data: {
        reference: tx.reference,
        amount: withdrawAmount,
        currency: userWallet.currency,
        agentCode,
        agentName: agent.name,
        agentLocation: agent.agentLocation,
        newBalance: userWallet.balance,
        status: 'awaiting_agent',
      },
    });
  } catch (e) { next(e); }
};

// POST /api/agent/withdrawal/authorize — AGENT approves and pays cash
const authorizeWithdrawal = async (req, res, next) => {
  try {
    const { reference } = req.body;
    const agent = req.user;

    const tx = await Transaction.findOne({ reference, type: 'agent_withdrawal', agentId: agent._id });
    if (!tx) return res.status(404).json({ success: false, message: 'Withdrawal request not found or not assigned to you' });
    if (tx.status !== 'awaiting_agent')
      return res.status(400).json({ success: false, message: `Transaction is already ${tx.status}` });

    const agentCommission = parseFloat((tx.amount * AGENT_COMMISSION_PERCENT).toFixed(2));

    tx.status = 'completed';
    tx.agentCommission = agentCommission;
    await tx.save();

    // Track agent earnings
    await User.findByIdAndUpdate(agent._id, { $inc: { agentTotalEarnings: agentCommission } });

    const user = await User.findById(tx.senderId).select('name email');

    res.json({
      success: true,
      message: `Withdrawal authorized. Pay ${tx.amount} ${tx.currencyFrom} cash to customer.`,
      data: {
        reference: tx.reference,
        amount: tx.amount,
        currency: tx.currencyFrom,
        user: { name: user?.name, email: user?.email },
        agentCommission,
      },
    });
  } catch (e) { next(e); }
};

// POST /api/agent/withdrawal/reject — AGENT rejects (refunds user)
const rejectWithdrawal = async (req, res, next) => {
  try {
    const { reference, reason } = req.body;
    const agent = req.user;

    const tx = await Transaction.findOne({ reference, type: 'agent_withdrawal', agentId: agent._id });
    if (!tx) return res.status(404).json({ success: false, message: 'Withdrawal request not found' });
    if (tx.status !== 'awaiting_agent')
      return res.status(400).json({ success: false, message: `Transaction is already ${tx.status}` });

    // Refund user wallet
    const userWallet = await Wallet.findOne({ userId: tx.senderId });
    if (userWallet) {
      userWallet.balance = parseFloat((userWallet.balance + tx.amount).toFixed(2));
      await userWallet.save();
    }

    tx.status = 'rejected';
    tx.note = reason ? `Rejected by agent: ${reason}` : 'Rejected by agent';
    await tx.save();

    res.json({ success: true, message: 'Withdrawal rejected and funds returned to user wallet', data: { reference } });
  } catch (e) { next(e); }
};

// GET /api/agent/pending-withdrawals
const getPendingWithdrawals = async (req, res, next) => {
  try {
    const pending = await Transaction.find({ agentId: req.user._id, type: 'agent_withdrawal', status: 'awaiting_agent' })
      .populate('senderId', 'name email phone country')
      .sort({ timestamp: -1 });
    res.json({ success: true, data: pending });
  } catch (e) { next(e); }
};

// GET /api/agent/transactions
const getAgentTransactions = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const [transactions, total] = await Promise.all([
      Transaction.find({ agentId: req.user._id })
        .populate('senderId', 'name email country')
        .sort({ timestamp: -1 }).skip((page - 1) * limit).limit(limit),
      Transaction.countDocuments({ agentId: req.user._id }),
    ]);
    res.json({ success: true, data: { transactions, pagination: { page, limit, total, pages: Math.ceil(total / limit) } } });
  } catch (e) { next(e); }
};

// GET /api/agent/find/:code — look up agent by code (for user withdrawal flow)
const findAgent = async (req, res, next) => {
  try {
    const agent = await User.findOne({ agentCode: req.params.code.toUpperCase(), role: 'agent', isAgentApproved: true })
      .select('name agentCode agentLocation country');
    if (!agent) return res.status(404).json({ success: false, message: 'Agent not found' });
    res.json({ success: true, data: agent });
  } catch (e) { next(e); }
};

module.exports = { getDashboard, agentDeposit, requestWithdrawal, authorizeWithdrawal, rejectWithdrawal, getPendingWithdrawals, getAgentTransactions, findAgent };
