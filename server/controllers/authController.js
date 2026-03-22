const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Wallet = require('../models/Wallet');
const { getCurrencyByCountry } = require('../services/exchangeService');

const generateToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

// POST /api/auth/register
const register = async (req, res, next) => {
  try {
    const { name, email, phone, password, country } = req.body;
    if (await User.findOne({ email }))
      return res.status(400).json({ success: false, message: 'Email already registered' });

    const user = await User.create({ name, email, phone, password, country, role: 'user' });
    const currency = getCurrencyByCountry(country);
    await Wallet.create({ userId: user._id, currency, balance: 0 });
    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      data: { token, user: { id: user._id, name: user.name, email: user.email, country: user.country, currency, role: user.role } },
    });
  } catch (e) { next(e); }
};

// POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password)))
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    if (user.isFrozen)
      return res.status(403).json({ success: false, message: 'Account frozen. Contact support.' });
    if (user.role === 'agent' && !user.isAgentApproved)
      return res.status(403).json({ success: false, message: 'Agent account pending approval by admin.' });

    const token = generateToken(user._id);
    const wallet = await Wallet.findOne({ userId: user._id });

    res.json({
      success: true,
      data: {
        token,
        user: {
          id: user._id, name: user.name, email: user.email,
          country: user.country, currency: wallet?.currency,
          role: user.role, kycStatus: user.kycStatus,
          agentCode: user.agentCode, agentLocation: user.agentLocation,
          isAgentApproved: user.isAgentApproved,
        },
      },
    });
  } catch (e) { next(e); }
};

// GET /api/auth/profile
const getProfile = async (req, res, next) => {
  try {
    const wallet = await Wallet.findOne({ userId: req.user._id });
    res.json({
      success: true,
      data: {
        user: {
          id: req.user._id, name: req.user.name, email: req.user.email,
          phone: req.user.phone, country: req.user.country,
          kycStatus: req.user.kycStatus, role: req.user.role,
          agentCode: req.user.agentCode, agentLocation: req.user.agentLocation,
          agentTotalEarnings: req.user.agentTotalEarnings,
          createdAt: req.user.createdAt,
        },
        wallet: { balance: wallet?.balance || 0, currency: wallet?.currency },
      },
    });
  } catch (e) { next(e); }
};

module.exports = { register, login, getProfile };
