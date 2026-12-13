#!/usr/bin/env bash
# Turns on real OTP SMS via Fast2SMS (website + app). The key is stored only in backend/.env on this server.
# Usage: bash deploy/setup-otp.sh <FAST2SMS_API_KEY> [SENDER_ID] [DLT_TEMPLATE_ID]
set -euo pipefail
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV="$APP_DIR/backend/.env"
KEY="${1:-}"; SENDER="${2:-CITGDN}"; TEMPLATE="${3:-199510}"
if [ -z "$KEY" ]; then read -rsp "Fast2SMS API key: " KEY; echo; fi
[ -n "$KEY" ] || { echo "API key is required"; exit 1; }
[ -f "$ENV" ] || { echo "$ENV not found. Run deploy/deploy.sh first."; exit 1; }
setv() { if grep -q "^$1=" "$ENV"; then sed -i "s|^$1=.*|$1=$2|" "$ENV"; else echo "$1=$2" >> "$ENV"; fi; }
setv FAST2SMS_API_KEY "$KEY"
setv FAST2SMS_SENDER_ID "$SENDER"
setv FAST2SMS_TEMPLATE_ID "$TEMPLATE"
setv FAST2SMS_ROUTE dlt
setv OTP_DEV_MODE false
chmod 600 "$ENV"
# re-apply even if admin had test mode saved
cd "$APP_DIR/backend" && node -e "
require('dotenv').config({ quiet: true });
const m = require('mongoose');
m.connect(process.env.MONGO_URI).then(async () => {
  const S = require('./src/models/Setting');
  const s = await S.get();
  Object.assign(s.sms, { provider: 'fast2sms', fast2smsApiKey: process.env.FAST2SMS_API_KEY, fast2smsSenderId: process.env.FAST2SMS_SENDER_ID, fast2smsTemplateId: process.env.FAST2SMS_TEMPLATE_ID, fast2smsRoute: 'dlt' });
  const r = await require('./src/utils/sms').checkSms(s);
  s.sms.status = r.status; s.sms.statusMessage = r.message;
  await s.save();
  console.log('Fast2SMS status:', r.status, '-', r.message);
  process.exit(0);
}).catch((e) => { console.error(e.message); process.exit(1); });"
pm2 restart buyselladda-api --update-env >/dev/null && echo "Done. OTP SMS is now live on website and app."
