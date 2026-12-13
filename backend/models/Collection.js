const mongoose = require('mongoose');
const slugify = require('../utils/slugify');
const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, unique: true, trim: true },
  description: { type: String, default: '' },
  image: { url: { type: String, default: '' }, publicId: { type: String, default: '' } },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });
schema.pre('validate', function (next) { if (!this.slug && this.name) this.slug = slugify(this.name); else if (this.slug) this.slug = slugify(this.slug); next(); });
module.exports = mongoose.model('Collection', schema);
