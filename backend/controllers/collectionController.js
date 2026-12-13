const Collection = require('../models/Collection');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const { runList } = require('./productController');

async function withCounts(cols) {
  const counts = await Product.aggregate([{ $match: { status: 'active' } }, { $group: { _id: '$collectionId', n: { $sum: 1 } } }]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  return cols.map((c) => ({ ...c.toJSON(), productCount: map[String(c._id)] || 0 }));
}
exports.list = asyncHandler(async (req, res) =>
  res.json({ success: true, collections: await withCounts(await Collection.find({ isActive: true }).sort({ name: 1 })) }));
exports.adminList = asyncHandler(async (req, res) =>
  res.json({ success: true, collections: await withCounts(await Collection.find().sort({ name: 1 })) }));
exports.getBySlug = asyncHandler(async (req, res) => {
  const collection = await Collection.findOne({ slug: req.params.slug, isActive: true });
  if (!collection) return res.status(404).json({ success: false, message: 'Collection not found' });
  const data = await runList({ ...req.query, collection: collection.slug });
  res.json({ success: true, collection: { ...collection.toJSON(), productCount: data.total }, ...data });
});
const FIELDS = ['name', 'slug', 'description', 'image', 'isActive'];
const pick = (b) => FIELDS.reduce((o, k) => (b[k] !== undefined ? { ...o, [k]: b[k] } : o), {});
exports.create = asyncHandler(async (req, res) => res.status(201).json({ success: true, collection: await Collection.create(pick(req.body)) }));
exports.update = asyncHandler(async (req, res) => {
  const c = await Collection.findById(req.params.id);
  if (!c) return res.status(404).json({ success: false, message: 'Collection not found' });
  c.set(pick(req.body)); await c.save();
  res.json({ success: true, collection: c });
});
exports.remove = asyncHandler(async (req, res) => {
  const n = await Product.countDocuments({ collectionId: req.params.id });
  if (n) return res.status(409).json({ success: false, message: `This collection still has ${n} product(s). Move or delete them first.` });
  await Collection.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Collection deleted' });
});
