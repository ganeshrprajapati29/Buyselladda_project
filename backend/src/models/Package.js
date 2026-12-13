const mongoose = require('mongoose');

/*
 * Premium packages sold to users (like OLX "Sell faster" / "Business packages"):
 *  featured  - ad shown on top with a FEATURED badge for durationDays
 *  boost     - ad bumped to the top of listings (boostCount times, once every boostEveryDays)
 *  ad_slots  - extra ads a user can post beyond the free limit (adSlots, valid durationDays)
 *  bundle    - featured + boost together
 */
const packageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    type: { type: String, enum: ['featured', 'boost', 'ad_slots', 'bundle'], default: 'featured' },
    price: { type: Number, required: true, min: 0 },
    mrp: { type: Number, default: 0 },
    durationDays: { type: Number, default: 7, min: 1 },
    boostCount: { type: Number, default: 0, min: 0 },
    boostEveryDays: { type: Number, default: 1, min: 1 },
    adSlots: { type: Number, default: 0, min: 0 },
    categories: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }], // empty = all categories
    features: [String],
    badge: { type: String, default: '' },
    isPopular: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Package', packageSchema);
