const router = require('express').Router();
const mongoose = require('mongoose');
const {
  User, Ad, Category, Report, Package, Banner, Order, Entitlement, Setting, Conversation, Message, Notification,
  Ticket, Page, Faq, Location, AdminRole, ActivityLog,
} = require('../models');
const { protect, adminOnly } = require('../middleware/auth');
const { HttpError, pagination, escapeRegex, pick } = require('../utils/http');
const notify = require('../utils/notify');
const audit = require('../utils/audit');
const { emitToUser } = require('../utils/socket');
const { markPaid } = require('../utils/premium');

const DAY = 864e5;
router.use(protect, adminOnly);

// ---------- Permissions ----------
async function permissionsOf(user) {
  if (!user.adminRole) return AdminRole.PERMISSIONS; // super admin
  const role = await AdminRole.findById(user.adminRole).lean();
  return role?.permissions || [];
}
const can = (perm) => async (req, _res, next) => {
  req.perms ||= await permissionsOf(req.user);
  if (!req.perms.includes(perm)) throw new HttpError(403, 'You do not have permission for this section');
  next();
};
const isId = (v) => mongoose.isValidObjectId(v);
const rx = (q) => new RegExp(escapeRegex(String(q).trim()), 'i');

function csv(res, name, header, rows) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${name}-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.send([header.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n'));
}

router.get('/me', async (req, res) => {
  const perms = await permissionsOf(req.user);
  const role = req.user.adminRole ? await AdminRole.findById(req.user.adminRole).select('name').lean() : null;
  res.json({ user: req.user.toPublic(), permissions: perms, roleName: role?.name || 'Super Admin', allPermissions: AdminRole.PERMISSIONS });
});

// ---------- Dashboard ----------
router.get('/stats', can('dashboard'), async (_req, res) => {
  const since = new Date(Date.now() - 29 * DAY);
  since.setHours(0, 0, 0, 0);
  const day = { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const [users, ads, byStatus, openReports, openTickets, revenue, revenueToday, byCategory, adsDaily, usersDaily, revDaily, latestAds, latestOrders, topCities, newUsersToday, featured] = await Promise.all([
    User.countDocuments(), Ad.countDocuments(),
    Ad.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Report.countDocuments({ status: 'open' }),
    Ticket.countDocuments({ status: { $in: ['open', 'pending'] } }),
    Order.aggregate([{ $match: { status: 'paid' } }, { $group: { _id: null, total: { $sum: '$total' }, n: { $sum: 1 } } }]),
    Order.aggregate([{ $match: { status: 'paid', paidAt: { $gte: today } } }, { $group: { _id: null, total: { $sum: '$total' } } }]),
    Ad.aggregate([{ $group: { _id: '$category', n: { $sum: 1 } } }, { $lookup: { from: 'categories', localField: '_id', foreignField: '_id', as: 'c' } }, { $project: { n: 1, name: { $first: '$c.name' } } }, { $sort: { n: -1 } }]),
    Ad.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: day, n: { $sum: 1 } } }]),
    User.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: day, n: { $sum: 1 } } }]),
    Order.aggregate([{ $match: { status: 'paid', createdAt: { $gte: since } } }, { $group: { _id: day, n: { $sum: '$total' } } }]),
    Ad.find().sort({ createdAt: -1 }).limit(6).populate('seller', 'name').populate('category', 'name').lean(),
    Order.find().sort({ createdAt: -1 }).limit(6).populate('user', 'name').lean(),
    Ad.aggregate([{ $match: { status: 'active' } }, { $group: { _id: '$location.city', n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 6 }]),
    User.countDocuments({ createdAt: { $gte: today } }),
    Ad.countDocuments({ isFeatured: true, status: 'active' }),
  ]);
  const days = [];
  for (let i = 0; i < 30; i++) {
    const key = new Date(since.getTime() + i * DAY).toISOString().slice(0, 10);
    days.push({ date: key, ads: adsDaily.find((x) => x._id === key)?.n || 0, users: usersDaily.find((x) => x._id === key)?.n || 0, revenue: revDaily.find((x) => x._id === key)?.n || 0 });
  }
  res.json({
    totals: {
      users, ads, openReports, openTickets, featured, newUsersToday,
      revenue: revenue[0]?.total || 0, paidOrders: revenue[0]?.n || 0, revenueToday: revenueToday[0]?.total || 0,
      ...Object.fromEntries(byStatus.map((s) => [s._id, s.n])),
      conversations: await Conversation.estimatedDocumentCount(),
    },
    byCategory: byCategory.map((c) => ({ name: c.name || 'Unknown', count: c.n })),
    topCities: topCities.map((c) => ({ city: c._id || 'Unknown', count: c.n })),
    daily: days, latestAds, latestOrders,
  });
});

// ---------- Users ----------
function userFilter(q) {
  const f = { role: 'user' };
  if (q.q) f.$or = [{ name: rx(q.q) }, { email: rx(q.q) }, { phone: rx(q.q) }];
  if (q.status === 'banned') f.isBanned = true;
  if (q.status === 'active') f.isBanned = false;
  if (q.status === 'verified') f.isVerified = true;
  if (q.accountType) f.accountType = q.accountType;
  if (q.city) f['location.city'] = rx(q.city);
  return f;
}
router.get('/users', can('users'), async (req, res) => {
  const { page, limit, skip } = pagination(req.query, 20, 100);
  const filter = userFilter(req.query);
  const sort = req.query.sort === 'oldest' ? { createdAt: 1 } : req.query.sort === 'name' ? { name: 1 } : { createdAt: -1 };
  const [users, total] = await Promise.all([User.find(filter).sort(sort).skip(skip).limit(limit).lean(), User.countDocuments(filter)]);
  const counts = await Ad.aggregate([{ $match: { seller: { $in: users.map((u) => u._id) } } }, { $group: { _id: '$seller', n: { $sum: 1 } } }]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  res.json({ users: users.map((u) => ({ ...u, adCount: map[String(u._id)] || 0 })), total, page, pages: Math.ceil(total / limit) });
});
router.get('/users/export', can('users'), async (req, res) => {
  const users = await User.find(userFilter(req.query)).sort({ createdAt: -1 }).limit(20000).lean();
  csv(res, 'users', ['Name', 'Email', 'Phone', 'City', 'Type', 'Verified', 'Banned', 'Joined'], users.map((u) => [u.name, u.email, u.phone, u.location?.city, u.accountType, u.isVerified, u.isBanned, u.createdAt?.toISOString()]));
});
router.get('/users/:id', can('users'), async (req, res) => {
  if (!isId(req.params.id)) throw new HttpError(404, 'User not found');
  const user = await User.findById(req.params.id).lean();
  if (!user) throw new HttpError(404, 'User not found');
  const [ads, orders, entitlements, reports] = await Promise.all([
    Ad.find({ seller: user._id }).sort({ createdAt: -1 }).limit(50).populate('category', 'name').lean(),
    Order.find({ user: user._id }).sort({ createdAt: -1 }).limit(50).lean(),
    Entitlement.find({ user: user._id }).sort({ expiresAt: -1 }).lean(),
    Report.countDocuments({ $or: [{ reportedUser: user._id }, { ad: { $in: (await Ad.find({ seller: user._id }).select('_id')).map((a) => a._id) } }] }),
  ]);
  delete user.password; delete user.otp;
  res.json({ user, ads, orders, entitlements, reportsAgainst: reports });
});
router.patch('/users/:id', can('users'), async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user || user.role === 'admin') throw new HttpError(404, 'User not found');
  const before = user.isBanned;
  Object.assign(user, pick(req.body || {}, ['isBanned', 'isVerified', 'name', 'accountType', 'businessName']));
  await user.save();
  if (user.isBanned && !before) {
    await Ad.updateMany({ seller: user._id, status: 'active' }, { status: 'inactive' });
    emitToUser(user._id, 'banned', {});
  }
  audit(req, 'users.update', user._id, JSON.stringify(pick(req.body || {}, ['isBanned', 'isVerified', 'accountType'])));
  res.json({ user: user.toPublic() });
});
router.post('/users/:id/credits', can('users'), async (req, res) => {
  const n = parseInt(req.body?.adSlots, 10);
  if (!(n > 0)) throw new HttpError(400, 'Enter number of ads');
  const ent = await Entitlement.create({ user: req.params.id, name: 'Granted by admin', total: n, remaining: n, expiresAt: new Date(Date.now() + (parseInt(req.body?.days, 10) || 30) * DAY) });
  notify(req.params.id, 'You received free ad credits', `${n} extra ads added to your account`, '/orders');
  audit(req, 'users.credits', req.params.id, `${n} ads`);
  res.status(201).json({ entitlement: ent });
});
router.delete('/users/:id', can('users'), async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user || user.role === 'admin') throw new HttpError(404, 'User not found');
  const convs = await Conversation.find({ $or: [{ buyer: user._id }, { seller: user._id }] }).select('_id');
  await Promise.all([
    Ad.deleteMany({ seller: user._id }),
    Message.deleteMany({ conversation: { $in: convs.map((c) => c._id) } }),
    Conversation.deleteMany({ _id: { $in: convs.map((c) => c._id) } }),
    Notification.deleteMany({ user: user._id }),
    Entitlement.deleteMany({ user: user._id }),
    user.deleteOne(),
  ]);
  audit(req, 'users.delete', user._id, user.name);
  res.json({ message: 'User deleted' });
});

// ---------- Admin users & roles ----------
router.get('/admins', can('admins'), async (_req, res) => {
  res.json({ admins: await User.find({ role: 'admin' }).populate('adminRole', 'name').sort({ createdAt: 1 }).lean(), roles: await AdminRole.find().sort({ name: 1 }).lean(), permissions: AdminRole.PERMISSIONS });
});
router.post('/admins', can('admins'), async (req, res) => {
  const { name, email, password, adminRole } = req.body || {};
  if (!name || !email || !password || password.length < 8) throw new HttpError(400, 'Name, email and a password of at least 8 characters are required');
  const exists = await User.findOne({ email: String(email).toLowerCase() });
  if (exists && exists.role === 'admin') throw new HttpError(409, 'This email is already an admin');
  const u = exists || new User({ email, name });
  Object.assign(u, { name, password, role: 'admin', adminRole: isId(adminRole) ? adminRole : null, isVerified: true });
  await u.save();
  audit(req, 'admins.create', u._id, email);
  res.status(201).json({ admin: u.toPublic() });
});
router.patch('/admins/:id', can('admins'), async (req, res) => {
  const u = await User.findOne({ _id: req.params.id, role: 'admin' });
  if (!u) throw new HttpError(404, 'Admin not found');
  if (String(u._id) === String(req.user._id) && req.body?.adminRole !== undefined) throw new HttpError(400, 'You cannot change your own role');
  if (req.body?.name) u.name = req.body.name;
  if (req.body?.adminRole !== undefined) u.adminRole = isId(req.body.adminRole) ? req.body.adminRole : null;
  if (req.body?.password) {
    if (req.body.password.length < 8) throw new HttpError(400, 'Password must be at least 8 characters');
    u.password = req.body.password;
  }
  await u.save();
  audit(req, 'admins.update', u._id);
  res.json({ admin: u.toPublic() });
});
router.delete('/admins/:id', can('admins'), async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) throw new HttpError(400, 'You cannot remove yourself');
  const u = await User.findOne({ _id: req.params.id, role: 'admin' });
  if (!u) throw new HttpError(404, 'Admin not found');
  if (!u.adminRole && (await User.countDocuments({ role: 'admin', adminRole: null })) <= 1) throw new HttpError(400, 'At least one super admin is required');
  u.role = 'user'; u.adminRole = null;
  await u.save();
  audit(req, 'admins.remove', u._id);
  res.json({ message: 'Admin access removed' });
});
router.post('/roles', can('admins'), async (req, res) => {
  const role = await AdminRole.create(pick(req.body || {}, ['name', 'description', 'permissions']));
  audit(req, 'roles.create', role._id, role.name);
  res.status(201).json({ role });
});
router.put('/roles/:id', can('admins'), async (req, res) => {
  const role = await AdminRole.findByIdAndUpdate(req.params.id, pick(req.body || {}, ['name', 'description', 'permissions']), { new: true, runValidators: true });
  if (!role) throw new HttpError(404, 'Role not found');
  audit(req, 'roles.update', role._id, role.name);
  res.json({ role });
});
router.delete('/roles/:id', can('admins'), async (req, res) => {
  if (await User.exists({ adminRole: req.params.id })) throw new HttpError(400, 'Role is assigned to admins');
  await AdminRole.findByIdAndDelete(req.params.id);
  audit(req, 'roles.delete', req.params.id);
  res.json({ message: 'Role deleted' });
});

// ---------- Ads ----------
function adFilter(q) {
  const f = {};
  if (q.status) f.status = q.status;
  if (q.featured === 'true') f.isFeatured = true;
  if (q.reported === 'true') f._reported = true;
  if (q.category && isId(q.category)) f.category = q.category;
  if (q.seller && isId(q.seller)) f.seller = q.seller;
  if (q.city) f['location.city'] = rx(q.city);
  if (q.q) f.title = rx(q.q);
  return f;
}
router.get('/ads', can('ads'), async (req, res) => {
  const { page, limit, skip } = pagination(req.query, 20, 100);
  const filter = adFilter(req.query);
  if (filter._reported) {
    delete filter._reported;
    filter._id = { $in: await Report.distinct('ad', { status: 'open', ad: { $ne: null } }) };
  }
  const sort = { newest: { createdAt: -1 }, oldest: { createdAt: 1 }, price: { price: -1 }, views: { views: -1 } }[req.query.sort] || { createdAt: -1 };
  const [ads, total] = await Promise.all([
    Ad.find(filter).sort(sort).skip(skip).limit(limit).populate('seller', 'name email phone').populate('category', 'name').populate('subcategory', 'name').lean({ flattenMaps: true }),
    Ad.countDocuments(filter),
  ]);
  res.json({ ads, total, page, pages: Math.ceil(total / limit) });
});
router.get('/ads/export', can('ads'), async (req, res) => {
  const f = adFilter(req.query); delete f._reported;
  const ads = await Ad.find(f).sort({ createdAt: -1 }).limit(20000).populate('seller', 'name phone email').populate('category', 'name').lean();
  csv(res, 'ads', ['ID', 'Title', 'Price', 'Category', 'City', 'Status', 'Featured', 'Views', 'Seller', 'Phone', 'Posted'], ads.map((a) => [a._id, a.title, a.price, a.category?.name, a.location?.city, a.status, a.isFeatured, a.views, a.seller?.name, a.seller?.phone, a.createdAt?.toISOString()]));
});

async function applyAdAction(req, ad, body) {
  const { status, rejectReason, isFeatured, featuredDays, bump, isUrgent } = body;
  const prev = ad.status;
  if (status) ad.status = status;
  if (status === 'rejected') ad.rejectReason = rejectReason || 'Does not follow our posting rules';
  if (status === 'active') {
    ad.rejectReason = '';
    if (!ad.expiresAt || ad.expiresAt < new Date()) {
      const s = await Setting.get();
      ad.expiresAt = new Date(Date.now() + s.adExpiryDays * DAY);
    }
  }
  if (isFeatured !== undefined) {
    ad.isFeatured = !!isFeatured;
    ad.featuredUntil = isFeatured ? new Date(Date.now() + (Number(featuredDays) || 7) * DAY) : null;
  }
  if (isUrgent !== undefined) ad.isUrgent = !!isUrgent;
  if (bump) ad.bumpedAt = new Date();
  await ad.save();
  if (status && status !== prev) {
    if (status === 'active') notify(ad.seller, 'Your ad has been approved', ad.title, `/item/${ad._id}`, { email: { event: 'adStatus', subject: 'Your ad is live on BuySellAdda', html: `<p>Good news! Your ad <b>${ad.title}</b> has been approved and is now live.</p><p>Tip: Feature your ad to reach up to 10x more buyers.</p>`, cta: { href: `/item/${ad._id}`, label: 'View your ad' } } });
    if (status === 'rejected') notify(ad.seller, 'Your ad was rejected', `${ad.title}: ${ad.rejectReason}`, '/my-ads', { email: { event: 'adStatus', subject: 'Your ad needs changes', html: `<p>Your ad <b>${ad.title}</b> was not approved.</p><p><b>Reason:</b> ${ad.rejectReason}</p><p>Please edit the ad and submit it again.</p>`, cta: { href: '/my-ads', label: 'Edit my ad' } } });
  }
}
router.patch('/ads/:id', can('ads'), async (req, res) => {
  const ad = await Ad.findById(req.params.id);
  if (!ad) throw new HttpError(404, 'Ad not found');
  await applyAdAction(req, ad, req.body || {});
  audit(req, 'ads.update', ad._id, JSON.stringify(pick(req.body || {}, ['status', 'isFeatured', 'bump', 'isUrgent'])));
  res.json({ ad });
});
router.post('/ads/bulk', can('ads'), async (req, res) => {
  const { ids, action, rejectReason } = req.body || {};
  if (!Array.isArray(ids) || !ids.length) throw new HttpError(400, 'Select at least one ad');
  const map = { approve: { status: 'active' }, reject: { status: 'rejected', rejectReason }, deactivate: { status: 'inactive' }, feature: { isFeatured: true, featuredDays: 7 }, unfeature: { isFeatured: false }, bump: { bump: true } };
  let n = 0;
  if (action === 'delete') {
    const r = await Ad.deleteMany({ _id: { $in: ids.filter(isId) } });
    n = r.deletedCount;
  } else {
    if (!map[action]) throw new HttpError(400, 'Invalid action');
    for (const ad of await Ad.find({ _id: { $in: ids.filter(isId) } })) { await applyAdAction(req, ad, map[action]); n++; }
  }
  audit(req, `ads.bulk.${action}`, '', `${n} ads`);
  res.json({ message: `${n} ads updated` });
});
router.delete('/ads/:id', can('ads'), async (req, res) => {
  const ad = await Ad.findByIdAndDelete(req.params.id);
  if (!ad) throw new HttpError(404, 'Ad not found');
  await User.updateMany({ favorites: ad._id }, { $pull: { favorites: ad._id } });
  notify(ad.seller, 'Your ad was removed', `${ad.title} was removed by our team`, '/my-ads');
  audit(req, 'ads.delete', ad._id, ad.title);
  res.json({ message: 'Ad deleted' });
});

// ---------- Categories ----------
const slugify = (s) => String(s).toLowerCase().trim().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const CAT_FIELDS = ['name', 'icon', 'image', 'iconImage', 'fields', 'order', 'isActive', 'freeAdLimit', 'color'];
router.get('/categories', can('categories'), async (_req, res) => {
  const [cats, counts] = await Promise.all([
    Category.find().sort({ order: 1, name: 1 }).lean(),
    Ad.aggregate([{ $group: { _id: { c: '$category', s: '$subcategory' }, n: { $sum: 1 } } }]),
  ]);
  const n = {};
  for (const c of counts) { n[String(c._id.c)] = (n[String(c._id.c)] || 0) + c.n; if (c._id.s) n[String(c._id.s)] = (n[String(c._id.s)] || 0) + c.n; }
  res.json({ categories: cats.map((c) => ({ ...c, adCount: n[String(c._id)] || 0 })) });
});
router.post('/categories', can('categories'), async (req, res) => {
  const b = req.body || {};
  if (!b.name) throw new HttpError(400, 'Name is required');
  const cat = await Category.create({ ...pick(b, CAT_FIELDS), parent: b.parent || null, slug: slugify(b.slug || b.name) });
  audit(req, 'categories.create', cat._id, cat.name);
  res.status(201).json({ category: cat });
});
router.put('/categories/:id', can('categories'), async (req, res) => {
  const cat = await Category.findById(req.params.id);
  if (!cat) throw new HttpError(404, 'Category not found');
  const b = req.body || {};
  Object.assign(cat, pick(b, CAT_FIELDS));
  if (b.freeAdLimit === '' ) cat.freeAdLimit = null;
  if (b.slug) cat.slug = slugify(b.slug);
  if (b.parent !== undefined) {
    if (b.parent && String(b.parent) === String(cat._id)) throw new HttpError(400, 'Category cannot be its own parent');
    cat.parent = b.parent || null;
  }
  await cat.save();
  audit(req, 'categories.update', cat._id, cat.name);
  res.json({ category: cat });
});
router.delete('/categories/:id', can('categories'), async (req, res) => {
  const id = req.params.id;
  if (await Ad.exists({ $or: [{ category: id }, { subcategory: id }] })) throw new HttpError(400, 'Category has ads. Hide it instead of deleting.');
  if (await Category.exists({ parent: id })) throw new HttpError(400, 'Delete its sub categories first');
  await Category.findByIdAndDelete(id);
  audit(req, 'categories.delete', id);
  res.json({ message: 'Category deleted' });
});

// ---------- Reports ----------
router.get('/reports', can('reports'), async (req, res) => {
  const { page, limit, skip } = pagination(req.query, 20, 100);
  const filter = req.query.status ? { status: req.query.status } : {};
  const [reports, total] = await Promise.all([
    Report.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('ad', 'title status images').populate('reporter', 'name email phone').populate('reportedUser', 'name email phone isBanned').lean(),
    Report.countDocuments(filter),
  ]);
  res.json({ reports, total, page, pages: Math.ceil(total / limit) });
});
router.patch('/reports/:id', can('reports'), async (req, res) => {
  const report = await Report.findById(req.params.id);
  if (!report) throw new HttpError(404, 'Report not found');
  const { status, action } = req.body || {};
  if (status) report.status = status;
  if (action === 'deactivate_ad' && report.ad) await Ad.updateOne({ _id: report.ad }, { status: 'inactive' });
  if (action === 'ban_user') {
    const uid = report.reportedUser || (await Ad.findById(report.ad))?.seller;
    if (uid) {
      await User.updateOne({ _id: uid, role: 'user' }, { isBanned: true });
      await Ad.updateMany({ seller: uid, status: 'active' }, { status: 'inactive' });
      emitToUser(uid, 'banned', {});
    }
  }
  await report.save();
  audit(req, 'reports.update', report._id, `${status || ''} ${action || ''}`);
  res.json({ report });
});

// ---------- Orders / payments ----------
function orderFilter(q) {
  const f = {};
  if (q.status) f.status = q.status;
  if (q.gateway) f.gateway = q.gateway;
  if (q.q) f.$or = [{ orderNo: rx(q.q) }, { paymentId: rx(q.q) }];
  if (q.from) f.createdAt = { ...f.createdAt, $gte: new Date(q.from) };
  if (q.to) f.createdAt = { ...f.createdAt, $lte: new Date(new Date(q.to).getTime() + DAY) };
  return f;
}
router.get('/orders', can('orders'), async (req, res) => {
  const { page, limit, skip } = pagination(req.query, 20, 100);
  const filter = orderFilter(req.query);
  const [orders, total, sum] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('user', 'name email phone').populate('ad', 'title').lean(),
    Order.countDocuments(filter),
    Order.aggregate([{ $match: { ...filter, status: 'paid' } }, { $group: { _id: null, t: { $sum: '$total' } } }]),
  ]);
  res.json({ orders, total, page, pages: Math.ceil(total / limit), paidTotal: sum[0]?.t || 0 });
});
router.get('/orders/export', can('orders'), async (req, res) => {
  const orders = await Order.find(orderFilter(req.query)).sort({ createdAt: -1 }).limit(20000).populate('user', 'name phone email').lean();
  csv(res, 'orders', ['Order', 'Date', 'Customer', 'Phone', 'Package', 'Amount', 'GST', 'Total', 'Status', 'Gateway', 'Payment ID'], orders.map((o) => [o.orderNo, o.createdAt?.toISOString(), o.user?.name, o.user?.phone, o.packageSnapshot?.name, o.amount, o.tax, o.total, o.status, o.gateway, o.paymentId]));
});
router.patch('/orders/:id', can('orders'), async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new HttpError(404, 'Order not found');
  const { status, note } = req.body || {};
  if (note !== undefined) order.note = note;
  if (status === 'paid' && order.status !== 'paid') {
    order.gateway = order.gateway === 'razorpay' ? 'razorpay' : 'manual';
    await order.save();
    await markPaid(order, order.paymentId || `MANUAL-${Date.now()}`);
  } else if (status && ['refunded', 'cancelled', 'failed'].includes(status)) {
    order.status = status;
    await order.save();
  } else await order.save();
  audit(req, 'orders.update', order._id, `${order.orderNo} ${status || ''}`);
  res.json({ order: await Order.findById(order._id) });
});

// ---------- Tickets ----------
router.get('/tickets', can('tickets'), async (req, res) => {
  const { page, limit, skip } = pagination(req.query, 20, 100);
  const f = {};
  if (req.query.status) f.status = req.query.status;
  if (req.query.q) f.$or = [{ subject: rx(req.query.q) }, { ticketNo: rx(req.query.q) }];
  const [tickets, total] = await Promise.all([Ticket.find(f).sort({ lastReplyAt: -1 }).skip(skip).limit(limit).populate('user', 'name email phone').lean(), Ticket.countDocuments(f)]);
  res.json({ tickets, total, page, pages: Math.ceil(total / limit) });
});
router.get('/tickets/:id', can('tickets'), async (req, res) => {
  const t = await Ticket.findById(req.params.id).populate('user', 'name email phone').lean();
  if (!t) throw new HttpError(404, 'Ticket not found');
  res.json({ ticket: t });
});
router.post('/tickets/:id/reply', can('tickets'), async (req, res) => {
  const t = await Ticket.findById(req.params.id);
  if (!t) throw new HttpError(404, 'Ticket not found');
  const text = String(req.body?.message || '').trim();
  if (text) t.messages.push({ from: 'admin', author: req.user._id, text });
  t.status = req.body?.status || (text ? 'pending' : t.status);
  t.lastReplyAt = new Date();
  await t.save();
  if (text) notify(t.user, `Support replied: ${t.subject}`, text.slice(0, 120), `/support/${t._id}`, { email: { event: 'tickets', purpose: 'support', subject: `Re: ${t.subject} [#${t.ticketNo}]`, html: `<p>Our support team replied to your ticket <b>#${t.ticketNo}</b>:</p><blockquote style="border-left:4px solid #0057e0;margin:0;padding:8px 14px;background:#f1f5f9">${text.replace(/</g, '&lt;').replace(/\n/g, '<br>')}</blockquote>`, cta: { href: `/support/${t._id}`, label: 'View ticket' } } });
  audit(req, 'tickets.reply', t._id, t.status);
  res.json({ ticket: t });
});

// ---------- Simple CRUD modules ----------
function crud(path, Model, fields, perm, sort = { createdAt: -1 }) {
  router.get(`/${path}`, can(perm), async (_req, res) => res.json({ items: await Model.find().sort(sort).lean() }));
  router.post(`/${path}`, can(perm), async (req, res) => {
    const item = await Model.create(pick(req.body || {}, fields));
    audit(req, `${path}.create`, item._id);
    res.status(201).json({ item });
  });
  router.put(`/${path}/:id`, can(perm), async (req, res) => {
    const item = await Model.findByIdAndUpdate(req.params.id, pick(req.body || {}, fields), { new: true, runValidators: true });
    if (!item) throw new HttpError(404, 'Not found');
    audit(req, `${path}.update`, item._id);
    res.json({ item });
  });
  router.delete(`/${path}/:id`, can(perm), async (req, res) => {
    if (!(await Model.findByIdAndDelete(req.params.id))) throw new HttpError(404, 'Not found');
    audit(req, `${path}.delete`, req.params.id);
    res.json({ message: 'Deleted' });
  });
}
crud('packages', Package, ['name', 'description', 'type', 'price', 'mrp', 'durationDays', 'boostCount', 'boostEveryDays', 'adSlots', 'categories', 'features', 'badge', 'isPopular', 'order', 'isActive'], 'packages', { order: 1, price: 1 });
crud('banners', Banner, ['title', 'subtitle', 'buttonText', 'image', 'mobileImage', 'link', 'placement', 'platform', 'animation', 'isSponsored', 'startAt', 'endAt', 'order', 'isActive'], 'banners', { placement: 1, order: 1 });
crud('pages', Page, ['slug', 'title', 'content', 'showInFooter', 'isPublished'], 'pages', { title: 1 });
crud('faqs', Faq, ['question', 'answer', 'group', 'order', 'isActive'], 'faqs', { group: 1, order: 1 });

// ---------- Locations ----------
router.get('/locations', can('locations'), async (req, res) => {
  const f = {};
  if (req.query.state) f.state = req.query.state;
  if (req.query.q) f.$or = [{ city: rx(req.query.q) }, { state: rx(req.query.q) }];
  const items = await Location.find(f).sort({ state: 1, city: 1 }).lean();
  const counts = await Ad.aggregate([{ $group: { _id: '$location.city', n: { $sum: 1 } } }]);
  const m = Object.fromEntries(counts.map((c) => [c._id, c.n]));
  res.json({ items: items.map((l) => ({ ...l, adCount: m[l.city] || 0 })), states: await Location.distinct('state') });
});
router.post('/locations', can('locations'), async (req, res) => {
  const item = await Location.create(pick(req.body || {}, ['state', 'city', 'isPopular', 'isActive']));
  audit(req, 'locations.create', item._id, `${item.city}, ${item.state}`);
  res.status(201).json({ item });
});
router.put('/locations/:id', can('locations'), async (req, res) => {
  const item = await Location.findByIdAndUpdate(req.params.id, pick(req.body || {}, ['state', 'city', 'isPopular', 'isActive']), { new: true, runValidators: true });
  if (!item) throw new HttpError(404, 'Not found');
  audit(req, 'locations.update', item._id);
  res.json({ item });
});
router.delete('/locations/:id', can('locations'), async (req, res) => {
  await Location.findByIdAndDelete(req.params.id);
  audit(req, 'locations.delete', req.params.id);
  res.json({ message: 'Deleted' });
});

// ---------- Settings (incl. payment gateway & SMS) ----------
const MASK = '••••••••';
function settingsView(s) {
  const o = s.toObject();
  for (const k of ['razorpayKeySecret', 'razorpayWebhookSecret']) o.payment[k] = o.payment[k] ? MASK : '';
  o.sms.msg91AuthKey = o.sms.msg91AuthKey ? MASK : '';
  return o;
}
router.get('/settings', can('settings'), async (_req, res) => res.json({ settings: settingsView(await Setting.get()) }));
router.put('/settings', can('settings'), async (req, res) => {
  const s = await Setting.get();
  const b = req.body || {};
  Object.assign(s, pick(b, ['siteName', 'tagline', 'supportEmail', 'supportPhone', 'address', 'autoApproveAds', 'adExpiryDays', 'maxImagesPerAd', 'freeAdsPerCategory', 'maintenanceMode', 'blockedKeywords']));
  if (b.social) s.social = { ...s.social, ...b.social };
  if (b.appLinks) s.appLinks = { ...s.appLinks, ...b.appLinks };
  if (b.seo) s.seo = { ...s.seo, ...b.seo };
  if (b.payment) {
    req.perms ||= await permissionsOf(req.user);
    if (!req.perms.includes('payments')) throw new HttpError(403, 'You do not have permission to change payment settings');
    for (const k of ['mode', 'razorpayKeyId', 'gstPercent', 'businessName', 'gstin']) if (b.payment[k] !== undefined) s.payment[k] = b.payment[k];
    for (const k of ['razorpayKeySecret', 'razorpayWebhookSecret']) if (b.payment[k] !== undefined && b.payment[k] !== MASK) s.payment[k] = b.payment[k];
    if (s.payment.mode === 'razorpay' && (!s.payment.razorpayKeyId || !s.payment.razorpayKeySecret)) throw new HttpError(400, 'Enter Razorpay Key ID and Key Secret to enable live payments');
  }
  if (b.sms) {
    for (const k of ['provider', 'msg91TemplateId']) if (b.sms[k] !== undefined) s.sms[k] = b.sms[k];
    if (b.sms.msg91AuthKey !== undefined && b.sms.msg91AuthKey !== MASK) s.sms.msg91AuthKey = b.sms.msg91AuthKey;
  }
  if (Array.isArray(b.blockedKeywords)) s.blockedKeywords = b.blockedKeywords.map((w) => String(w).trim().toLowerCase()).filter(Boolean).slice(0, 500);
  await s.save();
  audit(req, 'settings.update', '', Object.keys(b).join(','));
  res.json({ settings: settingsView(s) });
});
router.post('/settings/test-razorpay', can('payments'), async (_req, res) => {
  const s = await Setting.get();
  const { razorpayKeyId: id, razorpayKeySecret: secret } = s.payment;
  if (!id || !secret) throw new HttpError(400, 'Save Key ID and Key Secret first');
  const r = await fetch('https://api.razorpay.com/v1/orders?count=1', { headers: { Authorization: 'Basic ' + Buffer.from(`${id}:${secret}`).toString('base64') } });
  if (!r.ok) throw new HttpError(400, `Razorpay rejected the keys (HTTP ${r.status})`);
  res.json({ message: `Connected to Razorpay (${id.startsWith('rzp_live') ? 'LIVE' : 'TEST'} mode keys)` });
});

// ---------- Notifications ----------
router.post('/notify', can('notifications'), async (req, res) => {
  const { title, body = '', link = '', audience = 'all', city } = req.body || {};
  if (!title) throw new HttpError(400, 'Title is required');
  const f = { isBanned: false, role: 'user' };
  if (audience === 'business') f.accountType = 'business';
  if (audience === 'city' && city) f['location.city'] = rx(city);
  const users = await User.find(f).select('_id').lean();
  if (users.length) await Notification.insertMany(users.map((u) => ({ user: u._id, title, body, link })));
  users.forEach((u) => emitToUser(u._id, 'notification', { title, body, link }));
  const push = await require('./adminIntegrations').pushAll(f, { title, body, link, image: req.body?.image || '' }).catch(() => ({ sent: 0 }));
  audit(req, 'notifications.broadcast', '', `${title} -> ${users.length}`);
  res.json({ message: `Sent to ${users.length} users (${push.sent} push notifications delivered)` });
});
router.get('/notifications/history', can('notifications'), async (_req, res) => {
  const rows = await ActivityLog.find({ action: 'notifications.broadcast' }).sort({ createdAt: -1 }).limit(30).populate('admin', 'name').lean();
  res.json({ items: rows });
});

// ---------- Activity logs ----------
router.get('/logs', can('logs'), async (req, res) => {
  const { page, limit, skip } = pagination(req.query, 30, 100);
  const f = req.query.q ? { action: rx(req.query.q) } : {};
  const [items, total] = await Promise.all([ActivityLog.find(f).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('admin', 'name email').lean(), ActivityLog.countDocuments(f)]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

// Sidebar badge counts
router.get('/counts', async (_req, res) => {
  const [pendingAds, openReports, openTickets, newOrders] = await Promise.all([
    Ad.countDocuments({ status: 'pending' }), Report.countDocuments({ status: 'open' }),
    Ticket.countDocuments({ status: 'open' }), Order.countDocuments({ status: 'paid', createdAt: { $gte: new Date(Date.now() - DAY) } }),
  ]);
  res.json({ pendingAds, openReports, openTickets, newOrders });
});

module.exports = router;
