const router = require('express').Router();
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const { User, Setting } = require('../models');
const { protect, signToken } = require('../middleware/auth');
const { HttpError } = require('../utils/http');
const { OTP_DEV_MODE } = require('../config/env');
const { sendOtpSms } = require('../utils/sms');
const { sendMail } = require('../utils/mailer');

// Only credential/OTP endpoints are rate limited (not /me), so busy networks never get logged out
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 60, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many attempts. Please try again in a few minutes.' } });

const PHONE_RE = /^[6-9]\d{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESEND_SECONDS = 30;
const MAX_ATTEMPTS = 5;

function normalizePhone(p = '') {
  const digits = String(p).replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function authResponse(res, user, status = 200) {
  res.status(status).json({ token: signToken(user), user: user.toPublic() });
}

function welcome(user) {
  if (!user.email) return;
  sendMail({
    to: user.email, event: 'welcome', subject: 'Welcome to BuySellAdda', title: `Welcome, ${user.name}!`,
    html: '<p>Your account is ready. Post your first ad for free in under 2 minutes, or explore great deals near you.</p><p>Stay safe: always meet in public places and never share OTPs or UPI PINs.</p>',
    cta: { href: '/post', label: 'Post your first ad' },
  });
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

  const user = await User.create({ name: String(name).trim(), email: email || undefined, phone: ph, password, lastLoginAt: new Date() });
  welcome(user);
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

/*
 * OTP (Node.js port of send_otp.php)
 * purpose: login (default, creates the account if new) | register | forgot (account must exist)
 * Channel: SMS for phone numbers; email for email addresses (forgot password only).
 */
async function issueOtp(user, { phone, email, purpose }) {
  const s = await Setting.get();
  if (user.otp?.sentAt && Date.now() - new Date(user.otp.sentAt).getTime() < RESEND_SECONDS * 1000) {
    throw new HttpError(429, `Please wait ${RESEND_SECONDS} seconds before requesting a new OTP`);
  }
  const code = String(crypto.randomInt(100000, 1000000));
  const minutes = s.sms?.otpExpiryMinutes || 10;
  user.otp = { code, expires: new Date(Date.now() + minutes * 60 * 1000), purpose, attempts: 0, sentAt: new Date() };
  await user.save();

  if (email) {
    const r = await sendMail({ to: email, purpose: 'otp', event: 'passwordReset', subject: `${code} is your BuySellAdda code`, title: 'Your verification code', html: `<p>Use this code to reset your password:</p><p style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#0057e0">${code}</p><p>It expires in ${minutes} minutes. Never share this code with anyone.</p>` });
    if (!r.sent) {
      const noAccount = !(s.mail?.accounts || []).length;
      if (noAccount && OTP_DEV_MODE) return { message: 'OTP sent', expiresIn: minutes * 60, devOtp: code };
      throw new HttpError(502, noAccount ? 'Email is not set up yet. Please use your registered mobile number instead.' : `Failed to send email: ${r.error}`);
    }
    return { message: 'OTP sent to your email', expiresIn: minutes * 60 };
  }
  const r = await sendOtpSms(phone, code, s);
  if (r.sent) return { message: 'OTP sent successfully', expiresIn: minutes * 60 };
  if (s.sms?.provider && s.sms.provider !== 'none') throw new HttpError(502, `Failed to send OTP: ${r.error || 'Unknown error'}`);
  return { message: 'OTP sent', expiresIn: minutes * 60, ...(OTP_DEV_MODE ? { devOtp: code } : {}) };
}

router.post('/otp/send', limiter, async (req, res) => {
  const purpose = ['login', 'register', 'forgot'].includes(req.body?.purpose || req.body?.type) ? (req.body.purpose || req.body.type) : 'login';
  const raw = String(req.body?.phone || req.body?.mobile || req.body?.email || '').trim().toLowerCase();
  const isEmail = raw.includes('@');
  if (isEmail && purpose !== 'forgot') throw new HttpError(400, 'Use your mobile number to login with OTP');
  const phone = isEmail ? null : normalizePhone(raw);
  if (!isEmail && !PHONE_RE.test(phone)) throw new HttpError(400, 'Invalid mobile number');
  if (isEmail && !EMAIL_RE.test(raw)) throw new HttpError(400, 'Invalid email address');

  let user = await User.findOne(isEmail ? { email: raw } : { phone }).select('+otp.sentAt');
  if (user?.isBanned) throw new HttpError(403, 'Your account has been suspended');
  if (purpose === 'forgot' && !user) throw new HttpError(404, isEmail ? 'No account found with this email' : 'No account found with this mobile number');
  if (!user) user = new User({ name: `User ${phone.slice(-4)}`, phone });
  res.json({ success: true, ...(await issueOtp(user, { phone, email: isEmail ? raw : null, purpose })) });
});

async function checkOtp(query, code) {
  const user = await User.findOne(query).select('+otp.code +otp.expires +otp.purpose +otp.attempts +otp.sentAt +password');
  if (!user || !user.otp?.code) throw new HttpError(400, 'Please request a new OTP');
  if (user.otp.expires < new Date()) throw new HttpError(400, 'OTP has expired. Please request a new one');
  if ((user.otp.attempts || 0) >= MAX_ATTEMPTS) throw new HttpError(429, 'Too many wrong attempts. Please request a new OTP');
  const a = Buffer.from(String(user.otp.code)), b = Buffer.from(String(code || ''));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    user.otp.attempts = (user.otp.attempts || 0) + 1;
    await user.save();
    throw new HttpError(400, `Invalid OTP. ${MAX_ATTEMPTS - user.otp.attempts} attempts left`);
  }
  return user;
}

router.post('/otp/verify', limiter, async (req, res) => {
  const phone = normalizePhone(req.body?.phone || req.body?.mobile);
  if (!PHONE_RE.test(phone)) throw new HttpError(400, 'Invalid mobile number');
  const user = await checkOtp({ phone }, req.body?.otp);
  if (user.isBanned) throw new HttpError(403, 'Your account has been suspended');
  const isNew = !user.lastLoginAt;
  user.otp = undefined;
  user.isVerified = true;
  user.lastLoginAt = new Date();
  await user.save();
  if (isNew) welcome(user);
  authResponse(res, user);
});

// Forgot password: send OTP (phone or email) then reset with it
router.post('/password/forgot', limiter, async (req, res) => {
  req.body = { ...req.body, purpose: 'forgot', phone: req.body?.identifier || req.body?.phone || req.body?.email };
  const raw = String(req.body.phone || '').trim().toLowerCase();
  const isEmail = raw.includes('@');
  const phone = isEmail ? null : normalizePhone(raw);
  if (!isEmail && !PHONE_RE.test(phone)) throw new HttpError(400, 'Enter your registered mobile number or email');
  const user = await User.findOne(isEmail ? { email: raw } : { phone }).select('+otp.sentAt');
  if (!user) throw new HttpError(404, isEmail ? 'No account found with this email' : 'No account found with this mobile number');
  if (user.isBanned) throw new HttpError(403, 'Your account has been suspended');
  res.json({ success: true, ...(await issueOtp(user, { phone, email: isEmail ? raw : null, purpose: 'forgot' })) });
});

router.post('/password/reset', limiter, async (req, res) => {
  const { identifier, otp, newPassword } = req.body || {};
  if (!newPassword || newPassword.length < 6) throw new HttpError(400, 'New password must be at least 6 characters');
  const raw = String(identifier || '').trim().toLowerCase();
  const query = raw.includes('@') ? { email: raw } : { phone: normalizePhone(raw) };
  const user = await checkOtp(query, otp);
  user.otp = undefined;
  user.password = newPassword;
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
  if (user.password && !(await user.matchPassword(currentPassword || ''))) throw new HttpError(400, 'Current password is incorrect');
  user.password = newPassword;
  await user.save();
  res.json({ message: 'Password updated' });
});

// Register / remove a Firebase push token for this device
router.post('/push-token', protect, async (req, res) => {
  const token = String(req.body?.token || '').trim();
  if (!token || token.length > 4096) throw new HttpError(400, 'Invalid token');
  const platform = ['android', 'ios', 'web'].includes(req.body?.platform) ? req.body.platform : 'android';
  await User.updateMany({ 'pushTokens.token': token, _id: { $ne: req.user._id } }, { $pull: { pushTokens: { token } } });
  await User.updateOne({ _id: req.user._id }, { $pull: { pushTokens: { token } } });
  await User.updateOne({ _id: req.user._id }, { $push: { pushTokens: { $each: [{ token, platform, updatedAt: new Date() }], $slice: -10 } } });
  res.json({ ok: true });
});
router.delete('/push-token', protect, async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $pull: { pushTokens: { token: String(req.body?.token || req.query.token || '') } } });
  res.json({ ok: true });
});

module.exports = router;
