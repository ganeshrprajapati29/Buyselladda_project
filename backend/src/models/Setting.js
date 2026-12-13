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
    appLinks: { android: { type: String, default: 'https://play.google.com/store/apps/details?id=com.buyselladda.app&hl=en_IN' }, ios: { type: String, default: '' } },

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
      provider: { type: String, enum: ['none', 'fast2sms', 'msg91'], default: 'none' },
      fast2smsApiKey: { type: String, default: '' },
      fast2smsSenderId: { type: String, default: '' },
      fast2smsTemplateId: { type: String, default: '' }, // DLT message/template id
      fast2smsRoute: { type: String, enum: ['dlt', 'otp'], default: 'dlt' },
      msg91AuthKey: { type: String, default: '' },
      msg91TemplateId: { type: String, default: '' },
      otpExpiryMinutes: { type: Number, default: 10 },
      status: { type: String, default: 'not_configured' },
      statusMessage: { type: String, default: '' },
    },

    // Firebase Cloud Messaging (push). Service account + app/web configs are uploaded in admin.
    firebase: {
      serviceAccount: { type: String, default: '' }, // JSON (secret)
      projectId: { type: String, default: '' },
      status: { type: String, default: 'not_configured' },
      statusMessage: { type: String, default: '' },
      checkedAt: { type: Date, default: null },
      android: {
        apiKey: { type: String, default: '' }, appId: { type: String, default: '' }, messagingSenderId: { type: String, default: '' },
        projectId: { type: String, default: '' }, storageBucket: { type: String, default: '' }, packageName: { type: String, default: '' },
        status: { type: String, default: 'not_configured' }, statusMessage: { type: String, default: '' },
      },
      web: {
        apiKey: { type: String, default: '' }, authDomain: { type: String, default: '' }, projectId: { type: String, default: '' },
        messagingSenderId: { type: String, default: '' }, appId: { type: String, default: '' }, vapidKey: { type: String, default: '' },
        status: { type: String, default: 'not_configured' }, statusMessage: { type: String, default: '' },
      },
    },

    // Google Maps
    maps: { apiKey: { type: String, default: '' }, enabled: { type: Boolean, default: false } },

    // Email (e.g. Hostinger SMTP). Several accounts; each purpose can use a different one.
    mail: {
      accounts: [{
        label: { type: String, default: '' },
        host: { type: String, default: 'smtp.hostinger.com' },
        port: { type: Number, default: 465 },
        secure: { type: Boolean, default: true },
        user: { type: String, default: '' },
        pass: { type: String, default: '' },
        fromName: { type: String, default: 'BuySellAdda' },
        status: { type: String, default: 'unchecked' },
        statusMessage: { type: String, default: '' },
        checkedAt: { type: Date, default: null },
      }],
      routing: {
        default: { type: String, default: '' }, otp: { type: String, default: '' }, transactional: { type: String, default: '' },
        support: { type: String, default: '' }, marketing: { type: String, default: '' },
      },
      events: {
        welcome: { type: Boolean, default: true }, adStatus: { type: Boolean, default: true }, orders: { type: Boolean, default: true },
        tickets: { type: Boolean, default: true }, chat: { type: Boolean, default: false }, passwordReset: { type: Boolean, default: true },
      },
    },

    // Branding (logo + in-app splash)
    branding: {
      logo: { type: String, default: '' }, // wide logo shown in headers
      icon: { type: String, default: '' }, // square icon
      splashImage: { type: String, default: '' },
      splashBg: { type: String, default: '#FFFFFF' },
      splashSeconds: { type: Number, default: 2 },
    },

    // Festival animation overlay
    festival: {
      active: { type: Boolean, default: false },
      name: { type: String, default: '' },
      effect: { type: String, enum: ['none', 'diwali', 'snow', 'confetti', 'hearts', 'holi', 'fireworks', 'balloons'], default: 'confetti' },
      message: { type: String, default: '' },
      link: { type: String, default: '' },
      startAt: { type: Date, default: null },
      endAt: { type: Date, default: null },
      web: { type: Boolean, default: true },
      app: { type: Boolean, default: true },
    },

    // SEO + site state
    seo: { title: { type: String, default: 'BuySellAdda - Buy, Sell, Connect' }, description: { type: String, default: 'Buy and sell cars, mobiles, bikes, property, jobs and more near you.' } },
    maintenanceMode: { type: Boolean, default: false },
  },
  { timestamps: true }
);

function festivalLive(f) {
  if (!f?.active || f.effect === 'none') return false;
  const now = new Date();
  if (f.startAt && f.startAt > now) return false;
  if (f.endAt && f.endAt < now) return false;
  return true;
}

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
    branding: this.branding,
    maps: { enabled: !!(this.maps?.enabled && this.maps?.apiKey), apiKey: this.maps?.enabled ? this.maps.apiKey : '' },
    otpEnabled: this.sms?.provider !== 'none',
    festival: festivalLive(this.festival) ? { name: this.festival.name, effect: this.festival.effect, message: this.festival.message, link: this.festival.link, web: this.festival.web, app: this.festival.app } : null,
    push: {
      web: this.firebase?.web?.apiKey && this.firebase?.web?.vapidKey ? { apiKey: this.firebase.web.apiKey, authDomain: this.firebase.web.authDomain, projectId: this.firebase.web.projectId, messagingSenderId: this.firebase.web.messagingSenderId, appId: this.firebase.web.appId, vapidKey: this.firebase.web.vapidKey } : null,
      android: this.firebase?.android?.apiKey && this.firebase?.android?.appId ? { apiKey: this.firebase.android.apiKey, appId: this.firebase.android.appId, messagingSenderId: this.firebase.android.messagingSenderId, projectId: this.firebase.android.projectId, storageBucket: this.firebase.android.storageBucket } : null,
    },
  };
};

module.exports = mongoose.model('Setting', settingSchema);
