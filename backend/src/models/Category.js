const mongoose = require('mongoose');

// Category-specific fields shown on the post-ad form and as filters
const fieldSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    type: { type: String, enum: ['text', 'number', 'select'], default: 'text' },
    options: [String],
    required: { type: Boolean, default: false },
    filterable: { type: Boolean, default: true },
  },
  { _id: false }
);

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    icon: { type: String, default: '' },
    image: { type: String, default: '' },
    iconImage: { type: String, default: '' }, // 3D style icon (transparent PNG) for category tiles & menu
    parent: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
    fields: [fieldSchema],
    order: { type: Number, default: 0 },
    freeAdLimit: { type: Number, default: null }, // overrides the global free ads per 30 days
    color: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Category', categorySchema);
