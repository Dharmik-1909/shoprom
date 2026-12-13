const mongoose = require('mongoose');
module.exports = mongoose.model('Cart', new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', unique: true, required: true },
  items: [{
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    variant: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 1, max: 99 },
  }],
}, { timestamps: true }));
