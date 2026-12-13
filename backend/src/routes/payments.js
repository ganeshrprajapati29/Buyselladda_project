const router = require('express').Router();
const crypto = require('crypto');
const mongoose = require('mongoose');
const { Package, Order, Ad, Entitlement, Category, Setting } = require('../models');
const { protect, optionalAuth } = require('../middleware/auth');
const { HttpError } = require('../utils/http');
const { razorpayCreateOrder, verifyPaymentSignature, verifyWebhookSignature } = require('../utils/payments');
const { markPaid, checkAdLimit } = require('../utils/premium');

// ---------- Public: packages ----------
router.get('/packages', async (req, res) => {
  const filter = { isActive: true };
  if (req.query.type) filter.type = { $in: String(req.query.type).split(',') };
  if (req.query.category && mongoose.isValidObjectId(req.query.category)) {
    filter.$or = [{ categories: { $size: 0 } }, { categories: req.query.category }];
  }
  const packages = await Package.find(filter).sort({ order: 1, price: 1 }).populate('categories', 'name slug').lean();
  const s = await Setting.get();
  res.json({ packages, gstPercent: s.payment.gstPercent });
});

// ---------- Orders ----------
async function orderForPayer(req, { withToken = false } = {}) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, 'Order not found');
  const order = await Order.findById(req.params.id).select('+payToken +payTokenExpires').populate('package', 'name type').populate('ad', 'title images');
  if (!order) throw new HttpError(404, 'Order not found');
  const owner = req.user && String(order.user) === String(req.user._id);
  const token = req.query.t || req.body?.t;
  const tokenOk = token && order.payToken && order.payToken === token && order.payTokenExpires > new Date();
  if (!owner && !(withToken && tokenOk)) throw new HttpError(403, 'Not allowed');
  return order;
}

function publicOrder(o) {
  const x = o.toObject ? o.toObject() : { ...o };
  delete x.payToken;
  delete x.payTokenExpires;
  return x;
}

async function checkoutInfo(order, settings, user) {
  if (order.gateway !== 'razorpay') return { mode: 'test' };
  return {
    mode: 'razorpay',
    keyId: settings.payment.razorpayKeyId,
    razorpayOrderId: order.gatewayOrderId,
    amount: Math.round(order.total * 100),
    currency: 'INR',
    name: settings.payment.businessName || settings.siteName,
    description: order.packageSnapshot?.name,
    prefill: { name: user?.name || '', email: user?.email || '', contact: user?.phone ? `+91${user.phone}` : '' },
  };
}

router.post('/payments/orders', protect, async (req, res) => {
  const { packageId, adId, categoryId } = req.body || {};
  if (!mongoose.isValidObjectId(packageId)) throw new HttpError(400, 'Please choose a package');
  const pkg = await Package.findOne({ _id: packageId, isActive: true });
  if (!pkg) throw new HttpError(400, 'This package is not available');

  let ad = null, category = null;
  if (['featured', 'boost', 'bundle'].includes(pkg.type)) {
    ad = mongoose.isValidObjectId(adId) ? await Ad.findById(adId) : null;
    if (!ad || String(ad.seller) !== String(req.user._id)) throw new HttpError(400, 'Choose one of your ads');
    if (ad.status !== 'active') throw new HttpError(400, 'Only live ads can be promoted');
    category = ad.category;
  } else if (categoryId) {
    if (!mongoose.isValidObjectId(categoryId) || !(await Category.exists({ _id: categoryId }))) throw new HttpError(400, 'Invalid category');
    category = categoryId;
  }
  if (pkg.categories?.length && category && !pkg.categories.some((c) => String(c) === String(category))) {
    throw new HttpError(400, 'This package is not available for this category');
  }

  const settings = await Setting.get();
  const tax = Math.round((pkg.price * (settings.payment.gstPercent || 0)) / 100);
  const total = pkg.price + tax;
  const useRazorpay = settings.payment.mode === 'razorpay' && total > 0;
  const order = new Order({
    user: req.user._id, package: pkg._id, ad: ad?._id || null, category,
    packageSnapshot: { name: pkg.name, type: pkg.type, durationDays: pkg.durationDays, boostCount: pkg.boostCount, adSlots: pkg.adSlots },
    amount: pkg.price, tax, total, gateway: useRazorpay ? 'razorpay' : 'test',
    payToken: crypto.randomBytes(18).toString('hex'), payTokenExpires: new Date(Date.now() + 60 * 60 * 1000),
  });
  await order.save();
  if (useRazorpay) {
    const rz = await razorpayCreateOrder(settings, { amountPaise: Math.round(total * 100), receipt: order.orderNo, notes: { orderId: String(order._id) } });
    order.gatewayOrderId = rz.id;
    await order.save();
  }
  if (total === 0) await markPaid(order, 'FREE');
  res.status(201).json({
    order: publicOrder(order),
    checkout: await checkoutInfo(order, settings, req.user),
    payUrl: `/pay/${order._id}?t=${order.payToken}`,
  });
});

router.get('/payments/orders', protect, async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(100)
    .populate('ad', 'title images').populate('category', 'name').lean();
  res.json({ orders });
});

// Order details for the owner, or for the hosted pay page with ?t=<payToken>
router.get('/payments/orders/:id', optionalAuth, async (req, res) => {
  const order = await orderForPayer(req, { withToken: true });
  const settings = await Setting.get();
  const { User } = require('../models');
  const user = req.user || (await User.findById(order.user).select('name email phone'));
  res.json({ order: publicOrder(order), checkout: order.status === 'created' ? await checkoutInfo(order, settings, user) : null, settings: { siteName: settings.siteName, businessName: settings.payment.businessName, gstin: settings.payment.gstin, gstPercent: settings.payment.gstPercent, address: settings.address } });
});

router.post('/payments/orders/:id/verify', optionalAuth, async (req, res) => {
  const order = await orderForPayer(req, { withToken: true });
  if (order.status === 'paid') return res.json({ order: publicOrder(order) });
  if (order.gateway !== 'razorpay') throw new HttpError(400, 'Invalid payment');
  const { razorpay_payment_id: pid, razorpay_order_id: oid, razorpay_signature: sig } = req.body || {};
  const settings = await Setting.get();
  if (oid !== order.gatewayOrderId || !verifyPaymentSignature(settings.payment.razorpayKeySecret, oid, pid, sig)) {
    order.status = 'failed';
    order.note = 'Signature verification failed';
    await order.save();
    throw new HttpError(400, 'Payment verification failed. If money was deducted it will be refunded automatically.');
  }
  await markPaid(order, pid);
  res.json({ order: publicOrder(await Order.findById(order._id)) });
});

// Test mode: completes the payment without a gateway (disabled when Razorpay is live)
router.post('/payments/orders/:id/test-pay', optionalAuth, async (req, res) => {
  const order = await orderForPayer(req, { withToken: true });
  const settings = await Setting.get();
  if (order.gateway !== 'test' || settings.payment.mode !== 'test') throw new HttpError(400, 'Test payments are disabled');
  if (order.status === 'created') await markPaid(order, `TEST${Date.now()}`);
  res.json({ order: publicOrder(await Order.findById(order._id)) });
});

router.post('/payments/orders/:id/cancel', protect, async (req, res) => {
  const order = await orderForPayer(req);
  if (order.status === 'created') {
    order.status = 'cancelled';
    await order.save();
  }
  res.json({ order: publicOrder(order) });
});

// Razorpay webhook (configure URL https://<domain>/api/payments/webhook, event payment.captured / order.paid)
router.post('/payments/webhook', async (req, res) => {
  const settings = await Setting.get();
  const secret = settings.payment.razorpayWebhookSecret;
  if (!secret || !req.rawBody || !verifyWebhookSignature(secret, req.rawBody, req.headers['x-razorpay-signature'])) {
    return res.status(400).json({ message: 'Invalid signature' });
  }
  const ev = req.body || {};
  const payment = ev.payload?.payment?.entity;
  const rzOrderId = payment?.order_id || ev.payload?.order?.entity?.id;
  if (rzOrderId && ['payment.captured', 'order.paid'].includes(ev.event)) {
    const order = await Order.findOne({ gatewayOrderId: rzOrderId });
    if (order && order.status !== 'paid') await markPaid(order, payment?.id);
  }
  res.json({ ok: true });
});

// ---------- Ad limits & credits ----------
router.get('/payments/ad-limit', protect, async (req, res) => {
  if (!mongoose.isValidObjectId(req.query.category)) throw new HttpError(400, 'category is required');
  try {
    const r = await checkAdLimit(req.user._id, req.query.category);
    res.json({ allowed: true, ...r });
  } catch (e) {
    if (e.code !== 'AD_LIMIT') throw e;
    res.json({ allowed: false, message: e.message, ...e.extra });
  }
});

router.get('/payments/entitlements', protect, async (req, res) => {
  const items = await Entitlement.find({ user: req.user._id }).sort({ expiresAt: -1 }).populate('categories', 'name').lean();
  res.json({ entitlements: items });
});

module.exports = router;
