const router = require('express').Router();
const { User, Ad } = require('../models');
const { protect, optionalAuth } = require('../middleware/auth');
const { HttpError } = require('../utils/http');
const { isOnline } = require('../utils/socket');

router.put('/me', protect, async (req, res) => {
  const b = req.body || {};
  const u = req.user;
  if (b.name !== undefined) {
    if (String(b.name).trim().length < 2) throw new HttpError(400, 'Name is too short');
    u.name = String(b.name).trim();
  }
  if (b.about !== undefined) u.about = String(b.about).slice(0, 300);
  if (b.avatar !== undefined) u.avatar = String(b.avatar);
  if (b.showPhone !== undefined) u.showPhone = !!b.showPhone;
  if (b.location) u.location = { city: b.location.city || '', state: b.location.state || '' };
  if (b.accountType && ['individual', 'business'].includes(b.accountType)) u.accountType = b.accountType;
  if (b.businessName !== undefined) u.businessName = String(b.businessName).slice(0, 80);
  if (b.email !== undefined && b.email !== u.email) u.email = b.email ? String(b.email).toLowerCase() : undefined;
  if (b.phone !== undefined && b.phone !== u.phone) {
    const ph = String(b.phone).replace(/\D/g, '').slice(-10);
    if (ph && !/^[6-9]\d{9}$/.test(ph)) throw new HttpError(400, 'Invalid mobile number');
    u.phone = ph || undefined;
  }
  await u.save();
  res.json({ user: u.toPublic() });
});

router.get('/me/favorites', protect, async (req, res) => {
  const user = await User.findById(req.user._id).populate({
    path: 'favorites',
    populate: { path: 'category', select: 'name slug' },
  });
  res.json({ ads: (user.favorites || []).filter(Boolean) });
});

router.post('/me/favorites/:adId', protect, async (req, res) => {
  const ad = await Ad.findById(req.params.adId);
  if (!ad) throw new HttpError(404, 'Ad not found');
  const has = req.user.favorites.some((f) => String(f) === String(ad._id));
  if (has) {
    await User.updateOne({ _id: req.user._id }, { $pull: { favorites: ad._id } });
    await Ad.updateOne({ _id: ad._id, favoritesCount: { $gt: 0 } }, { $inc: { favoritesCount: -1 } });
  } else {
    await User.updateOne({ _id: req.user._id }, { $addToSet: { favorites: ad._id } });
    await Ad.updateOne({ _id: ad._id }, { $inc: { favoritesCount: 1 } });
  }
  res.json({ isFavorite: !has });
});

router.post('/:id/follow', protect, async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) throw new HttpError(400, 'You cannot follow yourself');
  const target = await User.findById(req.params.id);
  if (!target) throw new HttpError(404, 'User not found');
  const following = req.user.following.some((f) => String(f) === String(target._id));
  const op = following ? '$pull' : '$addToSet';
  await Promise.all([
    User.updateOne({ _id: req.user._id }, { [op]: { following: target._id } }),
    User.updateOne({ _id: target._id }, { [op]: { followers: req.user._id } }),
  ]);
  res.json({ following: !following });
});

router.get('/me/blocked', protect, async (req, res) => {
  const u = await User.findById(req.user._id).populate('blockedUsers', 'name avatar');
  res.json({ users: u.blockedUsers });
});

router.post('/:id/block', protect, async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) throw new HttpError(400, 'You cannot block yourself');
  if (!(await User.exists({ _id: req.params.id }))) throw new HttpError(404, 'User not found');
  const blocked = req.user.blockedUsers.some((b) => String(b) === String(req.params.id));
  await User.updateOne({ _id: req.user._id }, { [blocked ? '$pull' : '$addToSet']: { blockedUsers: req.params.id } });
  res.json({ blocked: !blocked });
});

// Public seller profile
router.get('/:id', optionalAuth, async (req, res) => {
  const user = await User.findById(req.params.id).select('name avatar about location isVerified createdAt followers following lastSeen accountType businessName');
  if (!user) throw new HttpError(404, 'User not found');
  const ads = await Ad.find({ seller: user._id, status: 'active' })
    .sort({ isFeatured: -1, createdAt: -1 }).populate('category', 'name slug').lean();
  const o = user.toObject();
  res.json({
    user: {
      ...o,
      followers: o.followers.length,
      following: o.following.length,
      isFollowing: !!req.user && o.followers.some((f) => String(f) === String(req.user._id)),
      isBlocked: !!req.user?.blockedUsers?.some((b) => String(b) === String(user._id)),
      online: isOnline(user._id),
    },
    ads,
  });
});

module.exports = router;
