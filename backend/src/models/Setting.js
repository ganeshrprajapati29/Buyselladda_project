const mongoose = require('mongoose');

// Singleton document holding site-wide settings editable from the admin panel
const settingSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'site', unique: true },
    siteName: { type: String, default: 'BuySellAdda' },
    tagline: { type: String, default: 'Har Deal, Ek Nayi Shuruaat' },
    supportEmail: { type: String, default: 'support@buyselladda.com' },
    supportPhone: { type: String, default: '' },
    address: { type: String, default: '' },
    social: { facebook: { type: String, default: '' }, instagram: { type: String, default: '' }, twitter: { type: String, default: '' }, youtube: { type: String, default: '' } },
    appLinks: { android: { type: String, default: '' }, ios: { type: String, default: '' } },

    // Ad rules
    autoApproveAds: { type: Boolean, default: true },
    adExpiryDays: { type: Number, default: 30 },
    maxImagesPerAd: { type: Number, default: 12 },
    freeAdsPerCategory: { type: Number, default: 5 }, // free ads per category per 30 days (0 = unlimited)
    blockedKeywords: [{ type: String }],

    // Payments
    payment: {
      mode: { type: String, enum: ['test', 'razorpay'], default: 'test' },
      razorpayKeyId: { type: String, default: '' },
      razorpayKeySecret: { type: String, default: '' },
      razorpayWebhookSecret: { type: String, default: '' },
      gstPercent: { type: Number, default: 18 },
      businessName: { type: String, default: 'BuySellAdda' },
      gstin: { type: String, default: '' },
    },

    // OTP / SMS
    sms: {
      provider: { type: String, enum: ['none', 'msg91'], default: 'none' },
      msg91AuthKey: { type: String, default: '' },
      msg91TemplateId: { type: String, default: '' },
    },

    // SEO + site state
    seo: { title: { type: String, default: 'BuySellAdda - Buy, Sell, Connect' }, description: { type: String, default: 'Buy and sell cars, mobiles, bikes, property, jobs and more near you.' } },
    maintenanceMode: { type: Boolean, default: false },
  },
  { timestamps: true }
);

settingSchema.statics.get = async function () {
  let s = await this.findOne({ key: 'site' });
  if (!s) s = await this.create({ key: 'site' });
  return s;
};

// Settings safe to expose publicly
settingSchema.methods.toPublic = function () {
  return {
    siteName: this.siteName, tagline: this.tagline, supportEmail: this.supportEmail, supportPhone: this.supportPhone,
    address: this.address, social: this.social, appLinks: this.appLinks, maxImagesPerAd: this.maxImagesPerAd,
    freeAdsPerCategory: this.freeAdsPerCategory, seo: this.seo, maintenanceMode: this.maintenanceMode,
    payment: { mode: this.payment.mode, razorpayKeyId: this.payment.mode === 'razorpay' ? this.payment.razorpayKeyId : '', gstPercent: this.payment.gstPercent },
  };
};

module.exports = mongoose.model('Setting', settingSchema);
