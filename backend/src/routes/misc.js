const router = require('express').Router();
const mongoose = require('mongoose');
const { Report, Notification, Banner, Setting, Ad, User, Page, Faq, Location, Ticket, SavedSearch } = require('../models');
const { protect } = require('../middleware/auth');
const { HttpError } = require('../utils/http');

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
