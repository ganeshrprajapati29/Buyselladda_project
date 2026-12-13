const env = require('../config/env');
const { User, Category, Package, Setting, Ad, Location, Page, Faq, AdminRole } = require('../models');
const { STATES, POPULAR } = require('./locationsData');
const fs = require('fs');
const path = require('path');

const sel = (key, label, options, required = false) => ({ key, label, type: 'select', options, required });
const num = (key, label, required = false) => ({ key, label, type: 'number', required });
const txt = (key, label, required = false) => ({ key, label, type: 'text', required });

const FUEL = ['Petrol', 'Diesel', 'CNG & Hybrids', 'Electric', 'LPG'];
const TRANS = ['Manual', 'Automatic'];
const OWNERS = ['1st', '2nd', '3rd', '4th', '4+'];

const CATEGORIES = [
  { name: 'Cars', slug: 'cars', icon: 'car', fields: [txt('brand', 'Brand', true), txt('model', 'Model'), num('year', 'Year', true), sel('fuel', 'Fuel', FUEL, true), sel('transmission', 'Transmission', TRANS), num('km_driven', 'KM driven', true), sel('owners', 'No. of owners', OWNERS)] },
  {
    name: 'Properties', slug: 'properties', icon: 'home',
    children: [
      { name: 'For Sale: Houses & Apartments', slug: 'for-sale-houses-apartments' },
      { name: 'For Rent: Houses & Apartments', slug: 'for-rent-houses-apartments' },
      { name: 'Lands & Plots', slug: 'lands-plots', fields: [num('plot_area', 'Plot area (sqft)', true), sel('listed_by', 'Listed by', ['Builder', 'Dealer', 'Owner'])] },
      { name: 'For Rent: Shops & Offices', slug: 'for-rent-shops-offices' },
      { name: 'For Sale: Shops & Offices', slug: 'for-sale-shops-offices' },
      { name: 'PG & Guest Houses', slug: 'pg-guest-houses' },
    ],
    fields: [sel('type', 'Type', ['Apartments', 'Builder Floors', 'Farm Houses', 'Houses & Villas', 'Commercial']), sel('bedrooms', 'Bedrooms', ['1', '2', '3', '4', '4+']), sel('bathrooms', 'Bathrooms', ['1', '2', '3', '4', '4+']), sel('furnishing', 'Furnishing', ['Furnished', 'Semi-Furnished', 'Unfurnished']), num('super_area', 'Super built-up area (sqft)'), sel('listed_by', 'Listed by', ['Builder', 'Dealer', 'Owner'])],
  },
  {
    name: 'Mobiles', slug: 'mobiles', icon: 'smartphone',
    children: [
      { name: 'Mobile Phones', slug: 'mobile-phones', fields: [sel('brand', 'Brand', ['Apple', 'Samsung', 'Xiaomi', 'Vivo', 'Oppo', 'OnePlus', 'Realme', 'Google', 'Motorola', 'Nokia', 'Other'], true)] },
      { name: 'Tablets', slug: 'tablets', fields: [sel('brand', 'Brand', ['Apple', 'Samsung', 'Lenovo', 'Other'])] },
      { name: 'Accessories', slug: 'mobile-accessories', fields: [sel('type', 'Type', ['Mobile', 'Tablets'])] },
    ],
  },
  {
    name: 'Jobs', slug: 'jobs', icon: 'briefcase',
    fields: [sel('salary_period', 'Salary period', ['Hourly', 'Monthly', 'Weekly', 'Yearly']), sel('position_type', 'Position type', ['Contract', 'Full-time', 'Part-time', 'Temporary'])],
    children: ['Data entry & Back office', 'Sales & Marketing', 'BPO & Telecaller', 'Driver', 'Office Assistant', 'Delivery & Collection', 'Teacher', 'Cook', 'Receptionist & Front office', 'Operator & Technician', 'IT Engineer & Developer', 'Hotel & Travel Executive', 'Accountant', 'Designer', 'Other Jobs'].map((n) => ({ name: n })),
  },
  {
    name: 'Bikes', slug: 'bikes', icon: 'bike',
    children: [
      { name: 'Motorcycles', slug: 'motorcycles', fields: [txt('brand', 'Brand', true), num('year', 'Year', true), num('km_driven', 'KM driven', true)] },
      { name: 'Scooters', slug: 'scooters', fields: [txt('brand', 'Brand', true), num('year', 'Year', true), num('km_driven', 'KM driven', true)] },
      { name: 'Spare Parts', slug: 'bike-spare-parts' },
      { name: 'Bicycles', slug: 'bicycles', fields: [txt('brand', 'Brand')] },
    ],
  },
  {
    name: 'Electronics & Appliances', slug: 'electronics-appliances', icon: 'tv',
    children: ['TVs, Video - Audio', 'Kitchen & Other Appliances', 'Computers & Laptops', 'Cameras & Lenses', 'Games & Entertainment', 'Fridges', 'Computer Accessories', 'Hard Disks, Printers & Monitors', 'ACs', 'Washing Machines'].map((n) => ({ name: n })),
  },
  {
    name: 'Commercial Vehicles & Spares', slug: 'commercial-vehicles-spares', icon: 'truck',
    children: [
      { name: 'Commercial & Other Vehicles', slug: 'commercial-other-vehicles', fields: [num('year', 'Year'), num('km_driven', 'KM driven')] },
      { name: 'Spare Parts', slug: 'commercial-spare-parts' },
    ],
  },
  { name: 'Furniture', slug: 'furniture', icon: 'sofa', children: ['Sofa & Dining', 'Beds & Wardrobes', 'Home Decor & Garden', 'Kids Furniture', 'Other Household Items'].map((n) => ({ name: n })) },
  { name: 'Fashion', slug: 'fashion', icon: 'shirt', children: ['Men', 'Women', 'Kids'].map((n) => ({ name: n, slug: `fashion-${n.toLowerCase()}` })) },
  { name: 'Books, Sports & Hobbies', slug: 'books-sports-hobbies', icon: 'book', children: ['Books', 'Gym & Fitness', 'Musical Instruments', 'Sports Equipment', 'Other Hobbies'].map((n) => ({ name: n })) },
  { name: 'Pets', slug: 'pets', icon: 'dog', children: ['Fishes & Aquarium', 'Pet Food & Accessories', 'Dogs', 'Other Pets'].map((n) => ({ name: n })) },
  { name: 'Services', slug: 'services', icon: 'wrench', children: ['Education & Classes', 'Tours & Travels', 'Electronics Repair & Services', 'Health & Beauty', 'Home Renovation & Repair', 'Cleaning & Pest Control', 'Legal & Documentation Services', 'Packers & Movers', 'Other Services'].map((n) => ({ name: n })) },
];

const slug = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

async function seedCategories() {
  let order = 0;
  for (const c of CATEGORIES) {
    const root = await Category.create({ name: c.name, slug: c.slug, icon: c.icon, fields: c.fields || [], order: order++ });
    let o = 0;
    for (const ch of c.children || []) {
      let s = ch.slug || slug(ch.name);
      if (await Category.exists({ slug: s })) s = `${c.slug}-${s}`;
      await Category.create({ name: ch.name, slug: s, parent: root._id, fields: ch.fields || [], order: o++ });
    }
  }
}

// Idempotent: creates admin, settings, categories and packages only if missing
async function ensureBaseData() {
  await Setting.get();
  if (!(await User.exists({ role: 'admin' }))) {
    await User.create({ name: 'Admin', email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD, role: 'admin', isVerified: true });
    console.log(`Admin created: ${env.ADMIN_EMAIL}`);
  }
  if (!(await Category.exists({}))) {
    await seedCategories();
    console.log('Default categories created');
  }
  await ensurePackages();
  await ensureContent();
  const st = await Setting.get();
  // OTP SMS from server .env (FAST2SMS_API_KEY etc.) when not yet configured in admin
  if (process.env.FAST2SMS_API_KEY && (st.sms?.provider === 'none' || !st.sms?.fast2smsApiKey)) {
    st.sms.provider = 'fast2sms';
    st.sms.fast2smsApiKey = process.env.FAST2SMS_API_KEY.trim();
    st.sms.fast2smsSenderId = (process.env.FAST2SMS_SENDER_ID || '').trim();
    st.sms.fast2smsTemplateId = (process.env.FAST2SMS_TEMPLATE_ID || '').trim();
    st.sms.fast2smsRoute = process.env.FAST2SMS_ROUTE === 'otp' ? 'otp' : 'dlt';
    const { checkSms } = require('./sms');
    const r = await checkSms(st).catch(() => ({ status: 'unchecked', message: '' }));
    st.sms.status = r.status; st.sms.statusMessage = r.message;
    await st.save();
    console.log(`OTP SMS: Fast2SMS configured from .env (${r.status}${r.message ? ' - ' + r.message : ''})`);
  }
  if (!st.appLinks?.android) { st.appLinks = { ...(st.appLinks?.toObject?.() || {}), android: 'https://play.google.com/store/apps/details?id=com.buyselladda.app&hl=en_IN' }; await st.save(); }
}

const PACKAGES = [
  { name: 'Featured 7 days', type: 'featured', price: 99, mrp: 149, durationDays: 7, order: 1, badge: '', features: ['Top of search results', 'FEATURED tag on your ad', 'Up to 7x more views'], description: 'Reach more buyers for a week' },
  { name: 'Featured 15 days', type: 'featured', price: 179, mrp: 299, durationDays: 15, order: 2, isPopular: true, badge: 'Most popular', features: ['Top of search results', 'FEATURED tag on your ad', 'Up to 10x more views'], description: 'Best value to sell faster' },
  { name: 'Featured 30 days', type: 'featured', price: 299, mrp: 499, durationDays: 30, order: 3, features: ['Top of search results for a month', 'FEATURED tag on your ad', 'Maximum reach'], description: 'Maximum visibility' },
  { name: 'Boost to Top', type: 'boost', price: 49, mrp: 79, durationDays: 1, boostCount: 1, order: 4, features: ['Ad moves to the top of the list now', 'Looks freshly posted'], description: 'Instant refresh of your ad' },
  { name: 'Boost x5 (every day)', type: 'boost', price: 179, mrp: 249, durationDays: 5, boostCount: 5, boostEveryDays: 1, order: 5, features: ['Auto boost every day for 5 days', 'Stays on top of fresh ads'], description: 'Daily automatic boost' },
  { name: 'Sell Faster Bundle', type: 'bundle', price: 249, mrp: 399, durationDays: 7, boostCount: 3, boostEveryDays: 2, order: 6, isPopular: true, badge: 'Best deal', features: ['Featured for 7 days', '3 auto boosts', 'Highest chance to sell'], description: 'Featured + Boost together' },
  { name: '5 Extra Ads', type: 'ad_slots', price: 199, mrp: 299, durationDays: 30, adSlots: 5, order: 7, features: ['Post 5 more ads in any category', 'Valid for 30 days'], description: 'For individual sellers' },
  { name: 'Business Pack - 20 Ads', type: 'ad_slots', price: 599, mrp: 999, durationDays: 30, adSlots: 20, order: 8, badge: 'For dealers', features: ['Post 20 more ads', 'Valid for 30 days', 'Ideal for dealers & shops'], description: 'For dealers and businesses' },
];

async function ensurePackages() {
  // v1 packages had no type: mark them featured
  await Package.updateMany({ type: { $exists: false } }, { type: 'featured' });
  if (await Package.exists({ type: { $in: ['boost', 'ad_slots', 'bundle'] } })) return;
  await Package.deleteMany({ name: { $in: ['Featured 7 days', 'Featured 15 days', 'Featured 30 days'] } });
  await Package.insertMany(PACKAGES);
}

const PAGES = [
  ['about', 'About BuySellAdda', 'BuySellAdda is India’s friendly marketplace to buy and sell cars, bikes, mobiles, electronics, furniture, property, jobs and services in your own city.\n\nOur promise is simple: Har Deal, Ek Nayi Shuruaat. We make buying and selling quick, simple and safe for everyone.'],
  ['safety', 'Safety tips', 'Always meet the buyer or seller in a safe, public place, preferably during the day.\n\nInspect the product carefully before paying. Never pay in advance for an item you have not seen.\n\nNever share OTPs, UPI PINs, bank or card details with anyone. BuySellAdda will never ask for them.\n\nBe careful with offers that look too good to be true. Report suspicious ads and users with the Report button.'],
  ['contact', 'Contact us', 'For help with your account, ads or payments, raise a ticket from Help & Support in your account or email support@buyselladda.com.\n\nWe usually reply within 24 hours.'],
  ['terms', 'Terms of use', 'By using BuySellAdda you agree to post only genuine items that you are legally allowed to sell.\n\nProhibited items, misleading ads and spam will be removed and the account may be suspended.\n\nBuySellAdda is a platform connecting buyers and sellers and is not a party to any transaction between users.\n\nPaid packages are non-refundable once applied to an ad, except where required by law.'],
  ['privacy', 'Privacy policy', 'We collect the information you give us (name, phone, email, ads and chats) to run the service.\n\nYour phone number is only shown to logged-in users when you allow it in your settings.\n\nPayments are processed securely by our payment partner; we never store your card details.\n\nWe never sell your personal data. You can request deletion of your account at any time by contacting support.'],
  ['refund-policy', 'Refund policy', 'If a payment was deducted but the package was not applied, it is refunded automatically within 5-7 working days.\n\nFor any payment issue raise a ticket under Help & Support with your order number.'],
];
const FAQS = [
  ['Selling', 'How do I post an ad?', 'Tap SELL, choose a category, add details, photos, price and location, then press Post now. Your ad goes live in minutes.'],
  ['Selling', 'How many ads can I post for free?', 'You can post a limited number of free ads in each category every 30 days. Need more? Buy an Extra Ads or Business pack.'],
  ['Selling', 'How do I sell faster?', 'Use Featured to show your ad at the top with a FEATURED tag, or Boost to Top to move it up like a fresh ad.'],
  ['Selling', 'How do I mark my item as sold?', 'Open My Ads, find the ad and choose Mark as sold.'],
  ['Buying', 'How do I contact a seller?', 'Open the ad and tap Chat. You can also make an offer from the chat.'],
  ['Buying', 'Is it safe to pay in advance?', 'No. Always meet the seller, check the item and then pay. Never share OTPs or UPI PINs.'],
  ['Payments', 'Which payment methods are supported?', 'UPI, debit and credit cards, net banking and wallets through our secure payment partner.'],
  ['Payments', 'Where can I see my invoices?', 'Go to Account > Orders & Billing. Every paid order has a downloadable invoice.'],
  ['Account', 'How do I delete my account?', 'Raise a ticket under Help & Support and our team will delete your account and data.'],
];

async function ensureContent() {
  if (!(await Location.exists({}))) {
    const docs = [];
    for (const [state, cities] of Object.entries(STATES)) for (const city of cities) docs.push({ state, city, isPopular: POPULAR.includes(city) });
    await Location.insertMany(docs, { ordered: false }).catch(() => {});
  }
  for (const [slug, title, content] of PAGES) {
    if (!(await Page.exists({ slug }))) await Page.create({ slug, title, content });
  }
  if (!(await Faq.exists({}))) await Faq.insertMany(FAQS.map(([group, question, answer], order) => ({ group, question, answer, order })));
  if (!(await AdminRole.exists({}))) {
    await AdminRole.insertMany([
      { name: 'Moderator', description: 'Reviews ads and reports', permissions: ['dashboard', 'ads', 'reports', 'keywords'] },
      { name: 'Support', description: 'Handles tickets and users', permissions: ['dashboard', 'tickets', 'users', 'notifications'] },
      { name: 'Finance', description: 'Orders, packages and payments', permissions: ['dashboard', 'orders', 'packages', 'payments'] },
      { name: 'Content Manager', description: 'Banners, pages, FAQs, categories', permissions: ['dashboard', 'banners', 'pages', 'faqs', 'categories', 'locations'] },
    ]);
  }
  await ensureCategoryImages();
  await ensureCategoryIcons();
  // migration: ads created before "Boost to top" existed
  await Ad.updateMany({ bumpedAt: { $exists: false } }, [{ $set: { bumpedAt: '$createdAt' } }], { updatePipeline: true });
}

const CATEGORY_IMAGES = {
  cars: 'swift', properties: 'flat', mobiles: 'iphone', jobs: 'catjobs', bikes: 'enfield', 'electronics-appliances': 'macbook',
  'commercial-vehicles-spares': 'truck', furniture: 'sofa', fashion: 'catfashion', 'books-sports-hobbies': 'books', pets: 'labrador', services: 'catservices',
};

// Real photos for the main categories (only when admin has not set one)
async function ensureCategoryImages() {
  const src = path.join(__dirname, '..', '..', 'seed', 'images');
  const dest = path.join(__dirname, '..', '..', 'uploads');
  for (const [slug, key] of Object.entries(CATEGORY_IMAGES)) {
    const file = path.join(src, `${key}-1.jpg`);
    if (!fs.existsSync(file)) continue;
    const cat = await Category.findOne({ slug, parent: null });
    if (!cat || cat.image) continue;
    fs.mkdirSync(dest, { recursive: true });
    fs.copyFileSync(file, path.join(dest, `cat-${slug}.jpg`));
    cat.image = `/uploads/cat-${slug}.jpg`;
    await cat.save();
  }
}

// 3D icons (OLX style tiles) for the main categories, only when admin has not set one
async function ensureCategoryIcons() {
  const src = path.join(__dirname, '..', '..', 'seed', 'icons');
  const dest = path.join(__dirname, '..', '..', 'uploads');
  if (!fs.existsSync(src)) return;
  const cats = await Category.find({ parent: null, $or: [{ iconImage: '' }, { iconImage: { $exists: false } }] });
  for (const cat of cats) {
    const file = path.join(src, `${cat.slug}.png`);
    if (!fs.existsSync(file)) continue;
    fs.mkdirSync(dest, { recursive: true });
    fs.copyFileSync(file, path.join(dest, `caticon-${cat.slug}.png`));
    cat.iconImage = `/uploads/caticon-${cat.slug}.png`;
    await cat.save();
  }
}

module.exports = { ensureBaseData, PACKAGES };
