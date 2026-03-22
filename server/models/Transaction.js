const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  receiverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  agentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }, // agent involved
  amount: { type: Number, required: true, min: 0.01 },
  currencyFrom: { type: String, required: true },
  currencyTo: { type: String, required: true },
  exchangeRate: { type: Number, default: 1 },
  convertedAmount: { type: Number, required: true },
  fee: { type: Number, default: 0 },            // platform fee
  agentCommission: { type: Number, default: 0 }, // commission paid to agent
  type: {
    type: String,
    required: true,
    // send/receive = cross-border transfer
    // card_deposit = user card payment
    // agent_deposit = agent funds user wallet
    // agent_withdrawal = agent-authorized cash withdrawal
    enum: ['send', 'receive', 'card_deposit', 'agent_deposit', 'agent_withdrawal'],
  },
  status: {
    type: String,
    enum: ['pending', 'awaiting_agent', 'completed', 'failed', 'rejected', 'reversed'],
    default: 'completed',
  },
  reference: { type: String, unique: true },
  note: String,
  // Card payment simulation fields
  cardLast4: { type: String },
  cardNetwork: { type: String },
  timestamp: { type: Date, default: Date.now },
});

transactionSchema.pre('save', function (next) {
  if (!this.reference) {
    this.reference = 'TXN' + Date.now() + Math.random().toString(36).substr(2, 5).toUpperCase();
  }
  next();
});

module.exports = mongoose.model('Transaction', transactionSchema);
