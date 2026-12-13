const Cart = require('../models/Cart');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const { resolve, round2 } = require('../utils/pricing');

async function buildCart(userId) {
  const cart = (await Cart.findOne({ userId }).populate('items.productId')) || { items: [] };
  const items = [];
  for (const it of cart.items) {
    const p = it.productId;
    if (!p || p.status !== 'active') continue;
    const r = resolve(p, it.variant);
    if (!r) continue;
    items.push({
      _id: it._id, variant: it.variant, quantity: it.quantity, unitPrice: r.unitPrice, stock: r.stock,
      lineTotal: round2(r.unitPrice * it.quantity), available: r.stock >= it.quantity,
      product: { _id: p._id, name: p.name, slug: p.slug, sku: p.sku, image: p.images[0] ? p.images[0].url : '' },
    });
  }
  return { items, subtotal: round2(items.reduce((s, i) => s + i.lineTotal, 0)), count: items.reduce((s, i) => s + i.quantity, 0) };
}
const getOrCreate = async (userId) => (await Cart.findOne({ userId })) || new Cart({ userId, items: [] });
const qtyOf = (v) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n >= 1 && n <= 99 ? n : null; };

exports.get = asyncHandler(async (req, res) => res.json({ success: true, cart: await buildCart(req.user._id) }));

async function addOne(cart, { productId, variant = '', quantity }) {
  const qty = qtyOf(quantity);
  if (!qty) throw Object.assign(new Error('Quantity must be between 1 and 99'), { status: 400 });
  const p = await Product.findOne({ _id: productId, status: 'active' });
  if (!p) throw Object.assign(new Error('Product not available'), { status: 404 });
  const r = resolve(p, variant);
  if (!r) throw Object.assign(new Error('Please choose a valid variant'), { status: 400 });
  const existing = cart.items.find((i) => String(i.productId) === String(p._id) && i.variant === r.variant);
  const total = (existing ? existing.quantity : 0) + qty;
  if (total > r.stock) throw Object.assign(new Error(r.stock ? `Only ${r.stock} left in stock` : 'This item is out of stock'), { status: 409 });
  if (existing) existing.quantity = total; else cart.items.push({ productId: p._id, variant: r.variant, quantity: qty });
}
exports.add = asyncHandler(async (req, res) => {
  const cart = await getOrCreate(req.user._id);
  await addOne(cart, req.body);
  await cart.save();
  res.status(201).json({ success: true, cart: await buildCart(req.user._id) });
});
exports.update = asyncHandler(async (req, res) => {
  const cart = await getOrCreate(req.user._id);
  const item = cart.items.id(req.params.itemId);
  const qty = qtyOf(req.body.quantity);
  if (!item || !qty) return res.status(400).json({ success: false, message: 'Invalid cart item or quantity' });
  const p = await Product.findById(item.productId);
  const r = p && resolve(p, item.variant);
  if (!r || qty > r.stock) return res.status(409).json({ success: false, message: r && r.stock ? `Only ${r.stock} left in stock` : 'Item unavailable' });
  item.quantity = qty;
  await cart.save();
  res.json({ success: true, cart: await buildCart(req.user._id) });
});
exports.remove = asyncHandler(async (req, res) => {
  const cart = await getOrCreate(req.user._id);
  const item = cart.items.id(req.params.itemId);
  if (item) { item.deleteOne(); await cart.save(); }
  res.json({ success: true, cart: await buildCart(req.user._id) });
});
exports.merge = asyncHandler(async (req, res) => {
  const cart = await getOrCreate(req.user._id);
  for (const it of Array.isArray(req.body.items) ? req.body.items.slice(0, 50) : []) {
    try { await addOne(cart, it); } catch { /* skip invalid or unavailable guest items */ }
  }
  await cart.save();
  res.json({ success: true, cart: await buildCart(req.user._id) });
});
exports.buildCart = buildCart;
