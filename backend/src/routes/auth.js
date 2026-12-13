const router = require('express').Router();
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const User = require('../models/User');
const { protect, signToken } = require('../middleware/auth');
const { HttpError } = require('../utils/http');
const { OTP_DEV_MODE } = require('../config/env');

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 60, standardHeaders: true, legacyHeaders: false });

const PHONE_RE = /^[6-9]\d{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizePhone(p = '') {
  const digits = String(p).replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function authResponse(res, user, status = 200) {
  res.status(status).json({ token: signToken(user), user: user.toPublic() });
}

router.post('/register', limiter, async (req, res) => {
  const { name, email, phone, password } = req.body || {};
  if (!name || String(name).trim().length < 2) throw new HttpError(400, 'Please enter your name');
  if (!email && !phone) throw new HttpError(400, 'Email or phone number is required');
  if (email && !EMAIL_RE.test(email)) throw new HttpError(400, 'Please enter a valid email');
  const ph = phone ? normalizePhone(phone) : undefined;
  if (ph && !PHONE_RE.test(ph)) throw new HttpError(400, 'Please enter a valid 10 digit mobile number');
  if (!password || password.length < 6) throw new HttpError(400, 'Password must be at least 6 characters');

  const exists = await User.findOne({ $or: [email ? { email: email.toLowerCase() } : null, ph ? { phone: ph } : null].filter(Boolean) });
  if (exists) throw new HttpError(409, 'An account already exists with this email or phone');

  const user = await User.create({ name: String(name).trim(), email: email || undefined, phone: ph, password });
  authResponse(res, user, 201);
});

router.post('/login', limiter, async (req, res) => {
  const { identifier, password } = req.body || {};
  if (!identifier || !password) throw new HttpError(400, 'Enter email/phone and password');
  const id = String(identifier).trim().toLowerCase();
  const query = id.includes('@') ? { email: id } : { phone: normalizePhone(id) };
  const user = await User.findOne(query).select('+password');
  if (!user || !(await user.matchPassword(password))) throw new HttpError(401, 'Invalid credentials');
  if (user.isBanned) throw new HttpError(403, 'Your account has been suspended');
  user.lastLoginAt = new Date();
  await user.save();
  authResponse(res, user);
});

const { sendOtpSms } = require('../utils/sms');

router.post('/otp/send', limiter, async (req, res) => {
  const phone = normalizePhone(req.body?.phone);
  if (!PHONE_RE.test(phone)) throw new HttpError(400, 'Please enter a valid 10 digit mobile number');
  const code = String(crypto.randomInt(100000, 1000000));
  let user = await User.findOne({ phone });
  if (user?.isBanned) throw new HttpError(403, 'Your account has been suspended');
  if (!user) user = new User({ name: `User ${phone.slice(-4)}`, phone });
  user.otp = { code, expires: new Date(Date.now() + 5 * 60 * 1000) };
  await user.save();
  const sent = await sendOtpSms(phone, code);
  res.json({ message: 'OTP sent', ...(!sent && OTP_DEV_MODE ? { devOtp: code } : {}) });
});

router.post('/otp/verify', limiter, async (req, res) => {
  const phone = normalizePhone(req.body?.phone);
  const code = String(req.body?.otp || '');
  const user = await User.findOne({ phone }).select('+otp.code +otp.expires');
  if (!user || !user.otp?.code || user.otp.code !== code || user.otp.expires < new Date()) {
    throw new HttpError(400, 'Invalid or expired OTP');
  }
  user.otp = { code: undefined, expires: undefined };
  user.isVerified = true;
  user.lastLoginAt = new Date();
  await user.save();
  authResponse(res, user);
});

router.get('/me', protect, (req, res) => {
  res.json({ user: req.user.toPublic() });
});

router.put('/password', protect, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!newPassword || newPassword.length < 6) throw new HttpError(400, 'New password must be at least 6 characters');
  const user = await User.findById(req.user._id).select('+password');
  if (user.password && !(await user.matchPassword(currentPassword || ''))) {
    throw new HttpError(400, 'Current password is incorrect');
  }
  user.password = newPassword;
  await user.save();
  res.json({ message: 'Password updated' });
});

module.exports = router;
