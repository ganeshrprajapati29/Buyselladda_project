#!/usr/bin/env bash
# Checks the Fast2SMS key from THIS server, the same way send_otp.php does, and shows Fast2SMS's raw reply.
# Usage: bash deploy/test-otp.sh                 (only checks the key / wallet, no SMS)
#        bash deploy/test-otp.sh 98XXXXXXXX      (also sends a real test OTP to this mobile)
set -uo pipefail
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV="$APP_DIR/backend/.env"
get() { grep -E "^$1=" "$ENV" 2>/dev/null | tail -1 | cut -d= -f2- | tr -d '[:space:]"'"'"; }
KEY="$(get FAST2SMS_API_KEY)"; SENDER="$(get FAST2SMS_SENDER_ID)"; TEMPLATE="$(get FAST2SMS_TEMPLATE_ID)"
SENDER="${SENDER:-CITGDN}"; TEMPLATE="${TEMPLATE:-199510}"
[ -n "$KEY" ] || { echo "No FAST2SMS_API_KEY in $ENV. Run: bash deploy/setup-otp.sh 'YOUR_KEY' CITGDN 199510"; exit 1; }

echo "Key in .env     : ${KEY:0:6}…${KEY: -4} (${#KEY} characters)"
echo "Sender / DLT    : $SENDER / $TEMPLATE"
echo "This server's IP: $(curl -s --max-time 10 https://api.ipify.org || echo unknown)"
echo
echo "1) Wallet check (no SMS):"
curl -s --max-time 20 "https://www.fast2sms.com/dev/wallet?authorization=$KEY"; echo

if [ -n "${1:-}" ]; then
  OTP=$(( RANDOM % 900000 + 100000 ))
  echo
  echo "2) Sending test OTP $OTP to $1 (same request as send_otp.php):"
  curl -s --max-time 20 "https://www.fast2sms.com/dev/bulkV2?authorization=$KEY&route=dlt&sender_id=$SENDER&message=$TEMPLATE&variables_values=$OTP%7C&flash=0&numbers=$1"; echo
fi
echo
echo "\"return\":true means it works. \"Invalid Authentication\" means Fast2SMS rejected this key from this server:"
echo " - copy the key again from Fast2SMS > Dev API (it changes if you click Regenerate), or"
echo " - if Fast2SMS > Dev API has IP whitelisting on, add the server IP shown above."
