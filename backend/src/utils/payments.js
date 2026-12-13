const crypto = require('crypto');
const { Setting } = require('../models');
const { HttpError } = require('./http');

// Razorpay REST (no SDK needed). Keys are configured in Admin > Settings > Payment gateway.
async function razorpayCreateOrder(settings, { amountPaise, receipt, notes }) {
  const { razorpayKeyId: id, razorpayKeySecret: secret } = settings.payment;
  if (!id || !secret) throw new HttpError(500, 'Payment gateway is not configured');
  let res;
  try {
    res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Basic ' + Buffer.from(`${id}:${secret}`).toString('base64') },
    body: JSON.stringify({ amount: amountPaise, currency: 'INR', receipt, notes }),
    });
  } catch (e) {
    console.error('Razorpay unreachable:', e.message);
    throw new HttpError(502, 'Payment gateway is not reachable right now. Please try again.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new HttpError(502, data?.error?.description || 'Could not start payment, please try again');
  return data;
}

function safeEqual(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function verifyPaymentSignature(secret, orderId, paymentId, signature) {
  const expected = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
  return safeEqual(expected, signature || '');
}

function verifyWebhookSignature(secret, rawBody, signature) {
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  return safeEqual(expected, signature || '');
}

async function paymentSettings() {
  return Setting.get();
}

module.exports = { razorpayCreateOrder, verifyPaymentSignature, verifyWebhookSignature, paymentSettings };
