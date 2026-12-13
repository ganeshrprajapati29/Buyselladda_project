const mongoose = require('mongoose');

const locationSchema = new mongoose.Schema(
  {
    state: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    isPopular: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);
locationSchema.index({ state: 1, city: 1 }, { unique: true });

module.exports = mongoose.model('Location', locationSchema);
