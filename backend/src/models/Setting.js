const mongoose = require('mongoose');

// Singleton document holding site-wide settings editable from the admin panel
const settingSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'site', unique: true },
    siteName: { type: String, default: 'Buyselladda' },
    autoApproveAds: { type: Boolean, default: true },
    adExpiryDays: { type: Number, default: 30 },
    maxImagesPerAd: { type: Number, default: 12 },
    supportEmail: { type: String, default: 'support@buyselladda.com' },
    supportPhone: { type: String, default: '' },
  },
  { timestamps: true }
);

settingSchema.statics.get = async function () {
  let s = await this.findOne({ key: 'site' });
  if (!s) s = await this.create({ key: 'site' });
  return s;
};

module.exports = mongoose.model('Setting', settingSchema);
