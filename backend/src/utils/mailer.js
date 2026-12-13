const nodemailer = require('nodemailer');
const { Setting } = require('../models');

// Several SMTP accounts (e.g. Hostinger) configured in admin; each purpose can use a different one.
const transports = new Map();

function transportFor(acc) {
  const key = `${acc._id}:${acc.host}:${acc.port}:${acc.user}:${acc.pass}:${acc.secure}`;
  if (!transports.has(key)) {
    transports.set(key, nodemailer.createTransport({
      host: acc.host, port: acc.port, secure: acc.secure, auth: { user: acc.user, pass: acc.pass },
      connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 20000,
    }));
  }
  return transports.get(key);
}

function pickAccount(s, purpose, accountId) {
  const accts = s.mail?.accounts || [];
  if (!accts.length) return null;
  if (accountId) { const a = accts.find((x) => String(x._id) === String(accountId)); if (a) return a; }
  const id = s.mail.routing?.[purpose] || s.mail.routing?.default;
  return accts.find((a) => String(a._id) === String(id)) || accts.find((a) => a.status === 'connected') || accts[0];
}

async function verifyAccount(acc) {
  try {
    await transportFor(acc).verify();
    return { status: 'connected', message: 'SMTP login successful' };
  } catch (e) {
    return { status: 'error', message: e.message.slice(0, 200) };
  }
}

function layout(s, title, bodyHtml, cta) {
  const site = s.siteName || 'BuySellAdda';
  const base = process.env.PUBLIC_URL || '';
  const logo = s.branding?.logo ? `${base}${s.branding.logo}` : `${base}/logo-full.png`;
  return `<!doctype html><html><body style="margin:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#0b1b3f">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden">
<tr><td style="background:linear-gradient(90deg,#0047b8,#0057e0);padding:20px 28px"><img src="${logo}" alt="${site}" height="40" style="background:#fff;border-radius:8px;padding:4px 8px"></td></tr>
<tr><td style="padding:28px"><h2 style="margin:0 0 12px;font-size:22px">${title}</h2><div style="font-size:15px;line-height:1.6;color:#334155">${bodyHtml}</div>
${cta ? `<p style="margin:24px 0 0"><a href="${base}${cta.href}" style="background:#ff8201;color:#fff;text-decoration:none;padding:12px 22px;border-radius:10px;font-weight:bold;display:inline-block">${cta.label}</a></p>` : ''}
</td></tr>
<tr><td style="padding:18px 28px;background:#f8fafc;font-size:12px;color:#64748b">${site} · Buy • Sell • Connect — ${s.tagline || 'Har Deal, Ek Nayi Shuruaat'}<br>You received this email because you have an account on ${site}.</td></tr>
</table></td></tr></table></body></html>`;
}

/*
 * sendMail({ to, subject, title, html, cta, purpose, event })
 * purpose: default | otp | transactional | support | marketing  (picks the SMTP account)
 * event:   welcome | adStatus | orders | tickets | chat | passwordReset (can be switched off in admin)
 */
async function sendMail({ to, subject, title, html, cta, purpose = 'transactional', event, text, accountId }) {
  if (!to) return { sent: false, error: 'No recipient' };
  try {
    const s = await Setting.get();
    if (event && s.mail?.events && s.mail.events[event] === false) return { sent: false, error: 'Event disabled' };
    const acc = pickAccount(s, purpose, accountId);
    if (!acc) return { sent: false, error: 'No email account configured' };
    await transportFor(acc).sendMail({
      from: `"${acc.fromName || s.siteName}" <${acc.user}>`,
      to, subject, text: text || String(html || '').replace(/<[^>]+>/g, ' '),
      html: layout(s, title || subject, html || '', cta),
    });
    return { sent: true, from: acc.user };
  } catch (e) {
    console.error('mail failed:', e.message);
    return { sent: false, error: e.message };
  }
}

module.exports = { sendMail, verifyAccount, pickAccount };
