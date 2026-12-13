const { Setting } = require('../models');

// Sends OTP through the provider configured in Admin > Settings > OTP / SMS. Returns true if sent.
async function sendOtpSms(phone, code) {
  const s = await Setting.get();
  if (s.sms?.provider === 'msg91' && s.sms.msg91AuthKey && s.sms.msg91TemplateId) {
    try {
      const url = `https://control.msg91.com/api/v5/otp?template_id=${encodeURIComponent(s.sms.msg91TemplateId)}&mobile=91${phone}&otp=${code}`;
      const r = await fetch(url, { method: 'POST', headers: { authkey: s.sms.msg91AuthKey, 'Content-Type': 'application/json' } });
      if (r.ok) return true;
      console.error('MSG91 error', r.status, await r.text().catch(() => ''));
    } catch (e) {
      console.error('MSG91 failed', e.message);
    }
    return false;
  }
  console.log(`[OTP] ${phone}: ${code}`);
  return false;
}

module.exports = { sendOtpSms };
