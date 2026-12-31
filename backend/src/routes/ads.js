const router = require('express').Router();
const mongoose = require('mongoose');
const { Ad, Category, Setting, User, Conversation } = require('../models');
const { checkAdLimit } = require('../utils/premium');
const { protect, optionalAuth } = require('../middleware/auth');
const { HttpError, pagination, escapeRegex } = require('../utils/http');
const notify = require('../utils/notify');

const SELLER_FIELDS = 'name avatar createdAt location isVerified phone showPhone lastSeen';

function sellerView(seller, viewer) {
  if (!seller) return seller;
  const s = seller.toObject ? seller.toObject() : { ...seller };
  if (!viewer || !s.showPhone) delete s.phone;
  delete s.showPhone;
  return s;
}

async function resolveCategory(value) {
  if (!value) return null;
  const q = mongoose.isValidObjectId(value) ? { _id: value } : { slug: String(value).toLowerCase() };
  return Category.findOne(q).lean();
}

// Builds a Mongo filter from query-string search params
async function buildFilter(q) {
  const filter = { status: 'active' };
  if (q.q) {
    const rx = new RegExp(escapeRegex(String(q.q).trim()), 'i');
    filter.$or = [{ title: rx }, { description: rx }];
  }
  if (q.category) {
    const cat = await resolveCategory(q.category);
    if (!cat) return null;
    if (cat.parent) filter.subcategory = cat._id;
    else filter.category = cat._id;
  }
  if (q.city) filter['location.city'] = new RegExp(`^${escapeRegex(q.city)}$`, 'i');
  if (q.state) filter['location.state'] = new RegExp(`^${escapeRegex(q.state)}$`, 'i');
  if (q.condition) filter.condition = q.condition;
  if (q.featured === 'true') filter.isFeatured = true;
  if (q.withPhotos === 'true') filter['images.0'] = { $exists: true };
  if (q.postedWithin) {
    const d = parseInt(q.postedWithin, 10);
    if (d > 0) filter.createdAt = { $gte: new Date(Date.now() - d * 864e5) };
  }
  if (q.seller && mongoose.isValidObjectId(q.seller)) filter.seller = q.seller;
  const min = Number(q.minPrice), max = Number(q.maxPrice);
  if (!Number.isNaN(min) && q.minPrice !== undefined && q.minPrice !== '') filter.price = { ...filter.price, $gte: min };
  if (!Number.isNaN(max) && q.maxPrice !== undefined && q.maxPrice !== '') filter.price = { ...filter.price, $lte: max };
  for (const [k, v] of Object.entries(q)) {
    if (k.startsWith('attr_') && v) filter[`attributes.${k.slice(5).replace(/[^\w]/g, '')}`] = String(v);
  }
  return filter;
}

const SORTS = {
  newest: { isFeatured: -1, bumpedAt: -1, createdAt: -1 },
  latest: { bumpedAt: -1, createdAt: -1 },
  oldest: { createdAt: 1 },
  price_asc: { price: 1, createdAt: -1 },
  price_desc: { price: -1, createdAt: -1 },
  popular: { views: -1, createdAt: -1 },
};

router.get('/', optionalAuth, async (req, res) => {
  const { page, limit, skip } = pagination(req.query, 20);
  let filter = await buildFilter(req.query);
  if (!filter) return res.json({ ads: [], total: 0, page, pages: 0 });
  // nearby=1 (home feeds): no ads in the chosen city -> show the state, then all of India, like OLX
  let scope = req.query.city ? 'city' : req.query.state ? 'state' : 'all';
  if (req.query.nearby === '1' && scope !== 'all' && !(await Ad.exists(filter))) {
    const { city, ...rest } = req.query;
    if (scope === 'city' && req.query.state) {
      const f = await buildFilter(rest);
      if (await Ad.exists(f)) { filter = f; scope = 'state'; }
    }
    if (scope !== 'state' || !(await Ad.exists(filter))) {
      const { state, ...all } = rest;
      filter = await buildFilter(all); scope = 'all';
    }
  }
  const sort = SORTS[req.query.sort] || SORTS.newest;
  const [ads, total] = await Promise.all([
    Ad.find(filter).sort(sort).skip(skip).limit(limit)
      .populate('category', 'name slug').populate('seller', 'name avatar isVerified').lean(),
    Ad.countDocuments(filter),
  ]);
  res.json({ ads, total, page, pages: Math.ceil(total / limit), scope });
});

// Search autocomplete: matching titles + categories
router.get('/meta/suggest', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 2) return res.json({ suggestions: [], categories: [] });
  const rx = new RegExp(escapeRegex(q), 'i');
  const [ads, cats] = await Promise.all([
    Ad.find({ status: 'active', title: rx }).select('title').sort({ views: -1 }).limit(8).lean(),
    Category.find({ isActive: true, name: rx }).select('name slug parent').limit(4).lean(),
  ]);
  const seen = new Set();
  const suggestions = [];
  for (const a of ads) {
    const t = a.title.split(/[-,|(]/)[0].trim();
    if (!seen.has(t.toLowerCase())) { seen.add(t.toLowerCase()); suggestions.push(t); }
  }
  res.json({ suggestions: suggestions.slice(0, 6), categories: cats });
});

// Distinct cities with active ads (for location picker suggestions)
router.get('/meta/cities', async (_req, res) => {
  const rows = await Ad.aggregate([
    { $match: { status: 'active' } },
    { $group: { _id: { city: '$location.city', state: '$location.state' }, n: { $sum: 1 } } },
    { $sort: { n: -1 } },
    { $limit: 200 },
  ]);
  res.json({ cities: rows.map((r) => ({ city: r._id.city, state: r._id.state, count: r.n })) });
});

router.get('/mine/list', protect, async (req, res) => {
  const filter = { seller: req.user._id };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.active === 'true') filter.status = 'active';
  const ads = await Ad.find(filter).sort({ createdAt: -1 }).populate('category', 'name slug').lean();
  const ids = ads.map((a) => a._id);
  const chats = await Conversation.aggregate([
    { $match: { ad: { $in: ids } } },
    { $group: { _id: '$ad', n: { $sum: 1 } } },
  ]);
  const chatMap = Object.fromEntries(chats.map((c) => [String(c._id), c.n]));
  res.json({ ads: ads.map((a) => ({ ...a, chatCount: chatMap[String(a._id)] || 0 })) });
});

router.get('/:id', optionalAuth, async (req, res) => {
  const ad = await Ad.findById(req.params.id)
    .populate('category', 'name slug fields')
    .populate('subcategory', 'name slug fields')
    .populate('seller', SELLER_FIELDS);
  if (!ad) throw new HttpError(404, 'Ad not found');
  const isOwner = req.user && String(ad.seller?._id) === String(req.user._id);
  const isAdmin = req.user?.role === 'admin';
  if (ad.status !== 'active' && ad.status !== 'sold' && !isOwner && !isAdmin) {
    throw new HttpError(404, 'This ad is no longer available');
  }
  if (!isOwner) await Ad.updateOne({ _id: ad._id }, { $inc: { views: 1 } });

  const related = await Ad.find({ _id: { $ne: ad._id }, status: 'active', category: ad.category?._id })
    .sort({ isFeatured: -1, createdAt: -1 }).limit(8).populate('category', 'name slug').lean();
  const sellerAdCount = await Ad.countDocuments({ seller: ad.seller?._id, status: 'active' });

  const obj = ad.toObject({ flattenMaps: true });
  obj.seller = sellerView(ad.seller, req.user);
  if (obj.seller) obj.seller.activeAds = sellerAdCount;
  obj.isFavorite = !!req.user?.favorites?.some((f) => String(f) === String(ad._id));
  obj.isOwner = !!isOwner;
  res.json({ ad: obj, related });
});

async function validateAdInput(body, existing) {
  const settings = await Setting.get();
  const data = {};
  for (const k of ['title', 'description', 'negotiable', 'condition']) if (body[k] !== undefined) data[k] = body[k];
  if (body.price !== undefined) {
    const p = Number(body.price);
    if (Number.isNaN(p) || p < 0) throw new HttpError(400, 'Please enter a valid price');
    data.price = p;
  }
  if (body.location) {
    data.location = {
      city: String(body.location.city || '').trim(),
      state: String(body.location.state || '').trim(),
      locality: String(body.location.locality || '').trim(),
    };
    if (!data.location.city) throw new HttpError(400, 'Please select a city');
  }
  if (body.images !== undefined) {
    if (!Array.isArray(body.images) || body.images.length === 0) throw new HttpError(400, 'Add at least one photo');
    if (body.images.length > settings.maxImagesPerAd) throw new HttpError(400, `Maximum ${settings.maxImagesPerAd} photos allowed`);
    data.images = body.images.filter((u) => typeof u === 'string' && /^(\/uploads\/|https?:\/\/)/.test(u));
  }

  const catId = body.category ?? existing?.category;
  const subId = body.subcategory !== undefined ? body.subcategory : existing?.subcategory;
  const cat = catId ? await Category.findById(catId).lean() : null;
  if (!cat || cat.parent) throw new HttpError(400, 'Please select a valid category');
  let sub = null;
  if (subId) {
    sub = await Category.findById(subId).lean();
    if (!sub || String(sub.parent) !== String(cat._id)) throw new HttpError(400, 'Invalid sub category');
  } else {
    const hasChildren = await Category.exists({ parent: cat._id, isActive: true });
    if (hasChildren) throw new HttpError(400, 'Please select a sub category');
  }
  data.category = cat._id;
  data.subcategory = sub ? sub._id : null;

  if (body.attributes !== undefined || body.category !== undefined || body.subcategory !== undefined) {
    const fields = [...(cat.fields || []), ...(sub?.fields || [])];
    const input = body.attributes || (existing?.attributes ? Object.fromEntries(existing.attributes) : {});
    const attrs = {};
    for (const f of fields) {
      const v = input[f.key];
      if (v === undefined || v === null || String(v).trim() === '') {
        if (f.required) throw new HttpError(400, `${f.label} is required`);
        continue;
      }
      if (f.type === 'select' && f.options?.length && !f.options.includes(String(v))) {
        throw new HttpError(400, `Invalid value for ${f.label}`);
      }
      if (f.type === 'number' && Number.isNaN(Number(v))) throw new HttpError(400, `${f.label} must be a number`);
      attrs[f.key] = String(v).trim();
    }
    data.attributes = attrs;
  }
  return { data, settings };
}

router.post('/', protect, async (req, res) => {
  const body = req.body || {};
  for (const k of ['title', 'description', 'price', 'category', 'location', 'images']) {
    if (body[k] === undefined || body[k] === '') throw new HttpError(400, `${k} is required`);
  }
  const { data, settings } = await validateAdInput(body);
  await checkAdLimit(req.user._id, data.category, { consume: true });
  const flagged = hasBlockedWords(settings, `${data.title} ${data.description}`);
  const ad = await Ad.create({
    ...data,
    seller: req.user._id,
    status: settings.autoApproveAds && !flagged ? 'active' : 'pending',
    bumpedAt: new Date(),
    expiresAt: new Date(Date.now() + settings.adExpiryDays * 24 * 3600 * 1000),
  });
  notify(
    req.user._id,
    ad.status === 'active' ? 'Your ad is live!' : 'Ad submitted for review',
    ad.title,
    `/item/${ad._id}`,
    { email: { event: 'adStatus', subject: ad.status === 'active' ? 'Your ad is live on BuySellAdda' : 'Your ad is under review', html: ad.status === 'active' ? `<p>Your ad <b>${ad.title}</b> is now live. Buyers can chat with you right away.</p>` : `<p>Thanks for posting <b>${ad.title}</b>. Our team will review it shortly.</p>`, cta: { href: `/item/${ad._id}`, label: 'View your ad' } } }
  );
  res.status(201).json({ ad });
});

function hasBlockedWords(settings, text) {
  const t = String(text).toLowerCase();
  return (settings.blockedKeywords || []).some((w) => w && t.includes(String(w).toLowerCase()));
}

async function ownAd(req) {
  const ad = await Ad.findById(req.params.id);
  if (!ad) throw new HttpError(404, 'Ad not found');
  if (String(ad.seller) !== String(req.user._id) && req.user.role !== 'admin') throw new HttpError(403, 'Not your ad');
  return ad;
}

router.put('/:id', protect, async (req, res) => {
  const ad = await ownAd(req);
  const { data, settings } = await validateAdInput(req.body || {}, ad);
  Object.assign(ad, data);
  if ((!settings.autoApproveAds || hasBlockedWords(settings, `${ad.title} ${ad.description}`)) && ad.status === 'active') ad.status = 'pending';
  if (ad.status === 'rejected') ad.status = settings.autoApproveAds ? 'active' : 'pending';
  await ad.save();
  res.json({ ad });
});

// Owner actions: mark sold, deactivate, reactivate / republish an expired ad
router.patch('/:id/status', protect, async (req, res) => {
  const ad = await ownAd(req);
  const { status } = req.body || {};
  if (!['sold', 'inactive', 'active'].includes(status)) throw new HttpError(400, 'Invalid status');
  if (status === 'active') {
    if (!['inactive', 'expired'].includes(ad.status)) throw new HttpError(400, 'This ad cannot be reactivated');
    const settings = await Setting.get();
    ad.status = settings.autoApproveAds ? 'active' : 'pending';
    ad.expiresAt = new Date(Date.now() + settings.adExpiryDays * 24 * 3600 * 1000);
    ad.bumpedAt = new Date();
  } else {
    if (['pending', 'rejected'].includes(ad.status) && status === 'sold') throw new HttpError(400, 'Ad is not live yet');
    ad.status = status;
  }
  await ad.save();
  res.json({ ad });
});

router.delete('/:id', protect, async (req, res) => {
  const ad = await ownAd(req);
  await Promise.all([
    ad.deleteOne(),
    User.updateMany({ favorites: ad._id }, { $pull: { favorites: ad._id } }),
  ]);
  res.json({ message: 'Ad deleted' });
});

module.exports = router;
