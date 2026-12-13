const router = require('express').Router();
const mongoose = require('mongoose');
const { Report, Notification, Banner, Setting, Ad, User, Page, Faq, Location, Ticket, SavedSearch } = require('../models');
const { protect } = require('../middleware/auth');
const { HttpError } = require('../utils/http');
const { COORDS } = require('../utils/locationsData');

router.post('/reports', protect, async (req, res) => {
  const { adId, userId, reason, comment } = req.body || {};
  if (!adId && !userId) throw new HttpError(400, 'Nothing to report');
  if (adId && !(await Ad.exists({ _id: adId }))) throw new HttpError(404, 'Ad not found');
  if (userId && !(await User.exists({ _id: userId }))) throw new HttpError(404, 'User not found');
  const report = await Report.create({ ad: adId || undefined, reportedUser: userId || undefined, reporter: req.user._id, reason, comment });
  res.status(201).json({ report, message: 'Thanks! Our team will review this.' });
});

router.get('/notifications', protect, async (req, res) => {
  const [items, unread] = await Promise.all([
    Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50).lean(),
    Notification.countDocuments({ user: req.user._id, isRead: false }),
  ]);
  res.json({ notifications: items, unread });
});

router.patch('/notifications/read-all', protect, async (req, res) => {
  await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
  res.json({ ok: true });
});

// Banners & sponsored slots. ?placement=home_hero&platform=web|app
router.get('/banners', async (req, res) => {
  const now = new Date();
  const f = { isActive: true, $and: [{ $or: [{ startAt: null }, { startAt: { $lte: now } }] }, { $or: [{ endAt: null }, { endAt: { $gte: now } }] }] };
  if (req.query.placement) f.placement = { $in: String(req.query.placement).split(',') };
  if (req.query.platform === 'web' || req.query.platform === 'app') f.platform = { $in: ['both', req.query.platform] };
  const banners = await Banner.find(f).sort({ order: 1, createdAt: -1 }).select('-clicks -impressions').lean();
  if (banners.length) Banner.updateMany({ _id: { $in: banners.map((b) => b._id) } }, { $inc: { impressions: 1 } }).catch(() => {});
  res.json({ banners });
});
router.post('/banners/:id/click', async (req, res) => {
  await Banner.updateOne({ _id: req.params.id }, { $inc: { clicks: 1 } }).catch(() => {});
  res.json({ ok: true });
});

router.get('/settings/public', async (_req, res) => {
  const s = await Setting.get();
  res.json({ settings: s.toPublic() });
});

// ---------- CMS ----------
router.get('/pages', async (_req, res) => {
  res.json({ pages: await Page.find({ isPublished: true }).select('slug title showInFooter').sort({ title: 1 }).lean() });
});
router.get('/pages/:slug', async (req, res) => {
  const page = await Page.findOne({ slug: req.params.slug, isPublished: true }).lean();
  if (!page) throw new HttpError(404, 'Page not found');
  res.json({ page });
});
router.get('/faqs', async (_req, res) => {
  res.json({ faqs: await Faq.find({ isActive: true }).sort({ group: 1, order: 1 }).lean() });
});

// ---------- Locations ----------
router.get('/locations', async (_req, res) => {
  const rows = await Location.find({ isActive: true }).sort({ state: 1, city: 1 }).lean();
  const states = {};
  for (const r of rows) (states[r.state] ||= []).push(r.city);
  res.json({ states, popular: rows.filter((r) => r.isPopular).map((r) => ({ city: r.city, state: r.state })) });
});

// Current location -> nearest city (used by "Use current location" on web & app)
const toRad = (d) => (d * Math.PI) / 180;
const km = (a, b) => {
  const h = Math.sin(toRad(b.lat - a.lat) / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(toRad(b.lng - a.lng) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
const CITY_ALIASES = { bangalore: 'bengaluru', bombay: 'mumbai', calcutta: 'kolkata', madras: 'chennai', gurgaon: 'gurugram', newdelhi: 'delhi', poona: 'pune', mysore: 'mysuru' };
router.get('/locations/reverse', async (req, res) => {
  const lat = Number(req.query.lat), lng = Number(req.query.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) throw new HttpError(400, 'Invalid coordinates');
  let found = null;
  // 1) Google Geocoding when admin has added a Maps key
  const st = await Setting.get();
  if (st.maps?.enabled && st.maps?.apiKey) {
    try {
      const r = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&result_type=locality|administrative_area_level_3&key=${encodeURIComponent(st.maps.apiKey)}`, { signal: AbortSignal.timeout(8000) });
      const d = await r.json();
      const comp = d.results?.[0]?.address_components || [];
      const get = (t) => comp.find((c) => c.types.includes(t))?.long_name;
      const city = get('locality') || get('administrative_area_level_3') || get('administrative_area_level_2');
      if (city) found = { city, state: get('administrative_area_level_1') || '' };
    } catch { /* fall back */ }
  }
  // 2) OpenStreetMap (free)
  if (!found) {
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&zoom=10&accept-language=en&lat=${lat}&lon=${lng}`, { headers: { 'User-Agent': 'BuySellAdda/1.0 (classifieds)' }, signal: AbortSignal.timeout(8000) });
      const a = (await r.json()).address || {};
      const city = a.city || a.town || a.city_district || a.state_district || a.county || a.village;
      if (city) found = { city: city.replace(/ (District|Tehsil)$/i, ''), state: a.state || '' };
    } catch { /* fall back */ }
  }
  // Match it to a city we have in our list so filters work
  const rows = await Location.find({ isActive: true }).select('city state').lean();
  if (found) {
    let n = norm(found.city);
    n = CITY_ALIASES[n] || n;
    const m = rows.find((r) => norm(r.city) === n) || rows.find((r) => n.length > 3 && (norm(r.city).includes(n) || n.includes(norm(r.city))));
    if (m) return res.json({ location: { city: m.city, state: m.state }, exact: true });
    return res.json({ location: found, exact: false });
  }
  // 3) Nearest known city by coordinates
  const withPos = rows.filter((r) => COORDS[r.city]).map((r) => ({ ...r, lat: COORDS[r.city][0], lng: COORDS[r.city][1] }));
  if (withPos.length) {
    const best = withPos.reduce((b, r) => (km({ lat, lng }, r) < km({ lat, lng }, b) ? r : b));
    if (km({ lat, lng }, best) < 150) return res.json({ location: { city: best.city, state: best.state }, exact: false });
  }
  throw new HttpError(502, 'Could not detect your city. Please choose it from the list.');
});

// ---------- Support tickets ----------
router.get('/tickets', protect, async (req, res) => {
  res.json({ tickets: await Ticket.find({ user: req.user._id }).sort({ updatedAt: -1 }).select('-messages').lean() });
});
router.post('/tickets', protect, async (req, res) => {
  const { subject, category, message } = req.body || {};
  if (!subject || String(subject).trim().length < 4) throw new HttpError(400, 'Please enter a subject');
  if (!message || String(message).trim().length < 10) throw new HttpError(400, 'Please describe your issue (at least 10 characters)');
  const t = await Ticket.create({ user: req.user._id, subject: String(subject).trim(), category, messages: [{ from: 'user', author: req.user._id, text: String(message).trim() }] });
  res.status(201).json({ ticket: t });
});
router.get('/tickets/:id', protect, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, 'Ticket not found');
  const t = await Ticket.findOne({ _id: req.params.id, user: req.user._id }).lean();
  if (!t) throw new HttpError(404, 'Ticket not found');
  res.json({ ticket: t });
});
router.post('/tickets/:id/reply', protect, async (req, res) => {
  const text = String(req.body?.message || '').trim();
  if (!text) throw new HttpError(400, 'Message cannot be empty');
  const t = await Ticket.findOne({ _id: req.params.id, user: req.user._id });
  if (!t) throw new HttpError(404, 'Ticket not found');
  if (t.status === 'closed') throw new HttpError(400, 'This ticket is closed. Please open a new one.');
  t.messages.push({ from: 'user', author: req.user._id, text });
  t.status = 'open';
  t.lastReplyAt = new Date();
  await t.save();
  res.json({ ticket: t });
});

// ---------- Saved searches ----------
router.get('/saved-searches', protect, async (req, res) => {
  res.json({ searches: await SavedSearch.find({ user: req.user._id }).sort({ createdAt: -1 }).lean({ flattenMaps: true }) });
});
router.post('/saved-searches', protect, async (req, res) => {
  const { label, params } = req.body || {};
  if (!params || typeof params !== 'object') throw new HttpError(400, 'Nothing to save');
  if ((await SavedSearch.countDocuments({ user: req.user._id })) >= 30) throw new HttpError(400, 'You can save up to 30 searches');
  const clean = Object.fromEntries(Object.entries(params).filter(([k, v]) => /^[\w]+$/.test(k) && v !== '' && v != null && k !== 'page').map(([k, v]) => [k, String(v)]));
  const s = await SavedSearch.create({ user: req.user._id, label: String(label || clean.q || 'My search').slice(0, 80), params: clean });
  res.status(201).json({ search: s });
});
router.delete('/saved-searches/:id', protect, async (req, res) => {
  await SavedSearch.deleteOne({ _id: req.params.id, user: req.user._id });
  res.json({ ok: true });
});

module.exports = router;
