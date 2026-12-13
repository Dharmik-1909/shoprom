const Wishlist = require('../models/Wishlist');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const getOrCreate = async (userId) => (await Wishlist.findOne({ userId })) || new Wishlist({ userId, productIds: [] });
const payload = async (userId) => {
  const w = await Wishlist.findOne({ userId }).populate({ path: 'productIds', match: { status: 'active' } });
  return w ? w.productIds : [];
};
exports.get = asyncHandler(async (req, res) => res.json({ success: true, products: await payload(req.user._id) }));
exports.add = asyncHandler(async (req, res) => {
  if (!(await Product.exists({ _id: req.body.productId, status: 'active' }))) return res.status(404).json({ success: false, message: 'Product not found' });
  const w = await getOrCreate(req.user._id);
  if (!w.productIds.some((id) => String(id) === req.body.productId)) w.productIds.push(req.body.productId);
  await w.save();
  res.status(201).json({ success: true, products: await payload(req.user._id) });
});
exports.remove = asyncHandler(async (req, res) => {
  const w = await getOrCreate(req.user._id);
  w.productIds = w.productIds.filter((id) => String(id) !== req.params.productId);
  await w.save();
  res.json({ success: true, products: await payload(req.user._id) });
});
