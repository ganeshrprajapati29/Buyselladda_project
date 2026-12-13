const crypto = require('crypto');
const { Setting, User } = require('../models');

// Firebase Admin initialised lazily from the service account JSON uploaded in admin
let cached = { key: '', app: null };

async function getMessaging(settings) {
  const s = settings || (await Setting.get());
  const json = s.firebase?.serviceAccount;
  if (!json) return null;
  const key = crypto.createHash('sha1').update(json).digest('hex');
  const { initializeApp, cert, deleteApp } = require('firebase-admin/app');
  if (cached.key !== key) {
    if (cached.app) await deleteApp(cached.app).catch(() => {});
    cached = { key, app: initializeApp({ credential: cert(JSON.parse(json)) }, `bsa-${key.slice(0, 8)}-${Date.now()}`) };
  }
  return require('firebase-admin/messaging').getMessaging(cached.app);
}

// Verifies the service account by fetching an OAuth token from Google
async function checkFirebase(settings) {
  const json = settings.firebase?.serviceAccount;
  if (!json) return { status: 'not_configured', message: 'Upload the service account JSON' };
  try {
    const sa = JSON.parse(json);
    const { cert } = require('firebase-admin/app');
    await cert(sa).getAccessToken();
    return { status: 'connected', message: `Connected to project ${sa.project_id}` };
  } catch (e) {
    return { status: 'error', message: e.message.slice(0, 200) };
  }
}

const DEAD = new Set(['messaging/registration-token-not-registered', 'messaging/invalid-registration-token', 'messaging/invalid-argument']);

async function sendToTokens(tokens, { title, body = '', link = '', image = '' }, settings) {
  if (!tokens.length) return { sent: 0, failed: 0, dead: [] };
  const messaging = await getMessaging(settings);
  if (!messaging) return { sent: 0, failed: tokens.length, dead: [] };
  let sent = 0, failed = 0;
  const dead = [];
  for (let i = 0; i < tokens.length; i += 500) {
    const batch = tokens.slice(i, i + 500);
    const res = await messaging.sendEachForMulticast({
      tokens: batch,
      notification: { title, body, ...(image ? { imageUrl: image } : {}) },
      data: { link: String(link || ''), title: String(title), body: String(body) },
      // channel + sound are created by the app (res/raw/bsa_notify); older app versions fall back to the default channel
      android: { priority: 'high', notification: { channelId: 'bsa_alerts', sound: 'bsa_notify', defaultVibrateTimings: true } },
      apns: { payload: { aps: { sound: 'default' } } },
      webpush: { fcmOptions: link ? { link } : undefined, notification: { icon: '/icon-192.png' } },
    });
    sent += res.successCount;
    failed += res.failureCount;
    res.responses.forEach((r, k) => { if (!r.success && DEAD.has(r.error?.code)) dead.push(batch[k]); });
  }
  if (dead.length) await User.updateMany({}, { $pull: { pushTokens: { token: { $in: dead } } } });
  return { sent, failed, dead };
}

async function pushToUser(userId, payload) {
  try {
    const s = await Setting.get();
    if (!s.firebase?.serviceAccount) return;
    const u = await User.findById(userId).select('+pushTokens');
    const tokens = (u?.pushTokens || []).map((t) => t.token);
    if (tokens.length) await sendToTokens(tokens, payload, s);
  } catch (e) {
    console.error('push failed', e.message);
  }
}

module.exports = { getMessaging, checkFirebase, sendToTokens, pushToUser };
