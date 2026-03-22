require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

const app = express();
connectDB();

// ── CORS ── Allow local dev + Vercel production URL
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  process.env.CLIENT_URL,           // set to https://your-app.vercel.app
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, Postman)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin) || origin.endsWith('.vercel.app')) {
      return callback(null, true);
    }
    callback(new Error(`CORS blocked: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.options('*', cors());
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
app.use('/api', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: { success: false, message: 'Too many requests, please try again later.' },
}));

// Request logger (only in development)
if (process.env.NODE_ENV !== 'production') {
  app.use((req, res, next) => { console.log(`→ ${req.method} ${req.originalUrl}`); next(); });
}

// ── Routes ──
app.get('/', (req, res) => res.json({ message: 'RemitFlow API ✅', env: process.env.NODE_ENV }));
app.get('/api/health', (req, res) => res.json({ status: 'OK', timestamp: new Date() }));
app.get('/api/routes', (req, res) => res.json({
  auth:     ['POST /api/auth/register', 'POST /api/auth/login', 'GET /api/auth/profile'],
  wallet:   ['GET /api/wallet/balance', 'POST /api/wallet/card-deposit'],
  transfer: ['POST /api/transfer/send', 'GET /api/transfer/transactions', 'GET /api/transfer/rate'],
  agent:    ['GET /api/agent/find/:code', 'POST /api/agent/withdrawal/request', 'GET /api/agent/dashboard', 'POST /api/agent/deposit', 'POST /api/agent/withdrawal/authorize', 'POST /api/agent/withdrawal/reject'],
  admin:    ['GET /api/admin/dashboard', 'GET /api/admin/users', 'GET /api/admin/agents', 'POST /api/admin/agents/create', 'GET /api/admin/transactions', 'GET /api/admin/commissions'],
}));

app.use('/api/auth',     require('./routes/authRoutes'));
app.use('/api/wallet',   require('./routes/walletRoutes'));
app.use('/api/transfer', require('./routes/transferRoutes'));
app.use('/api/agent',    require('./routes/agentRoutes'));
app.use('/api/admin',    require('./routes/adminRoutes'));

app.use((req, res) => res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` }));
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 RemitFlow API → http://localhost:${PORT} [${process.env.NODE_ENV || 'development'}]`);
});
