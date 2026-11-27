const env = require('../config/env');
const { User, Category, Package, Setting, Ad, Banner } = require('../models');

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
  if (!(await Package.exists({}))) {
    await Package.insertMany([
      { name: 'Featured 7 days', description: 'Show your ad at the top for 7 days', price: 99, durationDays: 7 },
      { name: 'Featured 15 days', description: 'Up to 10x more views for 15 days', price: 179, durationDays: 15 },
      { name: 'Featured 30 days', description: 'Maximum reach for a whole month', price: 299, durationDays: 30 },
    ]);
  }
}

// Demo content: `npm run seed` (only adds sample data when there are no ads yet)
async function seedDemo() {
  if (await Ad.exists({})) return console.log('Ads already exist, skipping demo data');
  const demo = await User.create({ name: 'Rahul Sharma', email: 'demo@buyselladda.com', phone: '9876543210', password: 'Demo@123', isVerified: true, location: { city: 'Mumbai', state: 'Maharashtra' } });
  const get = (s) => Category.findOne({ slug: s });
  const img = (k) => [`https://picsum.photos/seed/${k}1/800/600`, `https://picsum.photos/seed/${k}2/800/600`];
  const items = [
    ['cars', null, 'Maruti Suzuki Swift VXI 2019, single owner', 485000, 'Delhi', 'Delhi', { brand: 'Maruti Suzuki', model: 'Swift', year: '2019', fuel: 'Petrol', transmission: 'Manual', km_driven: '42000', owners: '1st' }],
    ['cars', null, 'Hyundai Creta SX Diesel 2021', 1350000, 'Pune', 'Maharashtra', { brand: 'Hyundai', model: 'Creta', year: '2021', fuel: 'Diesel', transmission: 'Automatic', km_driven: '28000', owners: '1st' }],
    ['mobiles', 'mobile-phones', 'iPhone 14 128GB Midnight with bill and box', 52000, 'Mumbai', 'Maharashtra', { brand: 'Apple' }],
    ['mobiles', 'mobile-phones', 'Samsung Galaxy S23 Ultra 12/256 like new', 68000, 'Bengaluru', 'Karnataka', { brand: 'Samsung' }],
    ['bikes', 'motorcycles', 'Royal Enfield Classic 350 2022 Gunmetal Grey', 165000, 'Jaipur', 'Rajasthan', { brand: 'Royal Enfield', year: '2022', km_driven: '9000' }],
    ['properties', 'for-rent-houses-apartments', '2 BHK semi furnished flat for rent near metro', 18000, 'Noida', 'Uttar Pradesh', { type: 'Apartments', bedrooms: '2', bathrooms: '2', furnishing: 'Semi-Furnished', super_area: '1050', listed_by: 'Owner' }],
    ['electronics-appliances', 'computers-and-laptops', 'MacBook Air M2 8/256 under warranty', 78000, 'Hyderabad', 'Telangana', {}],
    ['furniture', 'sofa-and-dining', '5 seater wooden sofa set with cushions', 14500, 'Ahmedabad', 'Gujarat', {}],
  ];
  for (const [c, s, title, price, city, state, attributes] of items) {
    const cat = await get(c);
    const sub = s ? await get(s) : null;
    await Ad.create({
      title, price, attributes, category: cat._id, subcategory: sub?._id || null,
      description: `${title}. Well maintained and in excellent condition. Genuine buyers please contact. Price slightly negotiable.`,
      images: img(slug(title).slice(0, 12)), location: { city, state }, seller: demo._id,
      status: 'active', condition: 'used', isFeatured: price > 100000,
      featuredUntil: price > 100000 ? new Date(Date.now() + 7 * 864e5) : null,
    });
  }
  console.log('Demo ads created (demo login: demo@buyselladda.com / Demo@123)');
}

module.exports = { ensureBaseData, seedDemo };

if (require.main === module) {
  (async () => {
    const connectDB = require('../config/db');
    await connectDB(env.MONGO_URI);
    await ensureBaseData();
    await seedDemo();
    process.exit(0);
  })().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
