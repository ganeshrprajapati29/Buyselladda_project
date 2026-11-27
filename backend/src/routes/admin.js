const router = require('express').Router();
const { User, Ad, Category, Report, Package, Banner, Transaction, Setting, Conversation, Message, Notification } = require('../models');
const { protect, adminOnly } = require('../middleware/auth');
const { HttpError, pagination, escapeRegex, pick } = require('../utils/http');
const notify = require('../utils/notify');
const { emitToUser } = require('../utils/socket');

router.use(protect, adminOnly);

// ---------- Dashboard ----------
router.get('/stats', async (_req, res) => {
  const since = new Date(Date.now() - 13 * 24 * 3600 * 1000);
  since.setHours(0, 0, 0, 0);
  const day = { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } };
  const [users, ads, byStatus, openReports, revenue, byCategory, adsDaily, usersDaily, latestAds] = await Promise.all([
    User.countDocuments(),
    Ad.countDocuments(),
    Ad.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Report.countDocuments({ status: 'open' }),
    Transaction.aggregate([{ $match: { status: 'paid' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    Ad.aggregate([
      { $group: { _id: '$category', n: { $sum: 1 } } },
      { $lookup: { from: 'categories', localField: '_id', foreignField: '_id', as: 'c' } },
      { $project: { n: 1, name: { $first: '$c.name' } } },
      { $sort: { n: -1 } },
    ]),
    Ad.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: day, n: { $sum: 1 } } }]),
    User.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: day, n: { $sum: 1 } } }]),
    Ad.find().sort({ createdAt: -1 }).limit(6).populate('seller', 'name').populate('category', 'name').lean(),
  ]);
  const days = [];
  for (let i = 0; i < 14; i++) {
    const d = new Date(since.getTime() + i * 24 * 3600 * 1000);
    const key = d.toISOString().slice(0, 10);
    days.push({
      date: key,
      ads: adsDaily.find((x) => x._id === key)?.n || 0,
      users: usersDaily.find((x) => x._id === key)?.n || 0,
    });
  }
  res.json({
    totals: {
      users, ads, openReports,
      revenue: revenue[0]?.total || 0,
      ...Object.fromEntries(byStatus.map((s) => [s._id, s.n])),
      conversations: await Conversation.estimatedDocumentCount(),
    },
    byCategory: byCategory.map((c) => ({ name: c.name || 'Unknown', count: c.n })),
    daily: days,
    latestAds,
  });
});

// ---------- Users ----------
router.get('/users', async (req, res) => {
  const { page, limit, skip } = pagination(req.query, 20, 100);
  const filter = {};
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }
  if (req.query.status === 'banned') filter.isBanned = true;
  if (req.query.role) filter.role = req.query.role;
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);
  const counts = await Ad.aggregate([
    { $match: { seller: { $in: users.map((u) => u._id) } } },
    { $group: { _id: '$seller', n: { $sum: 1 } } },
  ]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  res.json({ users: users.map((u) => ({ ...u, adCount: map[String(u._id)] || 0 })), total, page, pages: Math.ceil(total / limit) });
});

router.patch('/users/:id', async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new HttpError(404, 'User not found');
  if (String(user._id) === String(req.user._id) && (req.body.isBanned || req.body.role === 'user')) {
    throw new HttpError(400, 'You cannot ban or demote yourself');
  }
  Object.assign(user, pick(req.body || {}, ['isBanned', 'role', 'isVerified', 'name']));
  await user.save();
  if (user.isBanned) {
    await Ad.updateMany({ seller: user._id, status: 'active' }, { status: 'inactive' });
    emitToUser(user._id, 'banned', {});
  }
  res.json({ user: user.toPublic() });
});

router.delete('/users/:id', async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) throw new HttpError(400, 'You cannot delete yourself');
  const user = await User.findById(req.params.id);
  if (!user) throw new HttpError(404, 'User not found');
  const convs = await Conversation.find({ $or: [{ buyer: user._id }, { seller: user._id }] }).select('_id');
  await Promise.all([
    Ad.deleteMany({ seller: user._id }),
    Message.deleteMany({ conversation: { $in: convs.map((c) => c._id) } }),
    Conversation.deleteMany({ _id: { $in: convs.map((c) => c._id) } }),
    Notification.deleteMany({ user: user._id }),
    user.deleteOne(),
  ]);
  res.json({ message: 'User deleted' });
});

// ---------- Ads ----------
router.get('/ads', async (req, res) => {
  const { page, limit, skip } = pagination(req.query, 20, 100);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.featured === 'true') filter.isFeatured = true;
  if (req.query.category) filter.category = req.query.category;
  if (req.query.q) filter.title = new RegExp(escapeRegex(req.query.q), 'i');
  const [ads, total] = await Promise.all([
    Ad.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit)
      .populate('seller', 'name email phone').populate('category', 'name').lean(),
    Ad.countDocuments(filter),
  ]);
  res.json({ ads, total, page, pages: Math.ceil(total / limit) });
});

router.patch('/ads/:id', async (req, res) => {
  const ad = await Ad.findById(req.params.id);
  if (!ad) throw new HttpError(404, 'Ad not found');
  const { status, rejectReason, isFeatured, featuredDays } = req.body || {};
  const prev = ad.status;
  if (status) ad.status = status;
  if (status === 'rejected') ad.rejectReason = rejectReason || 'Does not follow our posting rules';
  if (status === 'active') {
    ad.rejectReason = '';
    if (!ad.expiresAt || ad.expiresAt < new Date()) {
      const s = await Setting.get();
      ad.expiresAt = new Date(Date.now() + s.adExpiryDays * 24 * 3600 * 1000);
    }
  }
  if (isFeatured !== undefined) {
    ad.isFeatured = !!isFeatured;
    ad.featuredUntil = isFeatured ? new Date(Date.now() + (Number(featuredDays) || 7) * 24 * 3600 * 1000) : null;
  }
  await ad.save();
  if (status && status !== prev) {
    if (status === 'active') notify(ad.seller, 'Your ad has been approved', ad.title, `/item/${ad._id}`);
    if (status === 'rejected') notify(ad.seller, 'Your ad was rejected', `${ad.title}: ${ad.rejectReason}`, '/my-ads');
  }
  res.json({ ad });
});

router.delete('/ads/:id', async (req, res) => {
  const ad = await Ad.findByIdAndDelete(req.params.id);
  if (!ad) throw new HttpError(404, 'Ad not found');
  await User.updateMany({ favorites: ad._id }, { $pull: { favorites: ad._id } });
  notify(ad.seller, 'Your ad was removed', `${ad.title} was removed by our team`, '/my-ads');
  res.json({ message: 'Ad deleted' });
});

// ---------- Categories ----------
function slugify(s) {
  return String(s).toLowerCase().trim().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

router.get('/categories', async (_req, res) => {
  const cats = await Category.find().sort({ order: 1, name: 1 }).lean();
  res.json({ categories: cats });
});

router.post('/categories', async (req, res) => {
  const b = req.body || {};
  if (!b.name) throw new HttpError(400, 'Name is required');
  const cat = await Category.create({
    ...pick(b, ['name', 'icon', 'image', 'fields', 'order', 'isActive']),
    parent: b.parent || null,
    slug: b.slug ? slugify(b.slug) : slugify(b.name),
  });
  res.status(201).json({ category: cat });
});

router.put('/categories/:id', async (req, res) => {
  const cat = await Category.findById(req.params.id);
  if (!cat) throw new HttpError(404, 'Category not found');
  const b = req.body || {};
  Object.assign(cat, pick(b, ['name', 'icon', 'image', 'fields', 'order', 'isActive']));
  if (b.slug) cat.slug = slugify(b.slug);
  if (b.parent !== undefined) {
    if (b.parent && String(b.parent) === String(cat._id)) throw new HttpError(400, 'Category cannot be its own parent');
    cat.parent = b.parent || null;
  }
  await cat.save();
  res.json({ category: cat });
});

router.delete('/categories/:id', async (req, res) => {
  const id = req.params.id;
  const inUse = await Ad.exists({ $or: [{ category: id }, { subcategory: id }] });
  if (inUse) throw new HttpError(400, 'Category has ads. Deactivate it instead of deleting.');
  if (await Category.exists({ parent: id })) throw new HttpError(400, 'Delete its sub categories first');
  await Category.findByIdAndDelete(id);
  res.json({ message: 'Category deleted' });
});

// ---------- Reports ----------
router.get('/reports', async (req, res) => {
  const { page, limit, skip } = pagination(req.query, 20, 100);
  const filter = req.query.status ? { status: req.query.status } : {};
  const [reports, total] = await Promise.all([
    Report.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit)
      .populate('ad', 'title status images').populate('reporter', 'name email phone')
      .populate('reportedUser', 'name email phone isBanned').lean(),
    Report.countDocuments(filter),
  ]);
  res.json({ reports, total, page, pages: Math.ceil(total / limit) });
});

router.patch('/reports/:id', async (req, res) => {
  const report = await Report.findById(req.params.id);
  if (!report) throw new HttpError(404, 'Report not found');
  const { status, action } = req.body || {};
  if (status) report.status = status;
  if (action === 'deactivate_ad' && report.ad) await Ad.updateOne({ _id: report.ad }, { status: 'inactive' });
  if (action === 'ban_user') {
    const uid = report.reportedUser || (await Ad.findById(report.ad))?.seller;
    if (uid) {
      await User.updateOne({ _id: uid }, { isBanned: true });
      await Ad.updateMany({ seller: uid, status: 'active' }, { status: 'inactive' });
    }
  }
  await report.save();
  res.json({ report });
});

// ---------- Packages / Banners (simple CRUD) ----------
function crud(path, Model, fields) {
  router.get(`/${path}`, async (_req, res) => res.json({ items: await Model.find().sort({ createdAt: -1 }).lean() }));
  router.post(`/${path}`, async (req, res) => res.status(201).json({ item: await Model.create(pick(req.body || {}, fields)) }));
  router.put(`/${path}/:id`, async (req, res) => {
    const item = await Model.findByIdAndUpdate(req.params.id, pick(req.body || {}, fields), { new: true, runValidators: true });
    if (!item) throw new HttpError(404, 'Not found');
    res.json({ item });
  });
  router.delete(`/${path}/:id`, async (req, res) => {
    if (!(await Model.findByIdAndDelete(req.params.id))) throw new HttpError(404, 'Not found');
    res.json({ message: 'Deleted' });
  });
}
crud('packages', Package, ['name', 'description', 'price', 'durationDays', 'isActive']);
crud('banners', Banner, ['title', 'image', 'link', 'order', 'isActive']);

// ---------- Transactions ----------
router.get('/transactions', async (req, res) => {
  const { page, limit, skip } = pagination(req.query, 20, 100);
  const [items, total] = await Promise.all([
    Transaction.find().sort({ createdAt: -1 }).skip(skip).limit(limit)
      .populate('user', 'name email phone').populate('ad', 'title').populate('package', 'name').lean(),
    Transaction.countDocuments(),
  ]);
  res.json({ transactions: items, total, page, pages: Math.ceil(total / limit) });
});

// ---------- Settings ----------
router.get('/settings', async (_req, res) => res.json({ settings: await Setting.get() }));
router.put('/settings', async (req, res) => {
  const s = await Setting.get();
  Object.assign(s, pick(req.body || {}, ['siteName', 'autoApproveAds', 'adExpiryDays', 'maxImagesPerAd', 'supportEmail', 'supportPhone']));
  await s.save();
  res.json({ settings: s });
});

// ---------- Broadcast notification ----------
router.post('/notify', async (req, res) => {
  const { title, body = '', link = '' } = req.body || {};
  if (!title) throw new HttpError(400, 'Title is required');
  const users = await User.find({ isBanned: false }).select('_id').lean();
  await Notification.insertMany(users.map((u) => ({ user: u._id, title, body, link })));
  users.forEach((u) => emitToUser(u._id, 'notification', { title, body, link }));
  res.json({ message: `Sent to ${users.length} users` });
});

module.exports = router;
