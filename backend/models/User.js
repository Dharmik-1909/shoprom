const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, trim: true, default: '' },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
  resetTokenHash: String,
  resetTokenExpires: Date,
}, { timestamps: true });
schema.set('toJSON', { transform: (_d, r) => { delete r.passwordHash; delete r.resetTokenHash; delete r.resetTokenExpires; delete r.__v; return r; } });
module.exports = mongoose.model('User', schema);
