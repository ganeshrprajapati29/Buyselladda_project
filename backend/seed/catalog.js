/*
 * Bulk demo listings that look like real OLX India ads.
 * Everything is generated from the tables below with a fixed random seed, so every run gives the same data.
 * Image keys refer to photos in seed/images (<key>-1.jpg, <key>-2.jpg ...).
 */

// ---------- deterministic random ----------
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function tools(r) {
  const int = (a, b) => Math.floor(a + r() * (b - a + 1));
  const pick = (a) => a[Math.floor(r() * a.length)];
  const chance = (p) => r() < p;
  const round = (n, step) => Math.max(step, Math.round(n / step) * step);
  const some = (a, n) => [...a].sort(() => r() - 0.5).slice(0, n);
  return { int, pick, chance, round, some };
}

const inr = (n) => n.toLocaleString('en-IN');
const lakh = (n) => (n >= 1e7 ? `${(n / 1e7).toFixed(2).replace(/\.?0+$/, '')} Cr` : `${(n / 1e5).toFixed(1).replace(/\.0$/, '')} Lakh`);

// ---------- locations ----------
const MAJOR = [
  ['Mumbai', 'Maharashtra', 2.2, ['Andheri West', 'Borivali East', 'Powai', 'Malad West', 'Thane West', 'Goregaon East', 'Kandivali West', 'Chembur', 'Bandra West', 'Mira Road', 'Dadar', 'Vashi']],
  ['Delhi', 'Delhi', 1.6, ['Laxmi Nagar', 'Dwarka Sector 7', 'Rohini Sector 9', 'Janakpuri', 'Saket', 'Mayur Vihar Phase 1', 'Karol Bagh', 'Pitampura', 'Vasant Kunj', 'Uttam Nagar', 'Shahdara', 'Rajouri Garden']],
  ['Bengaluru', 'Karnataka', 1.6, ['Koramangala', 'Whitefield', 'HSR Layout', 'Electronic City', 'Marathahalli', 'Indiranagar', 'Jayanagar', 'BTM Layout', 'Hebbal', 'Yelahanka', 'Bellandur', 'Rajajinagar']],
  ['Hyderabad', 'Telangana', 1.3, ['Gachibowli', 'Kukatpally', 'Madhapur', 'Kondapur', 'Ameerpet', 'Miyapur', 'LB Nagar', 'Secunderabad', 'Banjara Hills', 'Uppal', 'Manikonda', 'Dilsukhnagar']],
  ['Chennai', 'Tamil Nadu', 1.3, ['Anna Nagar', 'Velachery', 'T Nagar', 'Tambaram', 'Porur', 'Adyar', 'OMR Sholinganallur', 'Chromepet', 'Ambattur', 'Vadapalani', 'Perungudi', 'Mylapore']],
  ['Kolkata', 'West Bengal', 1.0, ['Salt Lake Sector 5', 'New Town', 'Behala', 'Dum Dum', 'Garia', 'Ballygunge', 'Howrah', 'Tollygunge', 'Park Street', 'Rajarhat', 'Barasat', 'Jadavpur']],
  ['Pune', 'Maharashtra', 1.3, ['Hinjewadi', 'Kothrud', 'Wakad', 'Baner', 'Hadapsar', 'Viman Nagar', 'Pimpri', 'Kharadi', 'Aundh', 'Wagholi', 'Katraj', 'Shivaji Nagar']],
  ['Ahmedabad', 'Gujarat', 0.95, ['Satellite', 'Navrangpura', 'Bopal', 'Maninagar', 'Vastrapur', 'Chandkheda', 'Naroda', 'Prahlad Nagar', 'Gota', 'Nikol', 'Thaltej', 'Paldi']],
  ['Jaipur', 'Rajasthan', 0.85, ['Malviya Nagar', 'Vaishali Nagar', 'Mansarovar', 'Jagatpura', 'C Scheme', 'Raja Park', 'Tonk Road', 'Sodala', 'Pratap Nagar', 'Jhotwara', 'Sanganer', 'Bani Park']],
  ['Lucknow', 'Uttar Pradesh', 0.8, ['Gomti Nagar', 'Indira Nagar', 'Aliganj', 'Hazratganj', 'Alambagh', 'Jankipuram', 'Vikas Nagar', 'Aashiana', 'Mahanagar', 'Rajajipuram', 'Chinhat', 'Kapoorthala']],
];
const MINOR = [
  ['Surat', 'Gujarat', 0.85, ['Adajan', 'Vesu', 'Varachha', 'Katargam']],
  ['Indore', 'Madhya Pradesh', 0.8, ['Vijay Nagar', 'Palasia', 'Bhawarkua', 'Rau']],
  ['Chandigarh', 'Chandigarh', 1.1, ['Sector 22', 'Sector 35', 'Manimajra', 'Sector 44']],
  ['Noida', 'Uttar Pradesh', 1.2, ['Sector 62', 'Sector 18', 'Sector 137', 'Greater Noida West']],
  ['Gurugram', 'Haryana', 1.5, ['DLF Phase 3', 'Sohna Road', 'Sector 56', 'Golf Course Road']],
  ['Bhopal', 'Madhya Pradesh', 0.7, ['MP Nagar', 'Arera Colony', 'Kolar Road', 'Bairagarh']],
  ['Patna', 'Bihar', 0.7, ['Boring Road', 'Kankarbagh', 'Patliputra', 'Bailey Road']],
  ['Nagpur', 'Maharashtra', 0.75, ['Dharampeth', 'Sitabuldi', 'Manish Nagar', 'Wardha Road']],
  ['Kochi', 'Kerala', 0.9, ['Kakkanad', 'Edappally', 'Vyttila', 'Kaloor']],
  ['Coimbatore', 'Tamil Nadu', 0.8, ['RS Puram', 'Gandhipuram', 'Peelamedu', 'Saibaba Colony']],
  ['Visakhapatnam', 'Andhra Pradesh', 0.75, ['MVP Colony', 'Gajuwaka', 'Madhurawada', 'Dwaraka Nagar']],
  ['Vadodara', 'Gujarat', 0.75, ['Alkapuri', 'Gotri', 'Manjalpur', 'Fatehgunj']],
  ['Bhubaneswar', 'Odisha', 0.75, ['Patia', 'Saheed Nagar', 'Khandagiri', 'Nayapalli']],
  ['Dehradun', 'Uttarakhand', 0.75, ['Rajpur Road', 'Clement Town', 'Prem Nagar', 'Sahastradhara Road']],
  ['Ludhiana', 'Punjab', 0.8, ['Model Town', 'Sarabha Nagar', 'Dugri', 'BRS Nagar']],
  ['Kanpur', 'Uttar Pradesh', 0.65, ['Swaroop Nagar', 'Kakadeo', 'Kidwai Nagar', 'Kalyanpur']],
  ['Guwahati', 'Assam', 0.75, ['Beltola', 'Zoo Road', 'Ganeshguri', 'Dispur']],
  ['Raipur', 'Chhattisgarh', 0.65, ['Shankar Nagar', 'Telibandha', 'Pandri', 'Mowa']],
  ['Ranchi', 'Jharkhand', 0.65, ['Lalpur', 'Harmu', 'Kanke Road', 'Bariatu']],
  ['Thiruvananthapuram', 'Kerala', 0.8, ['Kowdiar', 'Pattom', 'Kazhakkoottam', 'Vazhuthacaud']],
];

// ---------- people ----------
const FIRST = ['Rahul', 'Amit', 'Priya', 'Neha', 'Rohit', 'Sandeep', 'Pooja', 'Anjali', 'Vikas', 'Suresh', 'Ramesh', 'Kavita', 'Deepak', 'Manish', 'Sunita', 'Ajay', 'Ravi', 'Sneha', 'Arjun', 'Karan', 'Nisha', 'Imran', 'Faisal', 'Ayesha', 'Harpreet', 'Gurpreet', 'Joseph', 'Mary', 'Lakshmi', 'Venkatesh', 'Srinivas', 'Prakash', 'Meena', 'Arun', 'Divya', 'Kiran', 'Sanjay', 'Rakesh', 'Swati', 'Nitin', 'Abhishek', 'Shreya', 'Mohit', 'Tarun', 'Pankaj', 'Rekha', 'Gaurav', 'Aditya', 'Sachin', 'Vivek', 'Farhan', 'Zoya', 'Anand', 'Bhavna', 'Hemant', 'Jyoti', 'Kunal', 'Lalit', 'Madhuri', 'Naveen'];
const LAST = ['Sharma', 'Verma', 'Gupta', 'Singh', 'Patel', 'Shah', 'Reddy', 'Rao', 'Iyer', 'Nair', 'Menon', 'Das', 'Banerjee', 'Chatterjee', 'Mukherjee', 'Khan', 'Ansari', 'Qureshi', 'Joshi', 'Kulkarni', 'Deshpande', 'Patil', 'Jadhav', 'Yadav', 'Mishra', 'Tiwari', 'Pandey', 'Srivastava', 'Agarwal', 'Jain', 'Mehta', 'Chauhan', 'Rathore', 'Bhatia', 'Malhotra', 'Kapoor', 'Gill', 'Sandhu', 'Pillai', 'Naidu', 'Kumar', 'Saxena', 'Thakur', 'Dubey', 'Bose', 'Ghosh'];
const SHOP = {
  cars: ['Motors', 'Car Bazaar', 'Auto Hub', 'Wheels', 'Car Point'],
  bikes: ['Two Wheelers', 'Bike Point', 'Auto Sales', 'Bike Zone'],
  mobiles: ['Mobile Shop', 'Mobile World', 'Telecom', 'Gadget Store'],
  properties: ['Realty', 'Properties', 'Estate Agency', 'Homes'],
  'electronics-appliances': ['Electronics', 'Appliances', 'Computers', 'Digital Store'],
  furniture: ['Furniture', 'Furniture House', 'Interiors'],
};
const SHOP_PREFIX = ['Shree', 'Sai', 'New', 'Royal', 'Balaji', 'Om', 'City', 'Star', 'Galaxy', 'Prime', 'Ganesh', 'Jai Mata Di', 'Krishna', 'National', 'Classic'];

// ---------- copy pools ----------
const CLOSE = ['Genuine buyers only, no time pass please.', 'Price slightly negotiable for serious buyers.', 'Call or chat for more details.', 'Contact only if you are really interested.', 'Serious buyers can visit any time after 6 pm.', 'Weekends available for viewing.', 'No exchange, cash or bank transfer only.', 'Brokers please excuse.', 'Chat here on BuySellAdda, I reply quickly.'];
const REASON = ['Selling because I am relocating to another city.', 'Upgraded to a new one, so selling this.', 'Not using it much, so selling.', 'Moving abroad, urgent sale.', 'Shifting house, need to clear space.', 'Got a new one as a gift.', 'Family has two, selling one.'];

// ---------- category generators ----------
// each returns { cat, sub, keys, title, price, cond, a, d }
const CARS = [
  ['Maruti Suzuki', 'Swift', 'swift', 7, ['LXI', 'VXI', 'ZXI', 'ZXI Plus'], ['Petrol', 'CNG & Hybrids'], 2012, 2024],
  ['Maruti Suzuki', 'Baleno', 'baleno', 8, ['Delta', 'Zeta', 'Alpha'], ['Petrol'], 2015, 2024],
  ['Maruti Suzuki', 'Wagon R', 'wagonr', 5.5, ['LXI', 'VXI', 'ZXI'], ['Petrol', 'CNG & Hybrids'], 2012, 2024],
  ['Maruti Suzuki', 'Alto 800', 'alto', 4, ['LXI', 'VXI', 'STD'], ['Petrol', 'CNG & Hybrids'], 2012, 2023],
  ['Maruti Suzuki', 'Dzire', 'dzire', 7.5, ['LXI', 'VXI', 'ZXI'], ['Petrol', 'Diesel', 'CNG & Hybrids'], 2017, 2024],
  ['Maruti Suzuki', 'Ertiga', 'ertiga', 10, ['VXI', 'ZXI', 'ZXI Plus'], ['Petrol', 'CNG & Hybrids', 'Diesel'], 2013, 2024],
  ['Maruti Suzuki', 'Vitara Brezza', 'brezza', 10, ['VDI', 'ZDI', 'ZXI'], ['Diesel', 'Petrol'], 2016, 2024],
  ['Maruti Suzuki', 'Ciaz', 'ciaz', 10, ['Delta', 'Zeta', 'Alpha'], ['Petrol', 'Diesel'], 2014, 2023],
  ['Hyundai', 'Creta', 'creta', 15, ['E', 'S', 'SX', 'SX(O)'], ['Petrol', 'Diesel'], 2015, 2024],
  ['Hyundai', 'i20', 'i20', 8.5, ['Magna', 'Sportz', 'Asta'], ['Petrol', 'Diesel'], 2012, 2024],
  ['Hyundai', 'Verna', 'verna', 12, ['S', 'SX', 'SX(O)'], ['Petrol', 'Diesel'], 2012, 2024],
  ['Hyundai', 'Venue', 'venue', 10, ['S', 'SX', 'SX(O)'], ['Petrol', 'Diesel'], 2019, 2024],
  ['Honda', 'City', 'hcity', 12, ['V', 'VX', 'ZX'], ['Petrol', 'Diesel'], 2012, 2024],
  ['Toyota', 'Innova Crysta', 'innova', 20, ['GX', 'VX', 'ZX'], ['Diesel'], 2016, 2024],
  ['Toyota', 'Fortuner', 'fortuner', 35, ['4x2 AT', '4x4 MT', 'Legender'], ['Diesel'], 2012, 2024],
  ['Mahindra', 'Thar', 'thar', 15, ['AX', 'LX', 'LX Hard Top'], ['Diesel', 'Petrol'], 2020, 2024],
  ['Mahindra', 'Scorpio', 'scorpio', 14, ['S5', 'S7', 'S11'], ['Diesel'], 2012, 2024],
  ['Mahindra', 'XUV700', 'xuv700', 20, ['MX', 'AX5', 'AX7'], ['Diesel', 'Petrol'], 2021, 2024],
  ['Mahindra', 'Bolero', 'bolero', 9, ['B4', 'B6', 'Power Plus'], ['Diesel'], 2012, 2024],
  ['Tata', 'Nexon', 'nexon', 10, ['XM', 'XZ', 'XZ Plus'], ['Petrol', 'Diesel', 'Electric'], 2017, 2024],
  ['Tata', 'Tiago', 'tiago', 6, ['XE', 'XT', 'XZ'], ['Petrol', 'CNG & Hybrids'], 2016, 2024],
  ['Tata', 'Punch', 'punch', 7, ['Pure', 'Adventure', 'Accomplished'], ['Petrol'], 2021, 2024],
  ['Kia', 'Seltos', 'seltos', 14, ['HTE', 'HTK Plus', 'GTX Plus'], ['Petrol', 'Diesel'], 2019, 2024],
  ['Renault', 'Kwid', 'kwid', 4.5, ['RXE', 'RXL', 'RXT'], ['Petrol'], 2015, 2024],
  ['Volkswagen', 'Polo', 'polo', 7.5, ['Trendline', 'Comfortline', 'Highline'], ['Petrol', 'Diesel'], 2012, 2022],
  ['Ford', 'EcoSport', 'ecosport', 9.5, ['Ambiente', 'Trend', 'Titanium'], ['Petrol', 'Diesel'], 2013, 2021],
];

function car(t, city) {
  const [brand, model, key, base, variants, fuels, y0, y1] = t.pick(CARS);
  const year = t.int(y0, y1);
  const age = 2026 - year;
  const fuel = t.pick(fuels);
  const km = t.round(t.int(6, 16) * 1000 * age + t.int(0, 9000), 500);
  const owners = age < 4 ? '1st' : t.pick(['1st', '1st', '2nd', '2nd', '3rd']);
  const trans = t.chance(0.25) && fuel !== 'CNG & Hybrids' ? 'Automatic' : 'Manual';
  const variant = t.pick(variants);
  const price = t.round(base * 1e5 * 0.85 * Math.pow(0.94, Math.max(0, age - 1)) * (1 - Math.min(km, 150000) / 1200000) * (0.92 + t.int(0, 16) / 100), 5000);
  const fuelTxt = fuel === 'CNG & Hybrids' ? 'CNG' : fuel;
  const title = t.pick([
    `${brand} ${model} ${variant} ${year} ${fuelTxt}`,
    `${model} ${variant} ${year} - ${owners} owner, ${inr(km)} km`,
    `${year} ${brand} ${model} ${variant} ${fuelTxt} ${trans === 'Automatic' ? 'AT' : 'MT'}`,
    `${brand} ${model} ${year} ${fuelTxt} - ${t.pick(['well maintained', 'single owner', 'top model', 'insurance valid', 'excellent condition', 'company maintained'])}`,
  ]);
  const d = [
    `${brand} ${model} ${variant}, ${year} model, ${fuelTxt}, ${trans.toLowerCase()} transmission.`,
    `Driven ${inr(km)} km only, ${owners} owner. ${t.pick(['All services done at authorised service centre.', 'Service record available.', 'Regular servicing, all bills available.'])}`,
    t.pick(['Insurance valid till next year.', 'Comprehensive insurance valid.', 'Third party insurance valid.']),
    t.pick(['No accident, no flood history.', 'Original paint, few minor scratches only.', 'Tyres in good condition, new battery.', 'Music system, reverse camera and alloy wheels.']),
    `${city} registration${t.chance(0.5) ? ', NOC available' : ''}.`,
    t.pick(CLOSE),
  ].join('\n');
  return { cat: 'cars', keys: [key], title, price, cond: 'used', a: { brand, model: `${model} ${variant}`, year: String(year), fuel, transmission: trans, km_driven: String(km), owners }, d };
}

const BIKES = [
  ['Royal Enfield', 'Classic 350', 'enfield', 190000], ['Royal Enfield', 'Hunter 350', 'hunter', 160000, 2022], ['Bajaj', 'Pulsar 150', 'pulsar', 115000],
  ['Bajaj', 'Dominar 400', 'dominar', 230000, 2017], ['Bajaj', 'Platina 100', 'platina', 70000], ['KTM', 'Duke 200', 'ktm', 195000],
  ['Hero', 'Splendor Plus', 'splendor', 75000], ['Honda', 'CB Shine', 'shine', 85000], ['TVS', 'Apache RTR 160', 'apache', 125000],
  ['Yamaha', 'FZ-S V3', 'fz', 120000, 2019], ['Yamaha', 'R15 V4', 'r15', 185000, 2021], ['Jawa', '42', 'jawa', 195000, 2019],
];
const SCOOTERS = [['Honda', 'Activa 6G', 'activa', 80000, 2020], ['TVS', 'Jupiter', 'jupiter', 78000], ['Suzuki', 'Access 125', 'access', 85000], ['TVS', 'Ntorq 125', 'ntorq', 90000, 2018], ['Ola', 'S1 Pro', 'olas1', 130000, 2022], ['Ather', '450X', 'ather', 145000, 2020]];

function bike(t, city) {
  const r = t.int(1, 100);
  if (r <= 62 || r > 96) {
    const scooter = r > 96 || t.chance(0.3);
    const [brand, model, key, base, y0 = 2014] = t.pick(scooter ? SCOOTERS : BIKES);
    const year = t.int(y0, 2025);
    const age = 2026 - year;
    const km = t.round(t.int(3, 9) * 1000 * age + t.int(0, 3000), 100);
    const price = t.round(base * Math.pow(0.86, age) * (0.9 + t.int(0, 15) / 100), 500);
    const title = t.pick([
      `${brand} ${model} ${year}`,
      `${brand} ${model} ${year} - ${inr(km)} km, ${t.pick(['single owner', 'all papers clear', 'mint condition', 'new tyres'])}`,
      `${model} ${year} ${t.pick(['for sale', 'good condition', 'urgent sale', 'well maintained'])}`,
    ]);
    const d = [`${brand} ${model}, ${year} model, ${inr(km)} km driven.`, t.pick(['First owner, all documents clear.', 'RC, insurance and PUC all valid.', 'Insurance valid, smart card RC.']), t.pick(['Never fallen, no scratches.', 'Recently serviced, new chain sprocket.', 'Mileage is very good.', 'Both keys available.']), t.pick(CLOSE)].join('\n');
    return { cat: 'bikes', sub: scooter ? 'Scooters' : 'Motorcycles', keys: [key], title, price, cond: 'used', a: { brand, year: String(year), km_driven: String(km) }, d };
  }
  if (r <= 80) {
    const [name, key, lo, hi] = t.pick([['Steelbird full face helmet ISI marked', 'helmet', 600, 2500], ['Studds helmet with visor', 'helmet', 700, 2200], ['MRF Zapper rear tyre, used 2 months', 'biketyre', 900, 2200], ['CEAT tubeless tyre for Pulsar / Apache', 'biketyre', 1200, 2600], ['Royal Enfield crash guard and saddle stay', 'helmet', 1500, 4000], ['Bike battery Exide 9Ah, 6 months used', 'biketyre', 700, 1500]]);
    return { cat: 'bikes', sub: 'Spare Parts', keys: [key], title: name, price: t.round(t.int(lo, hi), 50), cond: t.pick(['new', 'used']), a: {}, d: `${name}. ${t.pick(['Genuine product.', 'Original with bill.', 'Very good condition.'])}\n${t.pick(CLOSE)}` };
  }
  const [brand, model, key, lo, hi] = t.pick([['Hero', 'Sprint 26T', 'cycle', 3500, 8000], ['Hercules', 'Roadeo', 'mtb', 6000, 15000], ['Firefox', 'Rapide 21 gear', 'mtb', 9000, 22000], ['Btwin', 'Rockrider ST100', 'mtb', 8000, 16000], ['Hero', 'Kids cycle 16T', 'kidcycle', 1800, 4500], ['Avon', 'Kids bicycle with side wheels', 'kidcycle', 1500, 3500]]);
  return { cat: 'bikes', sub: 'Bicycles', keys: [key], title: `${brand} ${model} ${t.pick(['cycle', 'bicycle'])} - ${t.pick(['like new', 'good condition', 'barely used'])}`, price: t.round(t.int(lo, hi), 100), cond: 'used', a: { brand }, d: `${brand} ${model}. ${t.pick(REASON)}\n${t.pick(['Brakes and gears working perfectly.', 'Tyres in good condition.', 'Used for 1 year only.'])}\n${t.pick(CLOSE)}` };
}

const PHONES = [
  ['Apple', 'iPhone 14', 'iphone', 48000, 62000, ['128GB', '256GB']], ['Apple', 'iPhone 13', 'iphone13', 36000, 46000, ['128GB', '256GB']], ['Apple', 'iPhone 15 Pro', 'iphone', 82000, 98000, ['128GB', '256GB']],
  ['Apple', 'iPhone 12', 'iphone13', 24000, 32000, ['64GB', '128GB']], ['Samsung', 'Galaxy S23', 'galaxy', 38000, 52000, ['8/128GB', '8/256GB']], ['Samsung', 'Galaxy S23 Ultra', 'galaxy', 62000, 78000, ['12/256GB']],
  ['Samsung', 'Galaxy A54', 'samsunga', 18000, 26000, ['8/128GB', '8/256GB']], ['Samsung', 'Galaxy M34', 'samsunga', 10000, 14000, ['6/128GB']], ['Google', 'Pixel 7', 'pixel', 22000, 32000, ['8/128GB']],
  ['Google', 'Pixel 8', 'pixel', 34000, 45000, ['8/128GB']], ['OnePlus', '11R', 'oneplus', 22000, 30000, ['8/128GB', '16/256GB']], ['OnePlus', 'Nord CE 3', 'oneplus', 13000, 18000, ['8/128GB']],
  ['Xiaomi', 'Redmi Note 12 Pro', 'redmi', 11000, 17000, ['6/128GB', '8/256GB']], ['Xiaomi', 'Redmi 12 5G', 'redmi', 7000, 10000, ['4/128GB']], ['Vivo', 'V27 Pro', 'vivo', 17000, 24000, ['8/256GB']],
  ['Vivo', 'Y56', 'vivo', 9000, 13000, ['8/128GB']], ['Oppo', 'Reno 10', 'oppo', 17000, 24000, ['8/256GB']], ['Oppo', 'F23', 'oppo', 11000, 16000, ['8/256GB']],
  ['Realme', '11 Pro', 'realme', 13000, 19000, ['8/128GB', '12/256GB']], ['Realme', 'Narzo 60', 'realme', 9000, 13000, ['8/128GB']], ['Motorola', 'Edge 40', 'moto', 16000, 23000, ['8/256GB']],
];

function mobile(t) {
  const r = t.int(1, 100);
  if (r <= 74) {
    const [brand, model, key, lo, hi, storage] = t.pick(PHONES);
    const st = t.pick(storage);
    const isNew = t.chance(0.12);
    const battery = t.int(82, 100);
    const color = t.pick(['Black', 'Blue', 'White', 'Green', 'Purple', 'Midnight', 'Silver', 'Graphite']);
    const price = t.round(isNew ? hi * 1.08 : t.int(lo, hi), 500);
    const title = isNew
      ? `${brand} ${model} ${st} ${color} - sealed pack with bill`
      : t.pick([`${brand} ${model} ${st} ${color}`, `${model} ${st} - ${t.pick(['with box and bill', 'mint condition', 'no scratches', 'under warranty'])}`, `${brand} ${model} ${st}${brand === 'Apple' ? `, ${battery}% battery health` : ''}`]);
    const d = isNew
      ? `Brand new sealed ${brand} ${model} ${st}, ${color}. Got as a gift, never opened. Bill and 1 year warranty.\n${t.pick(CLOSE)}`
      : [`${brand} ${model} ${st}, ${color} colour.`, brand === 'Apple' ? `Battery health ${battery}%. Face ID and True Tone working.` : 'All functions working perfectly, no issues.', t.pick(['Box, bill and charger available.', 'Only phone and charger.', 'With original box, bill lost.', 'Under brand warranty for 4 more months.']), t.pick(['Always used with cover and screen guard.', 'Minor scratch on the back, screen is perfect.', 'No dents, no repairs ever.']), t.pick(REASON), t.pick(CLOSE)].join('\n');
    return { cat: 'mobiles', sub: 'Mobile Phones', keys: [key], title, price, cond: isNew ? 'new' : 'used', a: { brand }, d };
  }
  if (r <= 86) {
    const [brand, model, key, lo, hi] = t.pick([['Apple', 'iPad 9th Gen Wi-Fi 64GB', 'ipad', 18000, 24000], ['Apple', 'iPad Air 5th Gen 64GB', 'ipad', 34000, 42000], ['Samsung', 'Galaxy Tab S7 FE', 'galaxytab', 20000, 28000], ['Samsung', 'Galaxy Tab A8 LTE', 'galaxytab', 10000, 14000], ['Lenovo', 'Tab M10 HD 2nd Gen', 'lenovotab', 6500, 9500], ['Lenovo', 'Tab P11 with keyboard', 'lenovotab', 12000, 17000]]);
    return { cat: 'mobiles', sub: 'Tablets', keys: [key], title: `${brand} ${model} - ${t.pick(['excellent condition', 'with cover', 'used by kids for online class', 'like new'])}`, price: t.round(t.int(lo, hi), 500), cond: 'used', a: { brand }, d: `${brand} ${model}. ${t.pick(['Battery backup is very good.', 'No scratches on screen.', 'Charger and box included.'])}\n${t.pick(REASON)}\n${t.pick(CLOSE)}` };
  }
  const [name, key, lo, hi] = t.pick([['Apple AirPods Pro 2nd Gen', 'earbuds', 12000, 17000], ['boAt Airdopes 141 earbuds', 'earbuds', 600, 1100], ['OnePlus Buds Z2', 'earbuds', 1800, 2800], ['Mi 20000mAh power bank', 'powerbank', 900, 1400], ['Ambrane 10000mAh power bank', 'powerbank', 500, 800], ['Apple 20W USB-C charger original', 'charger', 900, 1400], ['Samsung 25W fast charger', 'charger', 700, 1100], ['Spigen case for iPhone 14', 'phonecase', 500, 900], ['Apple Watch Series 8 45mm', 'watch', 22000, 28000], ['Noise ColorFit smart watch', 'watch', 1200, 2200]]);
  return { cat: 'mobiles', sub: 'Accessories', keys: [key], title: `${name}${t.chance(0.4) ? ' - sealed' : ''}`, price: t.round(t.int(lo, hi), 50), cond: t.pick(['new', 'used']), a: { type: 'Mobile' }, d: `${name}. ${t.pick(['Original product with bill.', 'Used for few weeks only.', 'Working perfectly.'])}\n${t.pick(CLOSE)}` };
}

function property(t, city, mult, loc) {
  const r = t.int(1, 100);
  const furnishing = t.pick(['Furnished', 'Semi-Furnished', 'Semi-Furnished', 'Unfurnished']);
  const listed = t.pick(['Owner', 'Owner', 'Dealer', 'Builder']);
  const amen = t.some(['lift', 'covered car parking', '24x7 security', 'power backup', 'gym', 'swimming pool', 'children play area', 'gated society', 'modular kitchen', 'vastu compliant', 'east facing', 'near metro station', 'near school and market'], 4).join(', ');
  if (r <= 34) {
    const bhk = t.pick([1, 2, 2, 2, 3, 3, 4]);
    const area = t.round(bhk * t.int(420, 600) + 100, 10);
    const house = t.chance(0.22);
    const price = t.round(area * t.int(3500, 7500) * mult, 50000);
    const type = house ? 'Houses & Villas' : t.pick(['Apartments', 'Apartments', 'Builder Floors']);
    const title = house ? `${bhk} BHK independent house for sale in ${loc}` : t.pick([`${bhk} BHK ${type === 'Builder Floors' ? 'builder floor' : 'flat'} for sale in ${loc}`, `${bhk} BHK ${area} sqft apartment, ${loc}`, `Spacious ${bhk} BHK ${furnishing.toLowerCase()} flat in ${loc}, ${city}`]);
    const d = [`${bhk} BHK ${house ? 'independent house' : 'apartment'} for sale in ${loc}, ${city}.`, `Super built-up area ${inr(area)} sqft, ${bhk} bathrooms, ${furnishing.toLowerCase()}.`, `Amenities: ${amen}.`, t.pick(['Ready to move, OC received.', 'Clear title, bank loan available.', 'Society maintenance is reasonable.', `${t.int(2, 14)}th floor, good ventilation and sunlight.`]), `Price ₹${lakh(price)}${t.chance(0.5) ? ', slightly negotiable' : ''}.`, listed === 'Owner' ? 'Direct owner, no brokerage.' : 'Site visit any day with prior call.'].join('\n');
    return { cat: 'properties', sub: 'For Sale: Houses & Apartments', keys: house ? ['indhouse', 'villa', 'livingroom'] : ['flat', 'aptbuilding', 'livingroom', 'bedroom', 'kitchenint'], title, price, cond: '', a: { type, bedrooms: String(bhk), bathrooms: String(Math.min(bhk, 4)), furnishing, super_area: String(area), listed_by: listed }, d };
  }
  if (r <= 64) {
    const bhk = t.pick([1, 1, 2, 2, 2, 3]);
    const rent = t.round(bhk * t.int(6000, 11000) * mult, 500);
    const area = t.round(bhk * t.int(450, 600), 10);
    const who = t.pick(['family', 'family', 'bachelors', 'working professionals', 'anyone']);
    const title = t.pick([`${bhk} BHK flat for rent in ${loc}`, `${bhk} BHK ${furnishing.toLowerCase()} flat on rent, ${loc}`, `${bhk === 1 ? '1 RK / ' : ''}${bhk} BHK for ${who} - ${loc}`]);
    const d = [`${bhk} BHK ${furnishing.toLowerCase()} flat available for rent in ${loc}, ${city}.`, `Rent ₹${inr(rent)} per month, deposit ${t.pick(['2 months', '3 months', '₹' + inr(rent * 2)])}.`, `Preferred: ${who}.`, `Amenities: ${amen}.`, t.pick(['Available from 1st of next month.', 'Immediate possession.', 'Water supply 24 hours.']), listed === 'Owner' ? 'Owner property, no brokerage.' : 'One month brokerage applicable.'].join('\n');
    return { cat: 'properties', sub: 'For Rent: Houses & Apartments', keys: ['rent2bhk', 'livingroom', 'bedroom', 'kitchenint'], title, price: rent, cond: '', a: { type: 'Apartments', bedrooms: String(bhk), bathrooms: String(Math.min(bhk, 3)), furnishing, super_area: String(area), listed_by: listed }, d };
  }
  if (r <= 76) {
    const area = t.round(t.int(800, 4000), 50);
    const farm = t.chance(0.3);
    const price = t.round(area * (farm ? t.int(400, 900) : t.int(1500, 4500)) * mult, 25000);
    return { cat: 'properties', sub: 'Lands & Plots', keys: farm ? ['farmland', 'plot'] : ['plot', 'farmland'], title: farm ? `${(area / 435.6).toFixed(1)} bigha agricultural land near ${city}` : `${inr(area)} sqft residential plot in ${loc}`, price, cond: '', a: { plot_area: String(area), listed_by: listed }, d: [`${farm ? 'Agricultural land' : 'Residential plot'} of ${inr(area)} sqft in ${loc}, ${city}.`, t.pick(['Clear title, registry ready.', 'Approved layout, all documents clear.', 'Boundary wall done, road facing.']), t.pick(['Near highway, fast developing area.', '30 ft road, corner plot.', 'Electricity and water connection available.']), `Price ₹${lakh(price)}.`].join('\n') };
  }
  if (r <= 88) {
    const sale = t.chance(0.35);
    const area = t.round(t.int(150, 1500), 10);
    const isOffice = t.chance(0.5);
    const price = sale ? t.round(area * t.int(8000, 16000) * mult, 50000) : t.round(area * t.int(40, 110) * mult, 500);
    const kind = isOffice ? 'office space' : 'shop';
    return { cat: 'properties', sub: sale ? 'For Sale: Shops & Offices' : 'For Rent: Shops & Offices', keys: isOffice ? ['office', 'shop'] : ['shop', 'office'], title: `${inr(area)} sqft ${kind} for ${sale ? 'sale' : 'rent'} in ${loc}`, price, cond: '', a: { type: 'Commercial', furnishing, super_area: String(area), listed_by: listed }, d: [`${inr(area)} sqft ${kind} ${sale ? 'for sale' : 'on rent'} in ${loc}, ${city}.`, isOffice ? t.pick(['Furnished with workstations, cabin and conference room.', 'Bare shell, ready for interiors.', 'Suitable for IT company or CA office.']) : t.pick(['Main road facing, good footfall.', 'Ground floor shop with shutter.', 'Suitable for any business, parking available.']), sale ? `Price ₹${lakh(price)}.` : `Rent ₹${inr(price)} per month.`].join('\n') };
  }
  const forWho = t.pick(['boys', 'girls', 'working women', 'boys and girls']);
  const price = t.round(t.int(5000, 11000) * Math.max(0.8, mult * 0.8), 500);
  return { cat: 'properties', sub: 'PG & Guest Houses', keys: ['pg', 'hostel', 'bedroom'], title: `PG for ${forWho} in ${loc} ${t.pick(['with food', 'near metro', 'single and double sharing', 'fully furnished'])}`, price, cond: '', a: { furnishing: 'Furnished', listed_by: 'Owner' }, d: [`PG for ${forWho} in ${loc}, ${city}.`, `${t.pick(['Single, double and triple sharing', 'Double sharing', 'Single room'])} available from ₹${inr(price)} per month.`, `Includes ${t.some(['3 times food', 'Wi-Fi', 'AC rooms', 'washing machine', 'housekeeping', 'RO water', 'power backup', 'CCTV'], 4).join(', ')}.`, 'Call to book a visit.'].join('\n') };
}

const ELEC = {
  'TVs, Video - Audio': [['Samsung 43 inch 4K Smart LED TV', 'tv', 14000, 24000], ['LG 55 inch OLED TV', 'tv', 45000, 70000], ['Mi 32 inch Smart TV', 'tv', 7000, 11000], ['Sony Bravia 50 inch 4K', 'tv', 28000, 40000], ['JBL Flip 5 Bluetooth speaker', 'speaker', 4000, 6500], ['Sony 5.1 home theatre system', 'soundbar', 9000, 16000], ['boAt soundbar 120W', 'soundbar', 3000, 5500]],
  'Kitchen & Other Appliances': [['IFB 25L convection microwave', 'microwave', 5000, 8500], ['Samsung 23L solo microwave', 'microwave', 3000, 5000], ['Preethi mixer grinder 750W', 'mixer', 2000, 3500], ['Bajaj mixer grinder 3 jars', 'mixer', 1200, 2200], ['Kent RO water purifier', 'purifier', 4000, 8000], ['Aquaguard RO + UV purifier', 'purifier', 5000, 9000]],
  'Computers & Laptops': [['Apple MacBook Air M1 8GB/256GB', 'macbook', 48000, 58000], ['MacBook Pro 14 M2 Pro', 'macbook', 110000, 135000], ['Lenovo ThinkPad E14 i5 11th gen', 'thinkpad', 32000, 42000], ['Dell Inspiron 15 i5 16GB RAM', 'dell', 30000, 40000], ['Dell Vostro i3 laptop', 'dell', 18000, 25000], ['HP gaming desktop i7 with RTX 3060', 'desktop', 55000, 75000], ['Assembled desktop i5 with monitor', 'desktop', 18000, 28000]],
  'Cameras & Lenses': [['Canon EOS 1500D with 18-55mm lens', 'dslr', 22000, 28000], ['Nikon D5600 DSLR kit', 'camera', 32000, 40000], ['Sony A7 III body only', 'camera', 95000, 115000], ['Canon 50mm f/1.8 STM lens', 'lens', 6000, 8500], ['Sigma 18-35mm f/1.8 for Canon', 'lens', 28000, 36000]],
  'Games & Entertainment': [['PS5 Disc edition with 2 controllers', 'ps5', 38000, 46000], ['PS4 Slim 1TB with games', 'ps5', 16000, 22000], ['Xbox Series S 512GB', 'xbox', 22000, 27000], ['Nintendo Switch OLED', 'switch', 24000, 30000]],
  Fridges: [['Samsung 253L double door fridge', 'fridge', 12000, 18000], ['LG 190L single door refrigerator', 'fridge2', 7000, 11000], ['Whirlpool 265L frost free fridge', 'fridge2', 11000, 16000], ['Godrej 236L double door', 'fridge', 10000, 15000]],
  'Computer Accessories': [['Logitech MX Master 3 mouse', 'mouse', 5000, 7000], ['Mechanical gaming keyboard RGB', 'keyboard', 1800, 3500], ['Logitech wireless keyboard and mouse combo', 'mouse', 900, 1600], ['TP-Link Wi-Fi router dual band', 'mouse', 900, 1600]],
  'Hard Disks, Printers & Monitors': [['HP Ink Tank printer 415', 'printer', 7000, 10000], ['Canon Pixma colour printer', 'printer', 4000, 6500], ['Dell 24 inch IPS monitor', 'monitor', 7500, 11000], ['LG 27 inch 4K monitor', 'monitor', 17000, 23000], ['WD 2TB external hard disk', 'hdd', 3500, 5000], ['Seagate 1TB portable HDD', 'hdd', 2500, 3500]],
  ACs: [['LG 1.5 ton 5 star inverter split AC', 'splitac', 24000, 32000], ['Voltas 1.5 ton 3 star split AC', 'ac', 18000, 24000], ['Daikin 1 ton inverter AC', 'splitac', 20000, 26000], ['Blue Star window AC 1.5 ton', 'ac', 12000, 17000]],
  'Washing Machines': [['LG 7kg front load washing machine', 'washer2', 14000, 20000], ['Samsung 6.5kg top load fully automatic', 'washing', 9000, 13000], ['Whirlpool 7kg semi automatic', 'washing', 6000, 9000], ['IFB 8kg front load', 'washer2', 18000, 24000]],
};

function electronics(t) {
  const sub = t.pick(Object.keys(ELEC));
  const [name, key, lo, hi] = t.pick(ELEC[sub]);
  const months = t.int(4, 48);
  const age = months < 12 ? `${months} months old` : `${Math.round(months / 12)} year${months >= 18 ? 's' : ''} old`;
  const title = t.pick([name, `${name} - ${age}`, `${name}, ${t.pick(['excellent condition', 'with bill', 'under warranty', 'working perfectly', 'urgent sale'])}`]);
  const d = [`${name}, ${age}.`, t.pick(['Working perfectly, no issues at all.', 'Very lightly used, looks brand new.', 'All accessories and original box available.', 'Bill and warranty card available.']), t.pick(REASON), t.pick(['Can show working demo before buying.', 'Pickup from my place.', 'Can help with delivery within the city at extra cost.']), t.pick(CLOSE)].join('\n');
  return { cat: 'electronics-appliances', sub, keys: [key], title, price: t.round(t.int(lo, hi), 500), cond: months < 3 ? 'new' : 'used', a: {}, d };
}

const FURN = {
  'Sofa & Dining': [['5 seater L-shape sofa', 'sofa', 9000, 22000], ['3+1+1 wooden sofa set', 'sofa2', 12000, 28000], ['6 seater sheesham wood dining table', 'dining', 12000, 26000], ['4 seater glass top dining set', 'diningset', 6000, 12000], ['Recliner sofa single seater', 'sofa2', 8000, 15000]],
  'Beds & Wardrobes': [['King size bed with storage and mattress', 'bed', 12000, 25000], ['Queen size sheesham wood bed', 'bed2', 10000, 20000], ['3 door wardrobe with mirror', 'wardrobe', 7000, 15000], ['Godrej steel almirah', 'almirah', 5000, 9000], ['Single bed with mattress', 'bed2', 3500, 7000]],
  'Home Decor & Garden': [['Indoor plants with ceramic pots (set of 6)', 'plants', 1200, 3000], ['Antique wall clock', 'clock', 800, 2500], ['Wall paintings set of 3', 'clock', 1500, 4000], ['Balcony garden plants with stand', 'plants', 1500, 3500]],
  'Kids Furniture': [['Baby cot crib with mattress', 'crib', 3500, 8000], ['Kids study table and chair set', 'studytable', 2000, 5000], ['Kids bunk bed', 'bed2', 9000, 16000]],
  'Other Household Items': [['Ergonomic office chair', 'officechair', 3500, 8000], ['Wooden bookshelf 5 tier', 'bookshelf', 2500, 6000], ['Shoe rack with cabinet', 'bookshelf', 1500, 3500], ['Plastic chairs set of 4', 'chair', 1200, 2400], ['Study table with drawer', 'studytable', 2500, 5500]],
};

function furniture(t) {
  const sub = t.pick(Object.keys(FURN));
  const [name, key, lo, hi] = t.pick(FURN[sub]);
  return { cat: 'furniture', sub, keys: [key], title: t.pick([name, `${name} - ${t.pick(['good condition', 'like new', 'urgent sale', 'solid wood', '1 year old'])}`]), price: t.round(t.int(lo, hi), 250), cond: 'used', a: {}, d: [`${name}.`, t.pick(['Solid build, no damage.', 'Very good condition, minor scratches.', 'Bought last year, used very carefully.']), t.pick(REASON), t.pick(['Self pickup only.', 'Can arrange tempo at actual cost.', 'Ground floor, easy to pick up.']), t.pick(CLOSE)].join('\n') };
}

const FASHION = {
  Men: [['Levi\'s denim jacket size L', 'jacket', 1200, 2500], ['Nike Air Max sneakers size 9', 'sneakers', 3000, 6000], ['Woodland leather shoes size 8', 'shoes', 1500, 3000], ['Designer kurta pyjama set (wedding)', 'kurta', 1200, 3500], ['Branded formal shirts pack of 4', 'shirt', 900, 2000], ['Fossil analog watch', 'watch', 3500, 7000]],
  Women: [['Banarasi silk saree with blouse', 'saree', 2500, 8000], ['Designer bridal lehenga, worn once', 'lehenga', 8000, 30000], ['Kanjivaram silk saree', 'saree', 6000, 15000], ['Leather handbag (original)', 'handbag', 1500, 6000], ['Party wear gown size M', 'lehenga', 1500, 4000]],
  Kids: [['Kids clothes bundle 2-4 years (15 pcs)', 'kidsclothes', 800, 2000], ['Kids ethnic wear sherwani', 'kidsclothes', 700, 1800], ['School shoes size 2', 'shoes', 400, 900], ['Baby winter wear set', 'kidsclothes', 500, 1200]],
};
function fashion(t) {
  const sub = t.pick(Object.keys(FASHION));
  const [name, key, lo, hi] = t.pick(FASHION[sub]);
  return { cat: 'fashion', sub, keys: [key], title: name, price: t.round(t.int(lo, hi), 100), cond: t.pick(['new', 'used', 'used']), a: {}, d: `${name}. ${t.pick(['Original product.', 'Worn only once or twice.', 'Brand new with tags.', 'Dry cleaned, ready to wear.'])}\n${t.pick(['Pickup or courier available.', 'Can share more photos on chat.'])}\n${t.pick(CLOSE)}` };
}

const HOBBY = {
  Books: [['UPSC preparation books full set', 'textbooks', 1500, 4000], ['NEET / JEE books set with modules', 'textbooks', 1200, 3500], ['Harry Potter complete set (7 books)', 'books', 1800, 3000], ['Novels collection 25 books', 'novels', 1200, 2500], ['CA Foundation study material', 'textbooks', 800, 2000]],
  'Gym & Fitness': [['Motorised treadmill 2HP', 'treadmill', 14000, 26000], ['Adjustable dumbbells 20 kg pair', 'dumbbells', 2500, 5000], ['Exercise cycle with display', 'exbike', 6000, 12000], ['Home gym bench with weights', 'dumbbells', 5000, 10000]],
  'Musical Instruments': [['Yamaha F310 acoustic guitar', 'guitar', 5000, 8000], ['Casio CT-S300 keyboard 61 keys', 'keyboard', 6000, 9000], ['Harmonium 3.5 octave', 'harmonium', 6000, 14000], ['Tabla set with cover', 'tabla', 3500, 8000], ['Violin 4/4 with bow and case', 'violin', 3500, 9000]],
  'Sports Equipment': [['SS English willow cricket bat', 'cricket', 3000, 9000], ['Cricket kit full set', 'cricket', 5000, 12000], ['Yonex badminton rackets pair', 'badminton', 1800, 4500], ['Nivia football size 5', 'football', 500, 1200], ['Cosco table tennis set', 'badminton', 800, 2000]],
  'Other Hobbies': [['Carrom board full size with coins', 'carrom', 1500, 3500], ['Old coin collection (British India)', 'coins', 3000, 15000], ['DJI Mini 2 drone', 'drone', 25000, 34000], ['Telescope for beginners', 'drone', 4000, 9000]],
};
function hobbies(t) {
  const sub = t.pick(Object.keys(HOBBY));
  const [name, key, lo, hi] = t.pick(HOBBY[sub]);
  return { cat: 'books-sports-hobbies', sub, keys: [key], title: t.pick([name, `${name} - ${t.pick(['good condition', 'barely used', 'like new'])}`]), price: t.round(t.int(lo, hi), 100), cond: 'used', a: {}, d: `${name}. ${t.pick(['Very good condition.', 'Used for few months only.', 'All parts working.'])}\n${t.pick(REASON)}\n${t.pick(CLOSE)}` };
}

function pets(t, city) {
  const r = t.int(1, 100);
  if (r <= 50) {
    const [breed, key, lo, hi] = t.pick([['Labrador Retriever', 'labrador', 8000, 20000], ['German Shepherd', 'gsd', 10000, 25000], ['Golden Retriever', 'golden', 15000, 30000], ['Beagle', 'beagle', 15000, 28000], ['Pug', 'pug', 8000, 18000], ['Shih Tzu', 'pug', 12000, 22000]]);
    const age = t.pick(['45 days', '2 months', '3 months', '50 days']);
    return { cat: 'pets', sub: 'Dogs', keys: [key], title: `${breed} puppies ${t.pick(['available', 'for sale', 'KCI registered', 'male and female'])} - ${age}`, price: t.round(t.int(lo, hi), 500), cond: '', a: {}, d: `${breed} puppies, ${age} old, ${t.pick(['male and female available', 'only male left', 'female available'])}.\nVaccinated and dewormed, healthy and playful. ${t.pick(['KCI papers available.', 'Home bred, parents can be seen.', 'Vet certificate available.'])}\nOnly to loving homes in and around ${city}.` };
  }
  if (r <= 70) {
    const [name, key, lo, hi] = t.pick([['Persian cat kitten', 'persian', 6000, 15000], ['Budgies pair with cage', 'budgie', 800, 2000], ['Love birds pair', 'budgie', 1200, 3000], ['White rabbits pair', 'rabbit', 800, 2000]]);
    return { cat: 'pets', sub: 'Other Pets', keys: [key], title: name, price: t.round(t.int(lo, hi), 100), cond: '', a: {}, d: `${name}. Healthy and active, eating well.\n${t.pick(['Only to pet lovers.', 'Shifting city, so giving away.'])}` };
  }
  if (r <= 86) {
    const [name, key, lo, hi] = t.pick([['3 feet fish aquarium with filter and light', 'aquarium', 2500, 6000], ['Aquarium with goldfish and accessories', 'fishtank', 2000, 5000], ['Flowerhorn fish', 'fishtank', 1000, 4000]]);
    return { cat: 'pets', sub: 'Fishes & Aquarium', keys: [key], title: name, price: t.round(t.int(lo, hi), 100), cond: 'used', a: {}, d: `${name}. Complete setup, working perfectly.\n${t.pick(CLOSE)}` };
  }
  const [name, key, lo, hi] = t.pick([['Pedigree dog food 10 kg pack', 'dogfood', 1800, 2800], ['Large dog cage / crate', 'petcage', 2500, 6000], ['Bird cage big size', 'petcage', 1000, 2500], ['Royal Canin puppy food 3kg', 'dogfood', 1500, 2400]]);
  return { cat: 'pets', sub: 'Pet Food & Accessories', keys: [key], title: name, price: t.round(t.int(lo, hi), 50), cond: t.pick(['new', 'used']), a: {}, d: `${name}. ${t.pick(['Sealed pack.', 'Used for 2 months only.', 'Good condition.'])}\n${t.pick(CLOSE)}` };
}

function commercial(t, city) {
  if (t.chance(0.78)) {
    const [name, key, base] = t.pick([['Tata Ace Gold', 'tataace', 450000], ['Mahindra Bolero Pickup', 'pickup', 750000], ['Mahindra 575 DI tractor', 'tractor', 650000], ['Swaraj 744 FE tractor', 'tractor', 700000], ['Bajaj RE auto rickshaw CNG', 'autorickshaw', 250000], ['Tata 407 truck', 'truck', 1100000], ['Ashok Leyland Dost', 'tataace', 600000], ['Force Tempo Traveller 12 seater', 'bus', 1200000]]);
    const year = t.int(2013, 2023);
    const age = 2026 - year;
    const km = t.round(t.int(15, 40) * 1000 * age, 1000);
    const price = t.round(base * Math.pow(0.88, age), 5000);
    return { cat: 'commercial-vehicles-spares', sub: 'Commercial & Other Vehicles', keys: [key], title: `${name} ${year}${key === 'tractor' ? ` - ${inr(t.int(800, 4000))} hours` : ''}`, price, cond: 'used', a: { year: String(year), km_driven: String(km) }, d: [`${name}, ${year} model.`, key === 'tractor' ? 'Tyres 70%, all papers clear, ready for farming work.' : `Driven ${inr(km)} km. Permit and fitness valid.`, t.pick(['Engine in very good condition.', 'Recently serviced, new battery.', 'Running daily, no work pending.']), `${city} passing. ${t.pick(CLOSE)}`].join('\n') };
  }
  const [name, key, lo, hi] = t.pick([['Truck tyres 10.00-20 set of 2', 'trucktyre', 12000, 28000], ['Tata 407 engine parts', 'engine', 8000, 25000], ['Tractor trolley 2 wheel', 'tractor', 60000, 120000], ['Auto rickshaw spare parts lot', 'engine', 3000, 9000]]);
  return { cat: 'commercial-vehicles-spares', sub: 'Spare Parts', keys: [key], title: name, price: t.round(t.int(lo, hi), 500), cond: 'used', a: {}, d: `${name}. ${t.pick(['Good condition.', 'Genuine parts.', 'Can test before buying.'])}\n${t.pick(CLOSE)}` };
}

const JOBS = {
  'Data entry & Back office': ['Data entry operator', 'Back office executive', 'MIS executive (Excel)'],
  'Sales & Marketing': ['Field sales executive', 'Marketing executive', 'Relationship manager - insurance'],
  'BPO & Telecaller': ['Telecaller (Hindi/English)', 'Customer support executive - voice process', 'Tele sales executive'],
  Driver: ['Personal car driver', 'Delivery van driver', 'Cab driver - own car / company car'],
  'Office Assistant': ['Office boy', 'Office assistant', 'Peon cum helper'],
  'Delivery & Collection': ['Delivery boy - own bike', 'Food delivery partner', 'Courier delivery executive'],
  Teacher: ['Home tutor for class 6-10', 'Primary school teacher', 'Spoken English trainer'],
  Cook: ['Cook for family (veg)', 'Restaurant cook - North Indian', 'Chinese cook'],
  'Receptionist & Front office': ['Receptionist for clinic', 'Front office executive - hotel', 'Receptionist cum admin'],
  'Operator & Technician': ['AC technician', 'CNC machine operator', 'Electrician'],
  'IT Engineer & Developer': ['React / Node.js developer', 'Flutter developer', 'IT support engineer'],
  'Hotel & Travel Executive': ['Travel sales executive', 'Hotel steward', 'Housekeeping staff'],
  Accountant: ['Accountant - Tally & GST', 'Junior accountant', 'Accounts executive'],
  Designer: ['Graphic designer (Photoshop, Canva)', 'Interior designer', 'UI/UX designer'],
  'Other Jobs': ['Security guard', 'Warehouse helper', 'Beautician'],
};
function job(t, city, mult, loc) {
  const sub = t.pick(Object.keys(JOBS));
  const role = t.pick(JOBS[sub]);
  const it = sub === 'IT Engineer & Developer';
  const salary = t.round((it ? t.int(25000, 70000) : t.int(10000, 26000)) * Math.max(0.85, Math.min(mult, 1.3)), 500);
  const company = `${t.pick(SHOP_PREFIX)} ${t.pick(['Enterprises', 'Solutions', 'Services', 'Pvt Ltd', 'Associates', 'Technologies', 'Group'])}`;
  const type = t.pick(['Full-time', 'Full-time', 'Full-time', 'Part-time', 'Contract']);
  return {
    cat: 'jobs', sub, keys: [], title: t.pick([`Urgent hiring: ${role}`, `${role} required in ${loc}`, `Wanted ${role} - ${city}`, `${role} - salary up to ₹${inr(salary)}`]),
    price: salary, cond: '', a: { salary_period: 'Monthly', position_type: type },
    d: [`${company} is hiring ${role.toLowerCase()} for our ${loc}, ${city} office.`, `Salary: ₹${inr(Math.round(salary * 0.75 / 500) * 500)} - ₹${inr(salary)} per month${t.chance(0.5) ? ' + incentives' : ''}.`, `Experience: ${t.pick(['Freshers can apply', '0-2 years', '1-3 years', 'Minimum 2 years'])}. Qualification: ${t.pick(['10th pass', '12th pass', 'Graduate', 'Any graduate', 'B.Tech / BCA / MCA'])}.`, `Timing: ${t.pick(['10 am to 7 pm, Sunday off', '9 am to 6 pm', 'Rotational shift', 'Flexible timing'])}. ${type}.`, 'Chat with us here to schedule an interview.'].join('\n'),
  };
}

const SERV = {
  'Education & Classes': [['Home tuition for class 1-10, all subjects', 'tuition', 3000, 8000], ['Spoken English classes - weekend batch', 'tuition', 2000, 5000], ['Maths and science coaching for class 11-12', 'tuition', 4000, 10000]],
  'Tours & Travels': [['Outstation cab service, Innova / Dzire', 'taxi', 11, 18], ['Tempo Traveller on rent for tours', 'bus', 22, 30], ['Airport pickup and drop taxi', 'taxi', 700, 1500]],
  'Electronics Repair & Services': [['AC service and gas filling at home', 'acrepair', 499, 2500], ['Washing machine and fridge repair', 'acrepair', 299, 999], ['Laptop and mobile repair shop', 'dell', 199, 999]],
  'Health & Beauty': [['Bridal makeup artist', 'salon', 8000, 25000], ['Beauty parlour services at home', 'salon', 499, 1999], ['Yoga trainer at home', 'tuition', 2500, 6000]],
  'Home Renovation & Repair': [['House painting service with material', 'painting', 12, 25], ['Plumber available 24x7', 'plumber', 199, 499], ['Electrician for home wiring and repair', 'electrician', 199, 599], ['Carpenter for furniture and modular kitchen', 'kitchenint', 500, 1500]],
  'Cleaning & Pest Control': [['Full home deep cleaning', 'pestcontrol', 2499, 5999], ['Pest control - cockroach, termite', 'pestcontrol', 999, 2999], ['Sofa and carpet shampoo cleaning', 'sofa', 499, 1499]],
  'Legal & Documentation Services': [['Rent agreement and notary at home', 'lawyer', 499, 1499], ['Property registration and legal advice', 'lawyer', 2000, 10000], ['Passport, PAN, driving licence help', 'lawyer', 299, 999]],
  'Packers & Movers': [['Packers and movers - local and intercity', 'movers', 3000, 15000], ['Tempo on rent for house shifting', 'tataace', 1200, 3500]],
  'Other Services': [['Event decoration - birthday, anniversary', 'plants', 2500, 12000], ['Photographer for wedding and events', 'dslr', 10000, 40000], ['CCTV camera installation', 'electrician', 4999, 14999]],
};
function service(t, city, mult, loc) {
  const sub = t.pick(Object.keys(SERV));
  const [name, key, lo, hi] = t.pick(SERV[sub]);
  const price = t.round(t.int(lo, hi), lo < 50 ? 1 : 50);
  const unit = lo < 50 ? (key === 'painting' ? ' per sqft' : ' per km') : '';
  return { cat: 'services', sub, keys: [key], title: `${name} in ${t.chance(0.5) ? loc : city}`, price, cond: '', a: {}, d: [`${name}.`, `Serving ${loc} and all areas of ${city}.`, `Charges starting ₹${inr(price)}${unit}.`, t.pick(['Experienced and verified team.', `${t.int(3, 15)}+ years of experience, 500+ happy customers.`, 'Same day service available.']), 'Call or chat for a free quote.'].join('\n') };
}

const MIX = [[car, 16], [bike, 14], [mobile, 16], [property, 14], [electronics, 14], [furniture, 9], [job, 8], [fashion, 5], [hobbies, 6], [pets, 4], [commercial, 4], [service, 6]];

/**
 * Builds the bulk listings and sellers.
 * @returns {{ sellers: object[], ads: object[] }}
 */
function generate({ perMajor = 125, perMinor = 32, seed = 20261213 } = {}) {
  const r = makeRng(seed);
  const t = tools(r);
  const total = MIX.reduce((n, [, w]) => n + w, 0);
  const pickGen = () => { let x = r() * total; for (const [g, w] of MIX) { if ((x -= w) < 0) return g; } return MIX[0][0]; };

  const sellers = [];
  const ads = [];
  const usedEmails = new Set();
  const makeSeller = (city, state, cat) => {
    let first, last, email;
    do { first = t.pick(FIRST); last = t.pick(LAST); email = `${first}.${last}${t.int(1, 99)}@demo.buyselladda.com`.toLowerCase(); } while (usedEmails.has(email));
    usedEmails.add(email);
    const biz = cat ? `${t.pick(SHOP_PREFIX)} ${t.pick(SHOP[cat])}` : '';
    const s = {
      name: `${first} ${last}`, email, phone: '', city, state, cat,
      accountType: biz ? 'business' : 'individual', businessName: biz,
      about: biz ? `${biz}, ${city}. Trusted dealer, best prices.` : t.pick(['', '', 'Genuine seller.', 'Reply fast on chat.', `Living in ${city}.`]),
    };
    sellers.push(s);
    return s;
  };

  for (const [list, per] of [[MAJOR, perMajor], [MINOR, perMinor]]) {
    for (const [city, state, mult, localities] of list) {
      const people = Array.from({ length: list === MAJOR ? 16 : 5 }, () => makeSeller(city, state, null));
      const dealers = list === MAJOR ? Object.keys(SHOP).map((c) => makeSeller(city, state, c)) : [];
      for (let i = 0; i < per; i++) {
        const loc = t.pick(localities);
        const g = pickGen();
        const ad = g(t, city, mult, loc);
        const dealer = dealers.find((d) => d.cat === ad.cat);
        const seller = dealer && t.chance(0.45) ? dealer : t.pick(people);
        const ageH = t.int(1, 24 * 50);
        ads.push({ ...ad, title: ad.title.slice(0, 90), city, state, locality: loc, seller: seller.email, ageHours: ageH, featured: t.chance(0.06), urgent: t.chance(0.05), views: t.int(4, 60) + Math.round((ageH / 24) * t.int(3, 25)), favs: t.int(0, 18), photos: t.int(1, 3), shift: t.int(0, 9) });
      }
    }
  }
  // unique phone numbers
  sellers.forEach((s, i) => { s.phone = String(7000000000 + ((i * 7919 + 1543) % 99999999) + 0); });
  return { sellers, ads };
}

module.exports = { generate, MAJOR, MINOR };
