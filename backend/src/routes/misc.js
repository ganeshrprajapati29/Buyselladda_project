const router = require('express').Router();
const { Report, Notification, Package, Banner, Setting, Ad, User } = require('../models');
const { protect } = require('../middleware/auth');
const { HttpError } = require('../utils/http');

router.post('/reports', protect, async (req, res) => {
  const { adId, userId, reason, comment } = req.body || {};
  if (!adId && !userId) throw new HttpError(400, 'Nothing to report');
  if (adId && !(await Ad.exists({ _id: adId }))) throw new HttpError(404, 'Ad not found');
  if (userId && !(await User.exists({ _id: userId }))) throw new HttpError(404, 'User not found');
  const report = await Report.create({
    ad: adId || undefined, reportedUser: userId || undefined, reporter: req.user._id, reason, comment,
  });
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

router.get('/packages', async (_req, res) => {
  res.json({ packages: await Package.find({ isActive: true }).sort({ price: 1 }).lean() });
});

router.get('/banners', async (_req, res) => {
  res.json({ banners: await Banner.find({ isActive: true }).sort({ order: 1 }).lean() });
});

router.get('/settings/public', async (_req, res) => {
  const s = await Setting.get();
  res.json({ settings: { siteName: s.siteName, maxImagesPerAd: s.maxImagesPerAd, supportEmail: s.supportEmail, supportPhone: s.supportPhone } });
});

module.exports = router;
