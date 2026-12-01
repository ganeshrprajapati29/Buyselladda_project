/*
 * Demo data for BuySellAdda: `npm run seed`
 * Safe to run many times. It only touches demo accounts (demo@buyselladda.com and *@demo.buyselladda.com):
 * their old ads/chats are replaced with fresh demo content. Real users' data is never changed.
 */
const fs = require('fs');
const path = require('path');
const env = require('../src/config/env');
const { User, Category, Ad, Banner, Conversation, Message, Report, Package, Transaction } = require('../src/models');
const { ensureBaseData } = require('../src/utils/seed');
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

// [seller#, category, subcategory, image key, title, price, condition, attributes, featured, description]
const ADS = [
  [0, 'cars', null, 'swift', 'Maruti Suzuki Swift VXI 2019 - single owner, 42,000 km', 485000, 'used', { brand: 'Maruti Suzuki', model: 'Swift VXI', year: '2019', fuel: 'Petrol', transmission: 'Manual', km_driven: '42000', owners: '1st' }, true],
  [5, 'cars', null, 'creta', 'Hyundai Creta SX Diesel 2021 - sunroof, full service history', 1350000, 'used', { brand: 'Hyundai', model: 'Creta SX', year: '2021', fuel: 'Diesel', transmission: 'Automatic', km_driven: '28000', owners: '1st' }, true],
  [4, 'cars', null, 'innova', 'Toyota Innova Crysta 2.4 GX 7 seater 2020', 1890000, 'used', { brand: 'Toyota', model: 'Innova Crysta', year: '2020', fuel: 'Diesel', transmission: 'Manual', km_driven: '61000', owners: '1st' }, false],
  [1, 'cars', null, 'nexon', 'Tata Nexon XZ+ 2022 - 5 star safety, top model', 985000, 'used', { brand: 'Tata', model: 'Nexon XZ+', year: '2022', fuel: 'Petrol', transmission: 'Manual', km_driven: '18500', owners: '1st' }, false],
  [6, 'cars', null, 'city', 'Honda City ZX CVT 2018 - well maintained', 875000, 'used', { brand: 'Honda', model: 'City ZX', year: '2018', fuel: 'Petrol', transmission: 'Automatic', km_driven: '54000', owners: '2nd' }, false],
  [2, 'cars', null, 'thar', 'Mahindra Thar LX 4x4 2023 hard top', 1625000, 'used', { brand: 'Mahindra', model: 'Thar LX', year: '2023', fuel: 'Diesel', transmission: 'Manual', km_driven: '9000', owners: '1st' }, true],

  [1, 'mobiles', 'mobile-phones', 'iphone', 'iPhone 14 128GB Midnight with bill & box', 52000, 'used', { brand: 'Apple' }, true],
  [5, 'mobiles', 'mobile-phones', 'galaxy', 'Samsung Galaxy S23 Ultra 12/256 - like new', 68000, 'used', { brand: 'Samsung' }, false],
  [2, 'mobiles', 'mobile-phones', 'oneplus', 'OnePlus 12 16/512 Flowy Emerald, 6 months old', 45000, 'used', { brand: 'OnePlus' }, false],
  [3, 'mobiles', 'tablets', 'ipad', 'iPad Air 5th Gen 64GB WiFi with Apple Pencil', 38500, 'used', { brand: 'Apple' }, false],
  [1, 'mobiles', 'mobile-accessories', 'airpods', 'AirPods Pro 2nd Gen - sealed pack', 18999, 'new', { type: 'Mobile' }, false],

  [2, 'bikes', 'motorcycles', 'enfield', 'Royal Enfield Classic 350 2022 Gunmetal Grey', 165000, 'used', { brand: 'Royal Enfield', year: '2022', km_driven: '9000' }, true],
  [6, 'bikes', 'scooters', 'activa', 'Honda Activa 6G 2023 - only 4,000 km', 68000, 'used', { brand: 'Honda', year: '2023', km_driven: '4000' }, false],
  [2, 'bikes', 'motorcycles', 'pulsar', 'Bajaj Pulsar NS200 2021 black', 98000, 'used', { brand: 'Bajaj', year: '2021', km_driven: '22000' }, false],
  [5, 'bikes', 'motorcycles', 'ktm', 'KTM Duke 390 2020 - modified exhaust', 185000, 'used', { brand: 'KTM', year: '2020', km_driven: '26000' }, false],
  [3, 'bikes', 'bicycles', 'cycle', 'Hero Sprint 21 gear mountain cycle', 7500, 'used', { brand: 'Hero' }, false],

  [4, 'properties', 'for-sale-houses-apartments', 'flat', '3 BHK flat for sale in Malviya Nagar, ready to move', 7800000, '', { type: 'Apartments', bedrooms: '3', bathrooms: '3', furnishing: 'Semi-Furnished', super_area: '1650', listed_by: 'Dealer' }, true],
  [0, 'properties', 'for-rent-houses-apartments', 'flat', '2 BHK semi furnished flat for rent near metro', 28000, '', { type: 'Apartments', bedrooms: '2', bathrooms: '2', furnishing: 'Semi-Furnished', super_area: '1050', listed_by: 'Owner' }, false],
  [4, 'properties', 'for-sale-houses-apartments', 'house', '4 BHK independent villa with garden', 18500000, '', { type: 'Houses & Villas', bedrooms: '4', bathrooms: '4', furnishing: 'Furnished', super_area: '3200', listed_by: 'Owner' }, false],
  [4, 'properties', 'lands-plots', 'plot', '200 sq yard residential plot, JDA approved', 3600000, '', { plot_area: '1800', listed_by: 'Owner' }, false],
  [6, 'properties', 'for-rent-shops-offices', 'shop', 'Ground floor shop for rent on main road', 35000, '', { furnishing: 'Unfurnished', super_area: '450', listed_by: 'Owner' }, false],

  [5, 'electronics-appliances', 'computers-and-laptops', 'laptop', 'MacBook Air M2 8/256 - under Apple warranty', 78000, 'used', {}, true],
  [1, 'electronics-appliances', 'tvs-video-audio', 'tv', 'Sony Bravia 55" 4K Smart LED TV', 42000, 'used', {}, false],
  [3, 'electronics-appliances', 'fridges', 'fridge', 'LG 260L double door frost free fridge', 16500, 'used', {}, false],
  [6, 'electronics-appliances', 'acs', 'ac', 'Daikin 1.5 ton 5 star inverter split AC', 27000, 'used', {}, false],
  [5, 'electronics-appliances', 'cameras-and-lenses', 'camera', 'Canon EOS 200D with 18-55mm lens', 34000, 'used', {}, false],
  [3, 'electronics-appliances', 'washing-machines', 'washing', 'Samsung 7kg front load washing machine', 14000, 'used', {}, false],
  [2, 'electronics-appliances', 'games-and-entertainment', 'ps5', 'PS5 disc edition + 2 controllers + 3 games', 44000, 'used', {}, false],

  [3, 'furniture', 'sofa-and-dining', 'sofa', '5 seater L-shape sofa with cushions', 21500, 'used', {}, true],
  [3, 'furniture', 'beds-and-wardrobes', 'bed', 'King size sheesham wood bed with storage', 32000, 'used', {}, false],
  [0, 'furniture', 'sofa-and-dining', 'dining', '6 seater dining table set - solid wood', 18000, 'used', {}, false],
  [5, 'furniture', 'beds-and-wardrobes', 'wardrobe', '3 door wooden wardrobe with mirror', 12500, 'used', {}, false],

  [2, 'books-sports-hobbies', 'musical-instruments', 'guitar', 'Yamaha F310 acoustic guitar with bag', 7200, 'used', {}, false],
  [6, 'books-sports-hobbies', 'books', 'books', 'UPSC complete book set (35 books)', 4500, 'used', {}, false],
  [1, 'books-sports-hobbies', 'gym-and-fitness', 'treadmill', 'Motorised treadmill 2HP with incline', 23000, 'used', {}, false],
  [4, 'books-sports-hobbies', 'sports-equipment', 'cricket', 'English willow cricket bat - SS Ton', 5500, 'new', {}, false],

  [2, 'pets', 'dogs', 'dog', 'Labrador puppies, 45 days, vaccinated', 15000, '', {}, false],
  [3, 'pets', 'fishes-and-aquarium', 'aquarium', '3 ft aquarium with filter, light and fishes', 6500, 'used', {}, false],

  [4, 'commercial-vehicles-spares', 'commercial-other-vehicles', 'truck', 'Tata 1109 truck 2018 - permit ready', 1150000, 'used', { year: '2018', km_driven: '180000' }, false],
  [6, 'commercial-vehicles-spares', 'commercial-other-vehicles', 'tractor', 'Mahindra 575 DI tractor 2019', 520000, 'used', { year: '2019', km_driven: '3000' }, false],

  [1, 'fashion', 'fashion-men', 'jacket', 'Genuine leather biker jacket, size L', 3500, 'used', {}, false],
  [3, 'fashion', 'fashion-women', 'saree', 'Kanjivaram silk saree - wedding wear', 9500, 'new', {}, false],
  [5, 'fashion', 'fashion-men', 'sneakers', 'Nike Air Max sneakers UK 9', 4200, 'used', {}, false],

  [6, 'jobs', 'driver', 'jobdriver', 'Delivery driver needed - own bike, Lucknow', 22000, '', { salary_period: 'Monthly', position_type: 'Full-time' }, false],
  [5, 'jobs', 'it-engineer-and-developer', 'jobdev', 'React / Node.js developer - 2+ years', 75000, '', { salary_period: 'Monthly', position_type: 'Full-time' }, true],
  [6, 'jobs', 'sales-and-marketing', 'jobsales', 'Field sales executive - incentives extra', 18000, '', { salary_period: 'Monthly', position_type: 'Full-time' }, false],
  [6, 'services', 'packers-and-movers', 'svcmovers', 'Packers & movers - home shifting all India', 5000, '', {}, false],
  [1, 'services', 'education-and-classes', 'svctuition', 'Maths & science home tuition (Class 6-12)', 3000, '', {}, false],
];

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

function copyImages(key) {
  if (!key || !fs.existsSync(IMG_DIR)) return [];
  return fs.readdirSync(IMG_DIR).filter((f) => f.startsWith(`${key}-`) && f.endsWith('.jpg')).sort().map((f) => {
    const dest = `seed-${f}`;
    fs.copyFileSync(path.join(IMG_DIR, f), path.join(UPLOAD_DIR, dest));
    return `/uploads/${dest}`;
  });
}

async function run() {
  await ensureBaseData();
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });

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
    Transaction.deleteMany({ ad: { $in: oldAds.map((a) => a._id) } }),
    User.updateMany({}, { $pull: { favorites: { $in: oldAds.map((a) => a._id) } } }),
  ]);
  await Ad.deleteMany({ seller: { $in: ids } });

  const cats = await Category.find().lean();
  const bySlug = Object.fromEntries(cats.map((c) => [c.slug, c]));
  const created = [];
  let n = 0;
  for (const [si, cSlug, sSlug, key, title, price, condition, attributes, featured] of ADS) {
    const cat = bySlug[cSlug];
    const sub = sSlug ? bySlug[sSlug] : null;
    if (!cat || (sSlug && !sub)) { console.warn('skip (category missing):', title); continue; }
    const seller = users[si];
    let images = copyImages(key);
    if (!images.length) images = [svgCover(`seed-cover-${n}.svg`, title, cSlug)];
    const age = (n * 7) % 20;
    const createdAt = new Date(Date.now() - age * DAY - n * 3600e3);
    const ad = await Ad.create({
      title, price, condition, attributes, images,
      description: `${title}.\n\n${DESC[cSlug] || 'Contact for more details.'}`,
      category: cat._id, subcategory: sub?._id || null,
      location: { city: SELLERS[si].city, state: SELLERS[si].state, locality: '' },
      seller: seller._id, status: 'active', negotiable: true,
      isFeatured: featured, featuredUntil: featured ? new Date(Date.now() + 15 * DAY) : null,
      views: 20 + ((n * 37) % 400), favoritesCount: (n * 3) % 17,
      createdAt, updatedAt: createdAt, expiresAt: new Date(createdAt.getTime() + 60 * DAY),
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
  const pkg = await Package.findOne({ isActive: true }).sort({ price: 1 });
  if (pkg) for (const ad of created.filter((a) => a.isFeatured).slice(0, 3)) {
    await Transaction.create({ user: ad.seller, ad: ad._id, package: pkg._id, amount: pkg.price, status: 'paid', paymentRef: `BSADEMO${String(ad._id).slice(-6).toUpperCase()}` });
  }

  // Homepage banners (replaces only banners created by this seed)
  await Banner.deleteMany({ image: /\/uploads\/seed-banner-/ });
  if (!(await Banner.exists({}))) {
    const [b1, b2, b3] = ['banner1', 'banner2', 'banner3'].map((k) => copyImages(k)[0]);
    await Banner.insertMany([
      { title: 'Har Deal, Ek Nayi Shuruaat', image: b1, link: '/post', order: 1 },
      { title: 'Cars', image: b2, link: '/category/cars', order: 2 },
      { title: 'Mobiles', image: b3, link: '/category/mobiles', order: 3 },
    ].filter((b) => b.image));
  }

  console.log(`Demo data ready: ${users.length} sellers, ${created.length} ads, 3 chats, banners.`);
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
