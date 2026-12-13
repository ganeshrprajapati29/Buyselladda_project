const router = require('express').Router();
const { Setting, User } = require('../models');
const { protect, adminOnly } = require('../middleware/auth');
const { HttpError, pick, escapeRegex } = require('../utils/http');
const audit = require('../utils/audit');
const { checkSms, sendOtpSms } = require('../utils/sms');
const { checkFirebase, sendToTokens } = require('../utils/push');
const { verifyAccount, sendMail } = require('../utils/mailer');
const { AdminRole } = require('../models');

router.use(protect, adminOnly);
const can = (perm) => async (req, _res, next) => {
  if (req.user.adminRole) {
    const role = await AdminRole.findById(req.user.adminRole).lean();
    if (!role?.permissions?.includes(perm)) throw new HttpError(403, 'You do not have permission for this section');
  }
  next();
};
const MASK = '••••••••';
const mask = (v) => (v ? MASK : '');

function view(s) {
  return {
    sms: { ...pick(s.sms.toObject ? s.sms.toObject() : s.sms, ['provider', 'fast2smsSenderId', 'fast2smsTemplateId', 'fast2smsRoute', 'msg91TemplateId', 'otpExpiryMinutes', 'status', 'statusMessage']), fast2smsApiKey: mask(s.sms.fast2smsApiKey), msg91AuthKey: mask(s.sms.msg91AuthKey) },
    firebase: {
      server: { configured: !!s.firebase.serviceAccount, projectId: s.firebase.projectId, status: s.firebase.status, statusMessage: s.firebase.statusMessage, checkedAt: s.firebase.checkedAt },
      android: { ...pick(s.firebase.android, ['appId', 'messagingSenderId', 'projectId', 'packageName', 'status', 'statusMessage']), apiKey: s.firebase.android.apiKey ? `${s.firebase.android.apiKey.slice(0, 8)}…` : '' },
      web: { ...pick(s.firebase.web, ['authDomain', 'projectId', 'messagingSenderId', 'appId', 'status', 'statusMessage']), apiKey: s.firebase.web.apiKey ? `${s.firebase.web.apiKey.slice(0, 8)}…` : '', vapidKey: s.firebase.web.vapidKey ? `${s.firebase.web.vapidKey.slice(0, 10)}…` : '' },
    },
    maps: { enabled: s.maps.enabled, apiKey: s.maps.apiKey ? `${s.maps.apiKey.slice(0, 8)}…` : '', configured: !!s.maps.apiKey },
    mail: {
      accounts: (s.mail.accounts || []).map((a) => ({ _id: a._id, ...pick(a, ['label', 'host', 'port', 'secure', 'user', 'fromName', 'status', 'statusMessage', 'checkedAt']), pass: mask(a.pass) })),
      routing: s.mail.routing, events: s.mail.events,
    },
    branding: s.branding, festival: s.festival,
  };
}

router.get('/integrations', can('settings'), async (_req, res) => res.json(view(await Setting.get())));

// ---------- OTP / SMS ----------
router.put('/integrations/sms', can('settings'), async (req, res) => {
  const s = await Setting.get();
  const b = req.body || {};
  for (const k of ['provider', 'fast2smsSenderId', 'fast2smsTemplateId', 'fast2smsRoute', 'msg91TemplateId', 'otpExpiryMinutes']) if (b[k] !== undefined) s.sms[k] = typeof b[k] === 'string' ? b[k].trim() : b[k];
  for (const k of ['fast2smsApiKey', 'msg91AuthKey']) if (b[k] !== undefined && b[k] !== MASK) s.sms[k] = String(b[k]).trim();
  const st = await checkSms(s);
  s.sms.status = st.status; s.sms.statusMessage = st.message;
  await s.save();
  audit(req, 'integrations.sms', '', `${s.sms.provider} ${st.status}`);
  res.json(view(s));
});
router.post('/integrations/sms/test', can('settings'), async (req, res) => {
  const phone = String(req.body?.phone || '').replace(/\D/g, '').slice(-10);
  if (!/^[6-9]\d{9}$/.test(phone)) throw new HttpError(400, 'Enter a valid 10 digit mobile number');
  const r = await sendOtpSms(phone, String(Math.floor(100000 + Math.random() * 900000)));
  if (!r.sent) throw new HttpError(400, `SMS not sent: ${r.error}`);
  res.json({ message: `Test OTP sent to ${phone}` });
});

// ---------- Firebase ----------
function parseJson(input) {
  if (input && typeof input === 'object') return input;
  try { return JSON.parse(String(input || '')); } catch { throw new HttpError(400, 'Invalid JSON file'); }
}
router.post('/integrations/firebase/server', can('settings'), async (req, res) => {
  const sa = parseJson(req.body?.json);
  if (sa.type !== 'service_account' || !sa.private_key || !sa.client_email || !sa.project_id) {
    throw new HttpError(400, 'This is not a Firebase service account file. Download it from Firebase console > Project settings > Service accounts > Generate new private key.');
  }
  const s = await Setting.get();
  s.firebase.serviceAccount = JSON.stringify(sa);
  s.firebase.projectId = sa.project_id;
  const st = await checkFirebase(s);
  Object.assign(s.firebase, { status: st.status, statusMessage: st.message, checkedAt: new Date() });
  await s.save();
  audit(req, 'integrations.firebase.server', '', st.status);
  res.json(view(s));
});
router.post('/integrations/firebase/android', can('settings'), async (req, res) => {
  const g = parseJson(req.body?.json);
  const client = (g.client || []).find((c) => c.client_info?.android_client_info?.package_name === 'com.buyselladda.buyselladda') || g.client?.[0];
  const apiKey = client?.api_key?.[0]?.current_key;
  if (!g.project_info?.project_id || !client?.client_info?.mobilesdk_app_id || !apiKey) throw new HttpError(400, 'This is not a valid google-services.json file');
  const s = await Setting.get();
  const pkg = client.client_info.android_client_info?.package_name || '';
  s.firebase.android = {
    apiKey, appId: client.client_info.mobilesdk_app_id, messagingSenderId: g.project_info.project_number, projectId: g.project_info.project_id,
    storageBucket: g.project_info.storage_bucket || '', packageName: pkg,
    status: pkg === 'com.buyselladda.buyselladda' ? 'connected' : 'error',
    statusMessage: pkg === 'com.buyselladda.buyselladda' ? `App config loaded for ${pkg}` : `Package name is "${pkg}". Add an Android app with package com.buyselladda.buyselladda in Firebase and download its google-services.json.`,
  };
  await s.save();
  audit(req, 'integrations.firebase.android', '', s.firebase.android.status);
  res.json(view(s));
});
router.post('/integrations/firebase/web', can('settings'), async (req, res) => {
  // Accepts the JSON object or the JS snippet copied from Firebase console (const firebaseConfig = {...})
  let b = req.body || {};
  if (typeof req.body?.json === 'string') {
    b = {};
    for (const m of req.body.json.matchAll(/["']?(\w+)["']?\s*:\s*["']([^"']+)["']/g)) b[m[1]] = m[2];
  }
  const cfg = pick(b, ['apiKey', 'authDomain', 'projectId', 'messagingSenderId', 'appId']);
  const s = await Setting.get();
  const vapidKey = String(req.body?.vapidKey || b.vapidKey || s.firebase.web.vapidKey || '').trim();
  if (!cfg.apiKey || !cfg.projectId || !cfg.appId || !cfg.messagingSenderId) throw new HttpError(400, 'Paste the firebaseConfig object (apiKey, projectId, messagingSenderId, appId)');
  const ok = !!vapidKey;
  s.firebase.web = { ...cfg, vapidKey, status: ok ? 'connected' : 'error', statusMessage: ok ? 'Web push ready' : 'Add the Web Push certificate key (VAPID) from Firebase > Cloud Messaging' };
  await s.save();
  audit(req, 'integrations.firebase.web', '', s.firebase.web.status);
  res.json(view(s));
});
router.delete('/integrations/firebase/:part', can('settings'), async (req, res) => {
  const s = await Setting.get();
  if (req.params.part === 'server') Object.assign(s.firebase, { serviceAccount: '', projectId: '', status: 'not_configured', statusMessage: '' });
  if (req.params.part === 'android') s.firebase.android = { status: 'not_configured' };
  if (req.params.part === 'web') s.firebase.web = { status: 'not_configured' };
  await s.save();
  res.json(view(s));
});
router.post('/integrations/firebase/check', can('settings'), async (_req, res) => {
  const s = await Setting.get();
  const st = await checkFirebase(s);
  Object.assign(s.firebase, { status: st.status, statusMessage: st.message, checkedAt: new Date() });
  await s.save();
  res.json(view(s));
});
router.post('/integrations/firebase/test', can('settings'), async (req, res) => {
  const q = String(req.body?.user || '').trim().toLowerCase();
  const u = q ? await User.findOne(q.includes('@') ? { email: q } : { phone: q.replace(/\D/g, '').slice(-10) }).select('+pushTokens') : await User.findById(req.user._id).select('+pushTokens');
  if (!u) throw new HttpError(404, 'User not found');
  const tokens = (u.pushTokens || []).map((t) => t.token);
  if (!tokens.length) throw new HttpError(400, `${u.name} has no registered devices yet. Open the app / allow notifications on the website first.`);
  const r = await sendToTokens(tokens, { title: 'Test notification', body: 'Push notifications are working 🎉', link: '/' });
  res.json({ message: `Sent to ${r.sent} of ${tokens.length} devices of ${u.name}` });
});

// ---------- Google Maps ----------
router.put('/integrations/maps', can('settings'), async (req, res) => {
  const s = await Setting.get();
  if (req.body?.apiKey !== undefined && !String(req.body.apiKey).includes('…')) s.maps.apiKey = String(req.body.apiKey).trim();
  if (req.body?.enabled !== undefined) s.maps.enabled = !!req.body.enabled;
  await s.save();
  audit(req, 'integrations.maps', '', String(s.maps.enabled));
  res.json(view(s));
});
router.post('/integrations/maps/test', can('settings'), async (_req, res) => {
  const s = await Setting.get();
  if (!s.maps.apiKey) throw new HttpError(400, 'Save an API key first');
  const r = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?address=Connaught+Place+Delhi&key=${encodeURIComponent(s.maps.apiKey)}`, { signal: AbortSignal.timeout(15000) }).then((x) => x.json()).catch((e) => ({ status: 'ERROR', error_message: e.message }));
  if (r.status !== 'OK') throw new HttpError(400, `Google rejected the key: ${r.error_message || r.status}. Enable Maps JavaScript, Maps Embed, Static Maps and Geocoding APIs for this key.`);
  res.json({ message: 'Google Maps key works' });
});

// ---------- Email accounts (Hostinger SMTP etc.) ----------
router.post('/integrations/mail/accounts', can('settings'), async (req, res) => {
  const b = req.body || {};
  if (!b.user || !b.pass) throw new HttpError(400, 'Email and password are required');
  const s = await Setting.get();
  const acc = { label: b.label || b.user, host: b.host || 'smtp.hostinger.com', port: Number(b.port) || 465, secure: b.secure !== undefined ? !!b.secure : Number(b.port || 465) === 465, user: String(b.user).trim(), pass: b.pass, fromName: b.fromName || s.siteName };
  const st = await verifyAccount({ ...acc, _id: 'new' });
  s.mail.accounts.push({ ...acc, status: st.status, statusMessage: st.message, checkedAt: new Date() });
  if (!s.mail.routing.default) s.mail.routing.default = String(s.mail.accounts[s.mail.accounts.length - 1]._id);
  await s.save();
  audit(req, 'integrations.mail.add', '', `${acc.user} ${st.status}`);
  res.status(201).json(view(s));
});
router.put('/integrations/mail/accounts/:id', can('settings'), async (req, res) => {
  const s = await Setting.get();
  const acc = s.mail.accounts.id(req.params.id);
  if (!acc) throw new HttpError(404, 'Account not found');
  const b = req.body || {};
  for (const k of ['label', 'host', 'port', 'secure', 'user', 'fromName']) if (b[k] !== undefined) acc[k] = b[k];
  if (b.pass && b.pass !== MASK) acc.pass = b.pass;
  const st = await verifyAccount(acc);
  Object.assign(acc, { status: st.status, statusMessage: st.message, checkedAt: new Date() });
  await s.save();
  res.json(view(s));
});
router.post('/integrations/mail/accounts/:id/verify', can('settings'), async (req, res) => {
  const s = await Setting.get();
  const acc = s.mail.accounts.id(req.params.id);
  if (!acc) throw new HttpError(404, 'Account not found');
  const st = await verifyAccount(acc);
  Object.assign(acc, { status: st.status, statusMessage: st.message, checkedAt: new Date() });
  await s.save();
  res.json(view(s));
});
router.delete('/integrations/mail/accounts/:id', can('settings'), async (req, res) => {
  const s = await Setting.get();
  s.mail.accounts.pull(req.params.id);
  for (const k of Object.keys(s.mail.routing.toObject ? s.mail.routing.toObject() : s.mail.routing)) if (s.mail.routing[k] === req.params.id) s.mail.routing[k] = '';
  await s.save();
  res.json(view(s));
});
router.put('/integrations/mail/routing', can('settings'), async (req, res) => {
  const s = await Setting.get();
  if (req.body?.routing) for (const k of ['default', 'otp', 'transactional', 'support', 'marketing']) if (req.body.routing[k] !== undefined) s.mail.routing[k] = req.body.routing[k];
  if (req.body?.events) for (const k of ['welcome', 'adStatus', 'orders', 'tickets', 'chat', 'passwordReset']) if (req.body.events[k] !== undefined) s.mail.events[k] = !!req.body.events[k];
  await s.save();
  res.json(view(s));
});
router.post('/integrations/mail/test', can('settings'), async (req, res) => {
  const to = String(req.body?.to || req.user.email || '').trim();
  if (!to) throw new HttpError(400, 'Enter an email address');
  const r = await sendMail({ to, accountId: req.body?.accountId, purpose: 'default', subject: 'Test email from BuySellAdda', title: 'Email is working ✅', html: '<p>This is a test email sent from your BuySellAdda admin panel.</p>' });
  if (!r.sent) throw new HttpError(400, `Email failed: ${r.error}`);
  res.json({ message: `Test email sent to ${to} from ${r.from}` });
});

// Email campaign to users (runs in background)
router.post('/email/campaign', can('notifications'), async (req, res) => {
  const { subject, html, audience = 'all', city, ctaLink, ctaLabel } = req.body || {};
  if (!subject || !html) throw new HttpError(400, 'Subject and message are required');
  const f = { role: 'user', isBanned: false, email: { $exists: true, $ne: null } };
  if (audience === 'business') f.accountType = 'business';
  if (audience === 'city' && city) f['location.city'] = new RegExp(`^${escapeRegex(city)}$`, 'i');
  const users = await User.find(f).select('email name').lean();
  res.json({ message: `Sending to ${users.length} users in the background` });
  audit(req, 'email.campaign', '', `${subject} -> ${users.length}`);
  (async () => {
    for (const u of users) {
      await sendMail({ to: u.email, purpose: 'marketing', subject, title: subject, html: `<p>Hi ${u.name},</p>${String(html).split('\n').map((l) => `<p>${l}</p>`).join('')}`, cta: ctaLink ? { href: ctaLink, label: ctaLabel || 'Open BuySellAdda' } : null });
      await new Promise((r) => setTimeout(r, 400));
    }
  })().catch(() => {});
});

// ---------- Branding & festival ----------
router.put('/branding', can('banners'), async (req, res) => {
  const s = await Setting.get();
  Object.assign(s.branding, pick(req.body || {}, ['logo', 'icon', 'splashImage', 'splashBg', 'splashSeconds']));
  await s.save();
  audit(req, 'branding.update');
  res.json(view(s));
});
router.put('/festival', can('banners'), async (req, res) => {
  const s = await Setting.get();
  const b = req.body || {};
  Object.assign(s.festival, pick(b, ['active', 'name', 'effect', 'message', 'link', 'web', 'app']));
  if (b.startAt !== undefined) s.festival.startAt = b.startAt ? new Date(b.startAt) : null;
  if (b.endAt !== undefined) s.festival.endAt = b.endAt ? new Date(b.endAt) : null;
  await s.save();
  audit(req, 'festival.update', '', `${s.festival.active} ${s.festival.effect}`);
  res.json(view(s));
});

// Push broadcast to everyone's devices (used by the Notifications page)
async function pushAll(filter, payload) {
  const users = await User.find(filter).select('+pushTokens').lean();
  const tokens = users.flatMap((u) => (u.pushTokens || []).map((t) => t.token));
  return sendToTokens(tokens, payload);
}

module.exports = router;
module.exports.pushAll = pushAll;
