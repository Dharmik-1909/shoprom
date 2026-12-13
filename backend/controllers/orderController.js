const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const { buildCart } = require('./cartController');
const { shippingFor, round2 } = require('../utils/pricing');

const STATUSES = Order.schema.path('status').enumValues;
const ADDR = ['fullName', 'phone', 'line1', 'city', 'state', 'postalCode', 'country'];
const clean = (v) => String(v || '').trim().slice(0, 120);

// Atomic conditional decrement: succeeds only while enough stock remains (prevents overselling).
const decrement = (it) => Product.updateOne(
  it.variant
    ? { _id: it.productId, variants: { $elemMatch: { title: it.variant, stock: { $gte: it.quantity } } } }
    : { _id: it.productId, stock: { $gte: it.quantity } },
  { $inc: { stock: -it.quantity, sold: it.quantity, ...(it.variant && { 'variants.$.stock': -it.quantity }) } });
const increment = (it) => Product.updateOne(
  it.variant ? { _id: it.productId, 'variants.title': it.variant } : { _id: it.productId },
  { $inc: { stock: it.quantity, sold: -it.quantity, ...(it.variant && { 'variants.$.stock': it.quantity }) } });

exports.create = asyncHandler(async (req, res) => {
  const body = req.body.shippingAddress || {};
  const address = Object.fromEntries([...ADDR, 'line2'].map((k) => [k, clean(body[k])]));
  const missing = ADDR.find((k) => !address[k]);
  if (missing) return res.status(422).json({ success: false, message: `Shipping address: ${missing} is required` });
  const method = req.body.paymentMethod === 'test' ? 'test' : 'cod';

  const cart = await buildCart(req.user._id); // prices & stock always re-read from the database
  if (!cart.items.length) return res.status(400).json({ success: false, message: 'Your cart is empty' });
  const bad = cart.items.find((i) => !i.available);
  if (bad) return res.status(409).json({ success: false, message: `"${bad.product.name}" no longer has enough stock` });

  const items = cart.items.map((i) => ({
    productId: i.product._id, name: i.product.name, sku: i.product.sku, variant: i.variant,
    unitPrice: i.unitPrice, quantity: i.quantity, image: i.product.image,
  }));
  const done = [];
  for (const it of items) {
    const r = await decrement(it);
    if (!r.modifiedCount) {
      await Promise.all(done.map(increment));
      return res.status(409).json({ success: false, message: `"${it.name}" just went out of stock. Please review your cart.` });
    }
    done.push(it);
  }
  const subtotal = round2(items.reduce((s, i) => s + i.unitPrice * i.quantity, 0));
  const shipping = shippingFor(subtotal);
  let order;
  try {
    order = await Order.create({
      orderNumber: `SR-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 90 + 10)}`,
      userId: req.user._id, items, shippingAddress: address, subtotal, shipping, total: round2(subtotal + shipping),
      payment: { method, status: method === 'test' ? 'paid' : 'pending' },
    });
  } catch (e) { await Promise.all(done.map(increment)); throw e; }
  await Cart.updateOne({ userId: req.user._id }, { $set: { items: [] } });
  res.status(201).json({ success: true, order });
});
exports.myOrders = asyncHandler(async (req, res) =>
  res.json({ success: true, orders: await Order.find({ userId: req.user._id }).sort({ createdAt: -1 }) }));
exports.getOne = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('userId', 'name email phone');
  const ownerId = order && (order.userId._id || order.userId);
  if (!order || (req.user.role !== 'admin' && String(ownerId) !== String(req.user._id)))
    return res.status(404).json({ success: false, message: 'Order not found' });
  res.json({ success: true, order });
});
exports.adminList = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1), limit = Math.min(50, parseInt(req.query.limit) || 15);
  const f = STATUSES.includes(req.query.status) ? { status: req.query.status } : {};
  const [orders, total] = await Promise.all([
    Order.find(f).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate('userId', 'name email'),
    Order.countDocuments(f),
  ]);
  res.json({ success: true, orders, page, pages: Math.max(1, Math.ceil(total / limit)), total });
});
exports.updateStatus = asyncHandler(async (req, res) => {
  if (!STATUSES.includes(req.body.status)) return res.status(400).json({ success: false, message: 'Invalid status' });
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
  if (order.status === 'Cancelled') return res.status(409).json({ success: false, message: 'Cancelled orders cannot be changed' });
  if (req.body.status === 'Cancelled') await Promise.all(order.items.map(increment)); // restock
  order.status = req.body.status;
  if (order.status === 'Delivered' && order.payment.method === 'cod') order.payment.status = 'paid';
  await order.save();
  res.json({ success: true, order });
});
