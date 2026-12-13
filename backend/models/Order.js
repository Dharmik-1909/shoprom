const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  orderNumber: { type: String, unique: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  items: [{
    productId: mongoose.Schema.Types.ObjectId, name: String, sku: String, variant: String,
    unitPrice: Number, quantity: Number, image: String, _id: false,
  }],
  shippingAddress: {
    fullName: String, phone: String, line1: String, line2: String,
    city: String, state: String, postalCode: String, country: String,
  },
  subtotal: Number, shipping: Number, total: Number,
  payment: {
    method: { type: String, enum: ['cod', 'test'], default: 'cod' },
    status: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' },
  },
  status: { type: String, enum: ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'], default: 'Pending', index: true },
}, { timestamps: true });
schema.index({ createdAt: -1 });
module.exports = mongoose.model('Order', schema);
