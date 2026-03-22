const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, required: true, trim: true },
  password: { type: String, required: true, minlength: 6 },
  country: { type: String, required: true, enum: ['Nigeria', 'Benin', 'Niger'] },
  role: { type: String, enum: ['user', 'agent', 'admin'], default: 'user' },
  kycStatus: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
  isFrozen: { type: Boolean, default: false },
  // Agent-specific fields
  agentCode: { type: String, unique: true, sparse: true },        // unique short code e.g. AGT-NG-001
  agentLocation: { type: String },                                 // agent outlet address
  agentCommissionRate: { type: Number, default: 0.005 },           // 0.5% agent commission on agent-deposits
  agentTotalEarnings: { type: Number, default: 0 },               // cumulative earnings
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // admin who approved agent
  isAgentApproved: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
