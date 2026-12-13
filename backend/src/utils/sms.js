const { Setting } = require('../models');

// Removes spaces / quotes that often come along when copying the key
const cleanKey = (k) => String(k || '').trim().replace(/^['"]+|['"]+$/g, '');

/*
 * Sends the OTP SMS through the provider configured in Admin > Integrations > OTP / SMS.
 * Fast2SMS (DLT route) is a Node.js port of the original send_otp.php:
 *   GET https://www.fast2sms.com/dev/bulkV2?authorization=..&route=dlt&sender_id=..&message=<templateId>&variables_values=<otp>|&flash=0&numbers=<mobile>
 * Returns { sent: boolean, error?: string }.
 */
async function sendOtpSms(phone, code, settings) {
  const s = settings || (await Setting.get());
  const sms = s.sms || {};
  try {
    if (sms.provider === 'fast2sms') {
      const key = cleanKey(sms.fast2smsApiKey);
      if (!key) return { sent: false, error: 'Fast2SMS API key missing' };
      const q = new URLSearchParams({ authorization: key, flash: '0', numbers: phone });
      if (sms.fast2smsRoute === 'otp') {
        q.set('route', 'otp');
        q.set('variables_values', code);
      } else {
        q.set('route', 'dlt');
        q.set('sender_id', sms.fast2smsSenderId);
        q.set('message', sms.fast2smsTemplateId);
        q.set('variables_values', `${code}|`);
      }
      // exactly the same request as send_otp.php (key in the query string, plain GET)
      const res = await fetch(`https://www.fast2sms.com/dev/bulkV2?${q}`, { signal: AbortSignal.timeout(15000) });
      const data = await res.json().catch(() => ({}));
      if (data.return === true) return { sent: true };
      const msg = Array.isArray(data.message) ? data.message.join(', ') : data.message || `HTTP ${res.status}`;
      console.error('Fast2SMS error:', msg);
      return { sent: false, error: msg };
    }
    if (sms.provider === 'msg91') {
      if (!sms.msg91AuthKey || !sms.msg91TemplateId) return { sent: false, error: 'MSG91 not configured' };
      const url = `https://control.msg91.com/api/v5/otp?template_id=${encodeURIComponent(sms.msg91TemplateId)}&mobile=91${phone}&otp=${code}`;
      const r = await fetch(url, { method: 'POST', headers: { authkey: sms.msg91AuthKey, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(15000) });
      if (r.ok) return { sent: true };
      return { sent: false, error: `MSG91 HTTP ${r.status}` };
    }
  } catch (e) {
    console.error('SMS failed:', e.message);
    return { sent: false, error: 'SMS service unreachable' };
  }
  console.log(`[OTP] ${phone}: ${code}`);
  return { sent: false, error: 'No SMS provider configured' };
}

// Checks the Fast2SMS key by reading the wallet balance (no SMS is sent)
async function checkSms(s) {
  const sms = s.sms || {};
  if (sms.provider === 'none') return { status: 'not_configured', message: 'Test mode: OTP is shown on screen' };
  if (sms.provider === 'fast2sms') {
    const key = cleanKey(sms.fast2smsApiKey);
    if (!key) return { status: 'error', message: 'API key missing' };
    if (sms.fast2smsRoute === 'dlt' && (!sms.fast2smsSenderId || !sms.fast2smsTemplateId)) return { status: 'error', message: 'Sender ID and DLT template ID are required for DLT route' };
    try {
      // Wallet balance check (no SMS is sent). Same style as the PHP code: key in the query string
      let r = await fetch(`https://www.fast2sms.com/dev/wallet?authorization=${encodeURIComponent(key)}`, { signal: AbortSignal.timeout(15000) });
      let d = await r.json().catch(() => ({}));
      if (d.return !== true) {
        // some accounts only accept the key in the "authorization" header
        r = await fetch('https://www.fast2sms.com/dev/wallet', { method: 'POST', headers: { authorization: key }, signal: AbortSignal.timeout(15000) });
        const d2 = await r.json().catch(() => ({}));
        if (d2.return === true) d = d2;
      }
      if (d.return === true) return { status: 'connected', message: `Connected. Wallet balance ₹${d.wallet}` };
      return { status: 'error', message: Array.isArray(d.message) ? d.message.join(', ') : d.message || `HTTP ${r.status}` };
    } catch (e) {
      return { status: 'error', message: `Cannot reach Fast2SMS: ${e.message}` };
    }
  }
  if (sms.provider === 'msg91') return sms.msg91AuthKey && sms.msg91TemplateId ? { status: 'connected', message: 'Saved (sends on next OTP)' } : { status: 'error', message: 'Auth key and template required' };
  return { status: 'not_configured', message: '' };
}

module.exports = { sendOtpSms, checkSms };
