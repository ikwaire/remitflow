const User = require('../models/User');
const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const { getCurrencyByCountry, PLATFORM_FEE_PERCENT } = require('../services/exchangeService');

// GET /api/admin/dashboard
const getDashboard = async (req, res, next) => {
  try {
    const [userCount, agentCount, txCount, pendingKYC, frozenCount] = await Promise.all([
      User.countDocuments({ role: 'user' }),
      User.countDocuments({ role: 'agent' }),
      Transaction.countDocuments({ status: 'completed' }),
      User.countDocuments({ kycStatus: 'pending' }),
      User.countDocuments({ isFrozen: true }),
    ]);

    // Total platform commission from send transactions
    const sendTxs = await Transaction.find({ type: 'send', status: 'completed' });
    const totalPlatformFees = sendTxs.reduce((s, t) => s + (t.fee || 0), 0);

    // Total agent commissions
    const agentTxs = await Transaction.find({ type: { $in: ['agent_deposit', 'agent_withdrawal'] }, status: 'completed' });
    const totalAgentCommissions = agentTxs.reduce((s, t) => s + (t.agentCommission || 0), 0);

    // Recent transactions
    const recentTx = await Transaction.find({ status: 'completed' })
      .populate('senderId', 'name email country')
      .populate('receiverId', 'name email country')
      .populate('agentId', 'name agentCode')
      .sort({ timestamp: -1 }).limit(10);

    // Monthly volume (last 30 days)
    const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const monthlyTx = await Transaction.find({ type: 'send', status: 'completed', timestamp: { $gte: monthAgo } });
    const monthlyVolume = monthlyTx.reduce((s, t) => s + t.amount, 0);

    res.json({
      success: true,
      data: {
        stats: {
          totalUsers: userCount, totalAgents: agentCount, totalTransactions: txCount,
          pendingKYC, frozenAccounts: frozenCount,
          totalPlatformFees: parseFloat(totalPlatformFees.toFixed(2)),
          totalAgentCommissions: parseFloat(totalAgentCommissions.toFixed(2)),
          monthlyVolume: parseFloat(monthlyVolume.toFixed(2)),
          feeRate: `${(PLATFORM_FEE_PERCENT * 100).toFixed(1)}%`,
        },
        recentTransactions: recentTx,
      },
    });
  } catch (e) { next(e); }
};

// GET /api/admin/users
const getAllUsers = async (req, res, next) => {
  try {
    const { role, kycStatus, isFrozen, search } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (kycStatus) filter.kycStatus = kycStatus;
    if (isFrozen !== undefined) filter.isFrozen = isFrozen === 'true';
    if (search) filter.$or = [{ name: new RegExp(search, 'i') }, { email: new RegExp(search, 'i') }];

    const users = await User.find(filter).select('-password').sort({ createdAt: -1 });
    const enriched = await Promise.all(users.map(async (u) => {
      const wallet = await Wallet.findOne({ userId: u._id });
      return { ...u.toObject(), wallet };
    }));
    res.json({ success: true, data: enriched });
  } catch (e) { next(e); }
};

// GET /api/admin/agents
const getAllAgents = async (req, res, next) => {
  try {
    const agents = await User.find({ role: 'agent' }).select('-password').sort({ createdAt: -1 });
    const enriched = await Promise.all(agents.map(async (a) => {
      const txCount = await Transaction.countDocuments({ agentId: a._id, status: 'completed' });
      return { ...a.toObject(), transactionCount: txCount };
    }));
    res.json({ success: true, data: enriched });
  } catch (e) { next(e); }
};

// POST /api/admin/agents/create — admin creates an agent account
const createAgent = async (req, res, next) => {
  try {
    const { name, email, phone, password, country, agentLocation, commissionRate } = req.body;
    if (await User.findOne({ email }))
      return res.status(400).json({ success: false, message: 'Email already registered' });

    // Generate unique agent code e.g. AGT-NG-0042
    const countryCode = { Nigeria: 'NG', Benin: 'BJ', Niger: 'NE' }[country] || 'XX';
    const count = await User.countDocuments({ role: 'agent' });
    const agentCode = `AGT-${countryCode}-${String(count + 1).padStart(4, '0')}`;
    const currency = getCurrencyByCountry(country);

    const agent = await User.create({
      name, email, phone, password, country,
      role: 'agent', agentCode, agentLocation,
      agentCommissionRate: commissionRate || 0.005,
      isAgentApproved: true,
      approvedBy: req.user._id,
    });

    // Agents also get a wallet (for tracking earnings)
    await Wallet.create({ userId: agent._id, currency, balance: 0 });

    res.status(201).json({
      success: true,
      message: `Agent ${agentCode} created successfully`,
      data: { agentCode, name: agent.name, email: agent.email, country: agent.country, agentLocation },
    });
  } catch (e) { next(e); }
};

// PATCH /api/admin/agents/:id/approve
const approveAgent = async (req, res, next) => {
  try {
    const agent = await User.findOne({ _id: req.params.id, role: 'agent' });
    if (!agent) return res.status(404).json({ success: false, message: 'Agent not found' });
    agent.isAgentApproved = !agent.isAgentApproved;
    agent.approvedBy = req.user._id;
    await agent.save();
    res.json({ success: true, message: `Agent ${agent.isAgentApproved ? 'approved' : 'suspended'}`, data: { isAgentApproved: agent.isAgentApproved } });
  } catch (e) { next(e); }
};

// PATCH /api/admin/users/:id/freeze
const toggleFreezeUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    user.isFrozen = !user.isFrozen;
    await user.save();
    res.json({ success: true, message: `Account ${user.isFrozen ? 'frozen' : 'unfrozen'}`, data: { isFrozen: user.isFrozen } });
  } catch (e) { next(e); }
};

// PATCH /api/admin/users/:id/kyc
const updateKYC = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['pending', 'verified', 'rejected'].includes(status))
      return res.status(400).json({ success: false, message: 'Invalid KYC status' });
    const user = await User.findByIdAndUpdate(req.params.id, { kycStatus: status }, { new: true }).select('-password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, message: `KYC status updated to ${status}`, data: user });
  } catch (e) { next(e); }
};

// GET /api/admin/transactions
const getAllTransactions = async (req, res, next) => {
  try {
    const { type, status, page = 1, limit = 30 } = req.query;
    const filter = {};
    if (type) filter.type = type;
    if (status) filter.status = status;
    const [transactions, total] = await Promise.all([
      Transaction.find(filter)
        .populate('senderId', 'name email country')
        .populate('receiverId', 'name email country')
        .populate('agentId', 'name agentCode country')
        .sort({ timestamp: -1 }).skip((page - 1) * limit).limit(parseInt(limit)),
      Transaction.countDocuments(filter),
    ]);
    res.json({ success: true, data: { transactions, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) } } });
  } catch (e) { next(e); }
};

// GET /api/admin/commissions — detailed fee/commission report
const getCommissionReport = async (req, res, next) => {
  try {
    const { period = '30' } = req.query;
    const since = new Date(Date.now() - parseInt(period) * 24 * 60 * 60 * 1000);

    const [sendTxs, agentTxs] = await Promise.all([
      Transaction.find({ type: 'send', status: 'completed', timestamp: { $gte: since } })
        .populate('senderId', 'name country'),
      Transaction.find({ type: { $in: ['agent_deposit', 'agent_withdrawal'] }, status: 'completed', timestamp: { $gte: since } })
        .populate('agentId', 'name agentCode country'),
    ]);

    const platformFees = sendTxs.reduce((s, t) => s + (t.fee || 0), 0);
    const agentCommissions = agentTxs.reduce((s, t) => s + (t.agentCommission || 0), 0);
    const totalVolume = sendTxs.reduce((s, t) => s + t.amount, 0);

    // Per-agent breakdown
    const agentBreakdown = {};
    agentTxs.forEach(t => {
      const key = t.agentId?._id?.toString();
      if (!key) return;
      if (!agentBreakdown[key]) agentBreakdown[key] = { agent: t.agentId, count: 0, totalCommission: 0 };
      agentBreakdown[key].count++;
      agentBreakdown[key].totalCommission += (t.agentCommission || 0);
    });

    res.json({
      success: true,
      data: {
        period: `Last ${period} days`,
        summary: {
          platformFees: parseFloat(platformFees.toFixed(2)),
          agentCommissions: parseFloat(agentCommissions.toFixed(2)),
          totalRevenue: parseFloat((platformFees + agentCommissions).toFixed(2)),
          totalSendVolume: parseFloat(totalVolume.toFixed(2)),
          sendTransactionCount: sendTxs.length,
        },
        agentBreakdown: Object.values(agentBreakdown).map(a => ({ ...a, totalCommission: parseFloat(a.totalCommission.toFixed(2)) })),
        recentSendTransactions: sendTxs.slice(0, 20),
      },
    });
  } catch (e) { next(e); }
};

module.exports = { getDashboard, getAllUsers, getAllAgents, createAgent, approveAgent, toggleFreezeUser, updateKYC, getAllTransactions, getCommissionReport };
