const User = require('../models/User');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Collection = require('../models/Collection');
const cloudinary = require('../config/cloudinary');
const asyncHandler = require('../utils/asyncHandler');

exports.stats = asyncHandler(async (req, res) => {
  const [products, collections, customers, orders, pending, completed, recent] = await Promise.all([
    Product.countDocuments(), Collection.countDocuments(), User.countDocuments({ role: 'customer' }),
    Order.countDocuments(), Order.countDocuments({ status: 'Pending' }), Order.countDocuments({ status: 'Delivered' }),
    Order.find().sort({ createdAt: -1 }).limit(8).populate('userId', 'name email'),
  ]);
  res.json({ success: true, stats: { products, collections, customers, orders, pending, completed }, recent });
});
exports.customers = asyncHandler(async (req, res) => {
  const users = await User.find({ role: 'customer' }).sort({ createdAt: -1 }).limit(200);
  const agg = await Order.aggregate([{ $group: { _id: '$userId', orders: { $sum: 1 }, spent: { $sum: '$total' } } }]);
  const m = Object.fromEntries(agg.map((a) => [String(a._id), a]));
  res.json({ success: true, customers: users.map((u) => ({ ...u.toJSON(), orders: (m[u._id] || {}).orders || 0, spent: (m[u._id] || {}).spent || 0 })) });
});
exports.customerOrders = asyncHandler(async (req, res) =>
  res.json({ success: true, orders: await Order.find({ userId: req.params.id }).sort({ createdAt: -1 }) }));
exports.inventory = asyncHandler(async (req, res) =>
  res.json({ success: true, products: await Product.find().sort({ stock: 1 }).select('name sku stock variants status images').limit(500) }));
exports.updateStock = asyncHandler(async (req, res) => {
  const p = await Product.findById(req.params.id);
  if (!p) return res.status(404).json({ success: false, message: 'Product not found' });
  if (p.variants.length) {
    for (const v of p.variants) { const n = req.body.variants && req.body.variants[v.title]; if (n !== undefined) v.stock = n; }
  } else p.stock = req.body.stock;
  await p.save();
  res.json({ success: true, product: p });
});
exports.upload = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No image provided' });
  if (!process.env.CLOUDINARY_CLOUD_NAME) return res.status(503).json({ success: false, message: 'Cloudinary is not configured on the server' });
  const result = await new Promise((resolve, reject) =>
    cloudinary.uploader.upload_stream({ folder: 'shoprom', resource_type: 'image' }, (e, r) => (e ? reject(e) : resolve(r))).end(req.file.buffer));
  res.status(201).json({ success: true, image: { url: result.secure_url, publicId: result.public_id } });
});
exports.deleteImage = asyncHandler(async (req, res) => {
  if (req.body.publicId && process.env.CLOUDINARY_CLOUD_NAME) await cloudinary.uploader.destroy(req.body.publicId);
  res.json({ success: true });
});
