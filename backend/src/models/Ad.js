const mongoose = require('mongoose');

const adSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 5, maxlength: 90 },
    description: { type: String, required: true, trim: true, minlength: 10, maxlength: 4000 },
    price: { type: Number, required: true, min: 0 },
    negotiable: { type: Boolean, default: true },
    condition: { type: String, enum: ['new', 'used', ''], default: '' },
    images: [{ type: String }],
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    subcategory: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
    attributes: { type: Map, of: String, default: {} },
    location: {
      city: { type: String, required: true, trim: true },
      state: { type: String, default: '', trim: true },
      locality: { type: String, default: '', trim: true },
    },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: ['pending', 'active', 'rejected', 'sold', 'inactive', 'expired'],
      default: 'pending',
    },
    rejectReason: { type: String, default: '' },
    isFeatured: { type: Boolean, default: false },
    featuredUntil: { type: Date, default: null },
    bumpedAt: { type: Date, default: Date.now, index: true }, // "Boost to top" moves this to now
    boost: { remaining: { type: Number, default: 0 }, everyDays: { type: Number, default: 1 }, nextAt: { type: Date, default: null } },
    isUrgent: { type: Boolean, default: false },
    chatCount: { type: Number, default: 0 },
    views: { type: Number, default: 0 },
    favoritesCount: { type: Number, default: 0 },
    expiresAt: { type: Date, default: () => new Date(Date.now() + 30 * 24 * 3600 * 1000) },
  },
  { timestamps: true }
);

adSchema.index({ title: 'text', description: 'text' });
adSchema.index({ status: 1, createdAt: -1 });
adSchema.index({ status: 1, isFeatured: -1, bumpedAt: -1 });
adSchema.index({ category: 1, status: 1 });
adSchema.index({ 'location.city': 1 });
adSchema.index({ seller: 1 });

module.exports = mongoose.model('Ad', adSchema);
