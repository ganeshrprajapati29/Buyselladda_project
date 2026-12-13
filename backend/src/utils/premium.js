const { Ad, Order, Entitlement, Setting, Category } = require('../models');
const notify = require('./notify');
const { HttpError } = require('./http');

const DAY = 864e5;

// Apply a paid order exactly once (safe to call from verify + webhook)
async function applyOrder(orderId) {
  const order = await Order.findOneAndUpdate({ _id: orderId, status: 'paid', applied: false }, { applied: true }, { new: true });
  if (!order) return null;
  const p = order.packageSnapshot || {};
  const now = new Date();
  if (['featured', 'boost', 'bundle'].includes(p.type) && order.ad) {
    const ad = await Ad.findById(order.ad);
    if (ad) {
      if (p.type === 'featured' || p.type === 'bundle') {
        const base = ad.featuredUntil && ad.featuredUntil > now ? ad.featuredUntil : now;
        ad.isFeatured = true;
        ad.featuredUntil = new Date(base.getTime() + (p.durationDays || 7) * DAY);
      }
      if (p.type === 'boost' || p.type === 'bundle') {
        ad.bumpedAt = now;
        const extra = Math.max((p.boostCount || 1) - 1, 0);
        ad.boost = { remaining: (ad.boost?.remaining || 0) + extra, everyDays: ad.boost?.everyDays || 1, nextAt: extra ? new Date(now.getTime() + DAY) : ad.boost?.nextAt };
      }
      await ad.save();
      notify(order.user, p.type === 'boost' ? 'Your ad was boosted to the top' : 'Your ad is now featured', ad.title, `/item/${ad._id}`, { email: invoiceMail(order, p) });
    }
  }
  if (p.type === 'ad_slots') {
    await Entitlement.create({
      user: order.user, order: order._id, name: p.name, categories: order.category ? [order.category] : [],
      total: p.adSlots || 0, remaining: p.adSlots || 0, expiresAt: new Date(now.getTime() + (p.durationDays || 30) * DAY),
    });
    notify(order.user, 'Ad package activated', `${p.adSlots} extra ads - ${p.name}`, '/orders', { email: invoiceMail(order, p) });
  }
  return order;
}

function invoiceMail(order, p) {
  return {
    event: 'orders', subject: `Payment received - Order #${order.orderNo}`, title: 'Thank you for your purchase',
    html: `<p>We received your payment. <b>${p.name}</b> is now active.</p><table style="width:100%;border-collapse:collapse;font-size:14px"><tr><td>Order</td><td align="right">#${order.orderNo}</td></tr><tr><td>Price</td><td align="right">₹${order.amount}</td></tr><tr><td>GST</td><td align="right">₹${order.tax}</td></tr><tr><td><b>Total</b></td><td align="right"><b>₹${order.total}</b></td></tr></table>`,
    cta: { href: `/orders/${order._id}`, label: 'View invoice' },
  };
}

async function markPaid(order, paymentId) {
  if (order.status === 'paid') return applyOrder(order._id);
  order.status = 'paid';
  order.paymentId = paymentId || order.paymentId;
  order.paidAt = new Date();
  await order.save();
  return applyOrder(order._id);
}

/*
 * Free ad limit (like OLX): N free ads per category every 30 days.
 * Returns { ok: true, entitlement? } or throws 402 with code AD_LIMIT.
 */
async function checkAdLimit(userId, categoryId, { consume = false } = {}) {
  const [settings, cat] = await Promise.all([Setting.get(), Category.findById(categoryId).lean()]);
  const limit = cat?.freeAdLimit ?? settings.freeAdsPerCategory;
  if (!limit) return { ok: true, limit: 0, used: 0 };
  const used = await Ad.countDocuments({ seller: userId, category: categoryId, createdAt: { $gte: new Date(Date.now() - 30 * DAY) } });
  if (used < limit) return { ok: true, limit, used };
  const ent = await Entitlement.findOne({
    user: userId, remaining: { $gt: 0 }, expiresAt: { $gt: new Date() },
    $or: [{ categories: { $size: 0 } }, { categories: categoryId }],
  }).sort({ expiresAt: 1 });
  if (!ent) {
    const err = new HttpError(402, `You have used your ${limit} free ads in ${cat?.name || 'this category'} for this month. Buy an ad package to post more.`);
    err.code = 'AD_LIMIT';
    err.extra = { limit, used, category: categoryId };
    throw err;
  }
  if (consume) await Entitlement.updateOne({ _id: ent._id, remaining: { $gt: 0 } }, { $inc: { remaining: -1 } });
  return { ok: true, limit, used, entitlement: ent._id };
}

module.exports = { applyOrder, markPaid, checkAdLimit };
