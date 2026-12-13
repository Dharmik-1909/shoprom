const Product = require('../models/Product');
const Collection = require('../models/Collection');
const asyncHandler = require('../utils/asyncHandler');

const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const num = (v, d) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
const SORTS = {
  newest: { createdAt: -1 }, 'price-asc': { effectivePrice: 1 }, 'price-desc': { effectivePrice: -1 },
  popularity: { sold: -1, views: -1 }, views: { views: -1 },
};

async function buildFilter(q, adminView = false) {
  const f = {};
  if (!adminView) f.status = 'active';
  else if (['active', 'draft'].includes(q.status)) f.status = q.status;
  if (q.collection) {
    const c = await Collection.findOne({ slug: String(q.collection), ...(adminView ? {} : { isActive: true }) });
    f.collectionId = c ? c._id : { $in: [] };
  }
  if (q.search) { const r = new RegExp(esc(String(q.search).slice(0, 60)), 'i'); f.$or = [{ name: r }, { sku: r }]; }
  const min = num(q.minPrice, null), max = num(q.maxPrice, null);
  if (min !== null || max !== null) f.effectivePrice = { ...(min !== null && { $gte: min }), ...(max !== null && { $lte: max }) };
  if (q.availability === 'in') f.stock = { $gt: 0 };
  if (q.availability === 'out') f.stock = { $lte: 0 };
  if (q.featured === 'true') f.featured = true;
  if (q.sale === 'true') f.$expr = { $lt: ['$effectivePrice', '$price'] };
  return f;
}
async function runList(q, adminView = false) {
  const filter = await buildFilter(q, adminView);
  const page = Math.max(1, Math.floor(num(q.page, 1)));
  const limit = Math.min(48, Math.max(1, Math.floor(num(q.limit, 12))));
  const [products, total] = await Promise.all([
    Product.find(filter).sort(SORTS[q.sort] || SORTS.newest).skip((page - 1) * limit).limit(limit).populate('collectionId', 'name slug'),
    Product.countDocuments(filter),
  ]);
  return { products, page, pages: Math.max(1, Math.ceil(total / limit)), total };
}
exports.runList = runList;

exports.list = asyncHandler(async (req, res) => res.json({ success: true, ...(await runList(req.query)) }));
exports.adminList = asyncHandler(async (req, res) => res.json({ success: true, ...(await runList(req.query, true)) }));
exports.featured = asyncHandler(async (req, res) =>
  res.json({ success: true, products: await Product.find({ status: 'active', featured: true }).sort({ createdAt: -1 }).limit(12) }));

exports.home = asyncHandler(async (req, res) => {
  const base = { status: 'active' }, sale = { ...base, $expr: { $lt: ['$effectivePrice', '$price'] } };
  const q = (f, s, n = 8) => Product.find(f).sort(s).limit(n);
  const [featured, bestSellers, deals, mostViewed, onSale, recent] = await Promise.all([
    q({ ...base, featured: true }, { createdAt: -1 }), q(base, { sold: -1 }), q(sale, { createdAt: -1 }),
    q(base, { views: -1 }), q(sale, { effectivePrice: 1 }), q(base, { createdAt: -1 }),
  ]);
  res.json({ success: true, featured, bestSellers, deals, mostViewed, sale: onSale, recent });
});

exports.getOne = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const cond = /^[a-f\d]{24}$/i.test(idOrSlug) ? { _id: idOrSlug } : { slug: idOrSlug };
  const product = await Product.findOneAndUpdate({ ...cond, status: 'active' }, { $inc: { views: 1 } }, { new: true }).populate('collectionId', 'name slug');
  if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
  const related = await Product.find({ status: 'active', collectionId: product.collectionId._id, _id: { $ne: product._id } }).limit(4);
  res.json({ success: true, product, related });
});
exports.adminGetOne = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
  res.json({ success: true, product });
});

const FIELDS = ['name', 'description', 'price', 'salePrice', 'images', 'collectionId', 'sku', 'stock', 'variants', 'status', 'featured'];
const pick = (b) => FIELDS.reduce((o, k) => (b[k] !== undefined ? { ...o, [k]: b[k] } : o), {});

exports.create = asyncHandler(async (req, res) => {
  const data = pick(req.body);
  if (!(await Collection.exists({ _id: data.collectionId }))) return res.status(400).json({ success: false, message: 'Collection not found' });
  if (data.salePrice === '' || data.salePrice === 0) data.salePrice = null;
  res.status(201).json({ success: true, product: await Product.create(data) });
});
exports.update = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
  const data = pick(req.body);
  if (data.salePrice === '' || data.salePrice === 0) data.salePrice = null;
  if (data.collectionId && !(await Collection.exists({ _id: data.collectionId }))) return res.status(400).json({ success: false, message: 'Collection not found' });
  product.set(data);
  await product.save();
  res.json({ success: true, product });
});
exports.remove = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
  res.json({ success: true, message: 'Product deleted' });
});
