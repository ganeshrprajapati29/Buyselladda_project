const mongoose = require('mongoose');

// Banners + sponsored ad slots shown on website and app. Fully controlled from admin.
const PLACEMENTS = ['home_hero', 'home_middle', 'home_bottom', 'listing_top', 'ad_detail', 'popup'];

const bannerSchema = new mongoose.Schema(
  {
    title: { type: String, default: '' },
    subtitle: { type: String, default: '' },
    buttonText: { type: String, default: '' },
    image: { type: String, required: true }, // desktop / wide image
    mobileImage: { type: String, default: '' }, // optional image for phones & app
    link: { type: String, default: '' }, // /category/cars, /item/<id>, https://...
    placement: { type: String, enum: PLACEMENTS, default: 'home_hero', index: true },
    platform: { type: String, enum: ['both', 'web', 'app'], default: 'both' },
    animation: { type: String, enum: ['slide', 'fade', 'zoom', 'kenburns'], default: 'slide' },
    isSponsored: { type: Boolean, default: false },
    startAt: { type: Date, default: null },
    endAt: { type: Date, default: null },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    clicks: { type: Number, default: 0 },
    impressions: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const Banner = mongoose.model('Banner', bannerSchema);
Banner.PLACEMENTS = PLACEMENTS;
module.exports = Banner;
