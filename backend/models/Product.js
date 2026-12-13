const mongoose = require('mongoose');
const slugify = require('../utils/slugify');
const variantSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 0 },
  stock: { type: Number, default: 0, min: 0, validate: Number.isInteger },
}, { _id: false });
const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, unique: true, index: true },
  description: { type: String, default: '' },
  price: { type: Number, default: 0, min: 0 },
  salePrice: { type: Number, min: 0, default: null },
  effectivePrice: { type: Number, default: 0, index: true },
  images: [{ url: String, publicId: { type: String, default: '' }, _id: false }],
  collectionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Collection', required: true, index: true },
  sku: { type: String, required: true, unique: true, trim: true, uppercase: true },
  stock: { type: Number, default: 0, min: 0, validate: Number.isInteger },
  variants: [variantSchema],
  status: { type: String, enum: ['active', 'draft'], default: 'active', index: true },
  featured: { type: Boolean, default: false },
  views: { type: Number, default: 0 },
  sold: { type: Number, default: 0 },
}, { timestamps: true });

schema.pre('validate', async function (next) {
  if (this.variants.length) {
    const prices = this.variants.map((v) => v.price);
    this.price = Math.min(...prices);
    this.salePrice = null;
    this.stock = this.variants.reduce((s, v) => s + v.stock, 0);
    this.effectivePrice = this.price;
  } else {
    if (this.salePrice != null && this.salePrice >= this.price) this.invalidate('salePrice', 'Sale price must be lower than price');
    this.effectivePrice = this.salePrice > 0 ? this.salePrice : this.price;
  }
  if (!this.slug || this.isModified('name') && this.isNew) {
    let base = slugify(this.name), slug = base, n = 1;
    while (await this.constructor.exists({ slug, _id: { $ne: this._id } })) slug = `${base}-${++n}`;
    this.slug = slug;
  }
  next();
});
schema.index({ name: 1 });
module.exports = mongoose.model('Product', schema);
