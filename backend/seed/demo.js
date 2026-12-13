/*
 * Demo data for BuySellAdda: `npm run seed`
 * Safe to run many times. It only touches demo accounts (demo@buyselladda.com and *@demo.buyselladda.com):
 * their old ads/chats are replaced with fresh demo content. Real users' data is never changed.
 */
const fs = require('fs');
const path = require('path');
const env = require('../src/config/env');
const { User, Category, Ad, Banner, Conversation, Message, Report, Package, Order, Page } = require('../src/models');
const { ensureBaseData } = require('../src/utils/seed');
const { fetchPhotos } = require('./photos');
const { UPLOAD_DIR } = require('../src/middleware/upload');

const IMG_DIR = path.join(__dirname, 'images');
const DAY = 864e5;

const SELLERS = [
  { name: 'Rahul Sharma', email: 'demo@buyselladda.com', phone: '9876543210', city: 'Mumbai', state: 'Maharashtra', about: 'Car enthusiast. Genuine buyers only.' },
  { name: 'Priya Verma', email: 'priya@demo.buyselladda.com', phone: '9811122233', city: 'Delhi', state: 'Delhi', about: 'Selling gadgets I no longer use.' },
  { name: 'Arjun Reddy', email: 'arjun@demo.buyselladda.com', phone: '9849012345', city: 'Hyderabad', state: 'Telangana', about: 'Bike lover. All papers clear.' },
  { name: 'Sneha Patel', email: 'sneha@demo.buyselladda.com', phone: '9825098250', city: 'Ahmedabad', state: 'Gujarat', about: 'Home decor and furniture.' },
  { name: 'Vikram Singh', email: 'vikram@demo.buyselladda.com', phone: '9414094140', city: 'Jaipur', state: 'Rajasthan', about: 'Property dealer since 2010.' },
  { name: 'Ananya Iyer', email: 'ananya@demo.buyselladda.com', phone: '9845098450', city: 'Bengaluru', state: 'Karnataka', about: 'Techie, moving abroad - everything must go!' },
  { name: 'Mohit Gupta', email: 'mohit@demo.buyselladda.com', phone: '9839098390', city: 'Lucknow', state: 'Uttar Pradesh', about: 'Hiring and services in Lucknow.' },
];

// Listings live in seed/products.json (key = image prefix in seed/images)
const PRODUCTS = require('./products.json');

const LOCALITY = { Mumbai: 'Andheri West', Delhi: 'Laxmi Nagar', Hyderabad: 'Gachibowli', Ahmedabad: 'Satellite', Jaipur: 'Malviya Nagar', Bengaluru: 'Koramangala', Lucknow: 'Gomti Nagar' };

const DESC = {
  cars: 'Well maintained, all services done at authorised service centre. Insurance valid, no accident history. Genuine buyers can call or chat for a test drive.',
  bikes: 'Excellent condition, all documents clear. Regular servicing, new tyres. Test ride available on request.',
  mobiles: 'No scratches, battery health excellent. Original charger and box included. Bill available.',
  properties: 'Prime location with 24x7 water, power backup and security. Close to schools, hospitals and market. Site visit any day.',
  'electronics-appliances': 'Working perfectly, lightly used. Selling because of relocation. Can demo before buying.',
  furniture: 'Solid build, very good condition. Pickup from my place, can help with loading.',
  'books-sports-hobbies': 'Very good condition. Genuine reason for selling.',
  pets: 'Healthy and active, vaccination record available. Only to loving homes.',
  'commercial-vehicles-spares': 'All papers clear, fitness and permit valid. Ready for work.',
  fashion: 'Original product, worn only a few times. Pickup or courier available.',
  jobs: 'Immediate joining. Freshers with good communication can also apply. Chat with us to schedule an interview.',
  services: 'Trusted and verified professionals. Affordable charges, call or chat for a free quote.',
};

const ICON_PATH = {
  jobs: '<rect x="270" y="180" width="260" height="190" rx="22" fill="none" stroke="#fff" stroke-width="22"/><path d="M340 180v-30h120v30" fill="none" stroke="#fff" stroke-width="22"/>',
  services: '<circle cx="400" cy="270" r="95" fill="none" stroke="#fff" stroke-width="22"/><path d="M400 210v60l40 30" fill="none" stroke="#fff" stroke-width="22" stroke-linecap="round"/>',
};

function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

// Branded SVG cover for ads without a photo (jobs, services)
function svgCover(file, title, cat) {
  const words = title.split(' ');
  const lines = [''];
  for (const w of words) {
    if ((lines[lines.length - 1] + ' ' + w).trim().length > 26) lines.push(w);
    else lines[lines.length - 1] = (lines[lines.length - 1] + ' ' + w).trim();
  }
  const text = lines.slice(0, 3).map((l, i) => `<text x="400" y="${440 + i * 44}" text-anchor="middle" font-family="Arial,sans-serif" font-size="36" font-weight="700" fill="#fff">${esc(l)}</text>`).join('');
  fs.writeFileSync(path.join(UPLOAD_DIR, file), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0047b8"/><stop offset="1" stop-color="#0057e0"/></linearGradient></defs><rect width="800" height="600" fill="url(#g)"/><circle cx="720" cy="70" r="120" fill="#ff8201" opacity=".35"/><circle cx="70" cy="560" r="110" fill="#0f9d32" opacity=".35"/>${ICON_PATH[cat] || ''}${text}</svg>`);
  return `/uploads/${file}`;
}

const localImages = (key) => (fs.existsSync(IMG_DIR) ? fs.readdirSync(IMG_DIR).filter((f) => f.startsWith(`${key}-`) && f.endsWith('.jpg')).sort() : []);

// Photo priority: bundled real photo > photo downloaded on this server > branded cover
function copyImages(key) {
  if (!key) return [];
  const local = localImages(key);
  if (local.length) {
    return local.map((f) => {
      const dest = `seed-${f}`;
      fs.copyFileSync(path.join(IMG_DIR, f), path.join(UPLOAD_DIR, dest));
      return `/uploads/${dest}`;
    });
  }
  const web = fs.readdirSync(UPLOAD_DIR).filter((f) => f.startsWith(`seed-web-${key}-`)).sort();
  if (web.length) return web.map((f) => `/uploads/${f}`);
  const cover = path.join(IMG_DIR, 'covers', `${key}.jpg`);
  if (fs.existsSync(cover)) {
    fs.copyFileSync(cover, path.join(UPLOAD_DIR, `seed-cover-${key}.jpg`));
    return [`/uploads/seed-cover-${key}.jpg`];
  }
  return [];
}

async function updateCredits(newCredits) {
  const file = path.join(UPLOAD_DIR, 'seed-credits.txt');
  const old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean) : [];
  const bundled = fs.existsSync(path.join(IMG_DIR, 'CREDITS.txt')) ? fs.readFileSync(path.join(IMG_DIR, 'CREDITS.txt'), 'utf8').split('\n').filter((l) => /\.jpg:/.test(l)) : [];
  const all = [...new Set([...old, ...newCredits])];
  fs.writeFileSync(file, all.join('\n') + '\n');
  const lines = [...bundled.map((l) => `seed-${l}`), ...all];
  const content = 'Demo listing photos are from Wikimedia Commons and are used under their free licences. Thank you to the photographers:\n\n' + lines.map((l) => l.replace(/^[^:]+:\s*/, '')).join('\n\n');
  await Page.findOneAndUpdate({ slug: 'photo-credits' }, { slug: 'photo-credits', title: 'Photo credits', content, showInFooter: false, isPublished: true }, { upsert: true });
}

async function run() {
  await ensureBaseData();
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const credits = process.env.SEED_NO_DOWNLOAD === 'true' ? [] : await fetchPhotos(PRODUCTS, UPLOAD_DIR, (k) => localImages(k).length > 0);
  await updateCredits(credits);

  const users = [];
  for (const s of SELLERS) {
    let u = await User.findOne({ email: s.email });
    if (!u) u = await User.findOne({ phone: s.phone });
    if (!u) u = new User({ email: s.email, phone: s.phone, password: 'Demo@123' });
    Object.assign(u, { name: s.name, about: s.about, isVerified: true, location: { city: s.city, state: s.state } });
    await u.save();
    users.push(u);
  }
  const ids = users.map((u) => u._id);

  // Remove previous demo content of demo accounts only
  const oldAds = await Ad.find({ seller: { $in: ids } }).select('_id');
  const oldConvs = await Conversation.find({ $or: [{ seller: { $in: ids } }, { ad: { $in: oldAds.map((a) => a._id) } }] }).select('_id');
  await Promise.all([
    Message.deleteMany({ conversation: { $in: oldConvs.map((c) => c._id) } }),
    Conversation.deleteMany({ _id: { $in: oldConvs.map((c) => c._id) } }),
    Report.deleteMany({ ad: { $in: oldAds.map((a) => a._id) } }),
    Order.deleteMany({ ad: { $in: oldAds.map((a) => a._id) }, note: 'demo' }),
    User.updateMany({}, { $pull: { favorites: { $in: oldAds.map((a) => a._id) } } }),
  ]);
  await Ad.deleteMany({ seller: { $in: ids } });

  const cats = await Category.find().lean();
  const bySlug = Object.fromEntries(cats.map((c) => [c.slug, c]));
  const created = [];
  let n = 0;
  for (const pr of PRODUCTS) {
    const { s: si, c: cSlug, sub: sSlug, key, t: title, p: price, cond: condition = '', a: attributes = {}, f: featured = false } = pr;
    const cat = bySlug[cSlug];
    const sub = sSlug ? bySlug[sSlug] : null;
    if (!cat || (sSlug && !sub)) { console.warn('skip (category missing):', title); continue; }
    const seller = users[si];
    let images = copyImages(key);
    if (!images.length) images = [svgCover(`seed-cover-${n}.svg`, title, cSlug)];
    const age = (n * 7) % 25;
    const createdAt = new Date(Date.now() - age * DAY - n * 3600e3);
    const ad = await Ad.create({
      title, price, condition, attributes, images,
      description: pr.d || `${title}.\n\n${DESC[cSlug] || 'Contact for more details.'}`,
      category: cat._id, subcategory: sub?._id || null,
      location: { city: SELLERS[si].city, state: SELLERS[si].state, locality: LOCALITY[SELLERS[si].city] || '' },
      seller: seller._id, status: 'active', negotiable: true, isUrgent: n % 9 === 4,
      isFeatured: featured, featuredUntil: featured ? new Date(Date.now() + 15 * DAY) : null,
      views: 20 + ((n * 37) % 400), favoritesCount: (n * 3) % 17,
      createdAt, updatedAt: createdAt, bumpedAt: createdAt, expiresAt: new Date(createdAt.getTime() + 60 * DAY),
    });
    created.push(ad);
    n++;
  }

  // A few conversations so chats and the admin dashboard are not empty
  const say = async (ad, buyer, lines) => {
    const conv = await Conversation.create({ ad: ad._id, buyer: buyer._id, seller: ad.seller });
    let last;
    for (const [fromBuyer, text, offer] of lines) {
      last = await Message.create({
        conversation: conv._id, sender: fromBuyer ? buyer._id : ad.seller,
        type: offer ? 'offer' : 'text', text: offer ? '' : text, offerAmount: offer || null, readAt: new Date(),
      });
    }
    await Conversation.updateOne({ _id: conv._id }, { lastMessage: lines[lines.length - 1][2] ? `Offer: ₹${lines[lines.length - 1][2].toLocaleString('en-IN')}` : lines[lines.length - 1][1], lastMessageAt: last.createdAt });
  };
  const find = (t) => created.find((a) => a.title.startsWith(t));
  if (find('Maruti Suzuki Swift')) await say(find('Maruti Suzuki Swift'), users[2], [[true, 'Is it available?'], [false, 'Yes, it is available'], [true, '', 460000], [false, 'Final 4.75 lakh, documents ready.']]);
  if (find('iPhone 14')) await say(find('iPhone 14'), users[5], [[true, 'What is the battery health?'], [false, '91%, never repaired.'], [true, 'Where can we meet?']]);
  if (find('5 seater L-shape')) await say(find('5 seater L-shape'), users[0], [[true, 'Can you share more photos?'], [false, 'Sure, sending on chat.']]);

  if (find('Labrador')) await Report.create({ ad: find('Labrador')._id, reporter: users[1]._id, reason: 'other', comment: 'Please verify the seller (demo report)' });
  const pkg = await Package.findOne({ isActive: true, type: 'featured' }).sort({ price: 1 });
  if (pkg) for (const ad of created.filter((a) => a.isFeatured).slice(0, 4)) {
    const tax = Math.round(pkg.price * 0.18);
    await Order.create({
      user: ad.seller, package: pkg._id, ad: ad._id, category: ad.category, amount: pkg.price, tax, total: pkg.price + tax,
      packageSnapshot: { name: pkg.name, type: pkg.type, durationDays: pkg.durationDays }, status: 'paid', gateway: 'test',
      paymentId: `DEMO${String(ad._id).slice(-6).toUpperCase()}`, paidAt: new Date(), applied: true, note: 'demo',
    });
  }

  // Banners & sponsored slots (replaces only banners created by this seed)
  await Banner.deleteMany({ image: /\/uploads\/seed-banner/ });
  const img = (k) => copyImages(k)[0];
  const banners = [
    { title: '', image: img('banner1'), link: '/post', placement: 'home_hero', animation: 'slide', order: 1 },
    { title: '', image: img('banner2'), link: '/category/cars', placement: 'home_hero', animation: 'kenburns', order: 2 },
    { title: '', image: img('banner3'), link: '/category/mobiles', placement: 'home_hero', animation: 'fade', order: 3 },
    { title: '', image: img('banner4'), link: '/packages', placement: 'home_middle', animation: 'zoom', order: 1 },
    { title: '', image: img('banner5'), link: '/post', placement: 'listing_top', animation: 'fade', isSponsored: true, order: 1 },
  ].filter((b) => b.image);
  if (banners.length) await Banner.insertMany(banners);

  console.log(`Demo data ready: ${users.length} sellers, ${created.length} ads, chats, orders, banners.`);
  console.log(`Demo login: ${SELLERS[0].email} / Demo@123  (other sellers use the same password)`);
  console.log(`Admin login: ${env.ADMIN_EMAIL}`);
}

module.exports = { run };

if (require.main === module) {
  const connectDB = require('../src/config/db');
  connectDB(env.MONGO_URI)
    .then(run)
    .then(() => process.exit(0))
    .catch((e) => { console.error(e); process.exit(1); });
}
