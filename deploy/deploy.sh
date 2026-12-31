#!/usr/bin/env bash
# Buyselladda one-command installer for an Ubuntu/Debian VPS.
# Safe for servers that already host other sites:
#   - everything lives in APP_DIR (default /var/www/buyselladda)
#   - its own MongoDB database "buyselladda", its own PM2 process "buyselladda-api"
#   - its own nginx file for DOMAIN only; nginx is tested (nginx -t) and reloaded, never restarted
# Usage (as root, from inside the cloned repo):
#   bash deploy/deploy.sh                     # first install
#   DOMAIN=test.buyselladda.com PORT=5055 bash deploy/deploy.sh
set -euo pipefail

DOMAIN="${DOMAIN:-test.buyselladda.com}"
PORT="${PORT:-5055}"
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="$APP_DIR/backend/.env"
. "$APP_DIR/deploy/nginx-apply.sh"
CERT_EMAIL="${CERT_EMAIL:-}"

say() { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }
die() { printf '\n\033[1;31mERROR: %s\033[0m\n' "$*"; exit 1; }

[ "$(id -u)" -eq 0 ] || die "Run as root (sudo bash deploy/deploy.sh)"
command -v apt-get >/dev/null || die "This script supports Ubuntu/Debian only"
say "Installing Buyselladda from $APP_DIR for https://$DOMAIN (API port $PORT)"

# ---------- Node.js (install only if missing or older than 18) ----------
NODE_MAJOR=0
command -v node >/dev/null && NODE_MAJOR=$(node -p 'process.versions.node.split(".")[0]')
if [ "$NODE_MAJOR" -lt 18 ]; then
  say "Installing Node.js 22"
  apt-get update -y && apt-get install -y ca-certificates curl gnupg
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
else
  say "Node.js $(node -v) already installed - keeping it"
fi
command -v git >/dev/null || apt-get install -y git

# ---------- PM2 ----------
command -v pm2 >/dev/null || { say "Installing PM2"; npm install -g pm2; }

# ---------- MongoDB (reuse existing server, otherwise install) ----------
if ! (command -v mongod >/dev/null || systemctl list-unit-files 2>/dev/null | grep -q '^mongod') && ! grep -q '^MONGO_URI=' "$ENV_FILE" 2>/dev/null; then
  say "Installing MongoDB 7.0"
  . /etc/os-release
  apt-get install -y gnupg curl
  curl -fsSL https://www.mongodb.org/static/pgp/server-7.0.asc | gpg --dearmor -o /usr/share/keyrings/mongodb-server-7.0.gpg --yes
  if [ "$ID" = "ubuntu" ]; then
    CODENAME="$VERSION_CODENAME"; case "$CODENAME" in jammy|focal) ;; *) CODENAME=jammy ;; esac
    echo "deb [ arch=amd64,arm64 signed-by=/usr/share/keyrings/mongodb-server-7.0.gpg ] https://repo.mongodb.org/apt/ubuntu $CODENAME/mongodb-org/7.0 multiverse" > /etc/apt/sources.list.d/mongodb-org-7.0.list
  else
    echo "deb [ signed-by=/usr/share/keyrings/mongodb-server-7.0.gpg ] http://repo.mongodb.org/apt/debian bookworm/mongodb-org/7.0 main" > /etc/apt/sources.list.d/mongodb-org-7.0.list
  fi
  apt-get update -y && apt-get install -y mongodb-org
  systemctl enable --now mongod
else
  say "MongoDB already present - a separate database 'buyselladda' will be used"
  systemctl is-active --quiet mongod 2>/dev/null || systemctl start mongod 2>/dev/null || true
fi

# ---------- Port check ----------
if ss -ltn "( sport = :$PORT )" | grep -q LISTEN && ! pm2 describe buyselladda-api >/dev/null 2>&1; then
  die "Port $PORT is already used by another app. Re-run with a free port, e.g. PORT=5066 bash deploy/deploy.sh"
fi

# ---------- backend/.env (created once, never overwritten) ----------
if [ ! -f "$ENV_FILE" ]; then
  say "Creating backend/.env"
  ADMIN_PASS="Bsa@$(openssl rand -hex 5)"
  cat > "$ENV_FILE" <<ENV
NODE_ENV=production
PORT=$PORT
HOST=127.0.0.1
MONGO_URI=mongodb://127.0.0.1:27017/buyselladda
JWT_SECRET=$(openssl rand -hex 32)
JWT_EXPIRES=30d
CLIENT_URLS=https://$DOMAIN,http://$DOMAIN
ADMIN_EMAIL=admin@buyselladda.com
ADMIN_PASSWORD=$ADMIN_PASS
# true = OTP is shown in the app (testing only). Set to false after connecting an SMS provider.
OTP_DEV_MODE=true
ENV
  chmod 600 "$ENV_FILE"
  echo "$ADMIN_PASS" > "$APP_DIR/.admin-password"; chmod 600 "$APP_DIR/.admin-password"
fi

# ---------- Build ----------
say "Installing backend dependencies"
(cd "$APP_DIR/backend" && npm ci --omit=dev --no-audit --no-fund)
mkdir -p "$APP_DIR/backend/uploads"

say "Building website"
(cd "$APP_DIR/web" && npm ci --no-audit --no-fund && npm run build)
say "Building admin panel"
(cd "$APP_DIR/admin" && npm ci --no-audit --no-fund && npm run build)

say "Publishing static files"
rm -rf "$APP_DIR/public.new" && mkdir -p "$APP_DIR/public.new/admin"
cp -r "$APP_DIR/web/dist/." "$APP_DIR/public.new/"
cp -r "$APP_DIR/admin/dist/." "$APP_DIR/public.new/admin/"
rm -rf "$APP_DIR/public.old"; [ -d "$APP_DIR/public" ] && mv "$APP_DIR/public" "$APP_DIR/public.old"
mv "$APP_DIR/public.new" "$APP_DIR/public"
chmod -R o+rX "$APP_DIR/public" "$APP_DIR/backend/uploads"
# nginx must be able to traverse into APP_DIR
d="$APP_DIR"; while [ "$d" != "/" ]; do chmod o+x "$d"; d=$(dirname "$d"); done

# ---------- Start API with PM2 ----------
say "Starting API (pm2: buyselladda-api)"
if pm2 describe buyselladda-api >/dev/null 2>&1; then
  pm2 reload "$APP_DIR/deploy/ecosystem.config.js" --update-env
else
  pm2 start "$APP_DIR/deploy/ecosystem.config.js"
fi
pm2 save
systemctl list-unit-files 2>/dev/null | grep -q '^pm2-root' || pm2 startup systemd -u root --hp /root >/dev/null

for i in $(seq 1 20); do curl -fs "http://127.0.0.1:$PORT/api/health" >/dev/null && break; sleep 1; done
curl -fs "http://127.0.0.1:$PORT/api/health" >/dev/null || { pm2 logs buyselladda-api --lines 40 --nostream; die "API did not start (logs above)"; }

# ---------- nginx ----------
command -v nginx >/dev/null || { say "Installing nginx"; apt-get install -y nginx; systemctl enable --now nginx; }
if [ -d /etc/nginx/sites-available ]; then
  CONF=/etc/nginx/sites-available/$DOMAIN; LINK=/etc/nginx/sites-enabled/$DOMAIN
else
  CONF=/etc/nginx/conf.d/$DOMAIN.conf; LINK=""
fi
if [ -f "$CONF" ] && grep -q 'ssl_certificate' "$CONF"; then
  say "nginx config for $DOMAIN already has SSL - leaving it as is"
else
  say "Writing nginx config $CONF"
  [ -f "$CONF" ] && cp "$CONF" "$CONF.bak.$(date +%s)"
  sed -e "s#__DOMAIN__#$DOMAIN#g" -e "s#__APP_DIR__#$APP_DIR#g" -e "s#__PORT__#$PORT#g" "$APP_DIR/deploy/nginx.conf.template" > "$CONF"
  [ -n "$LINK" ] && ln -sf "$CONF" "$LINK"
fi
if ! nginx -t; then
  rm -f "$CONF" ${LINK:+"$LINK"}
  die "nginx config test failed - Buyselladda config removed, nothing else was changed"
fi
nginx_apply || die "nginx could not be started (details above)"

# ---------- HTTPS ----------
SERVER_IP=$(curl -fs4 https://api.ipify.org || hostname -I | awk '{print $1}')
DNS_IP=$(getent ahostsv4 "$DOMAIN" | awk 'NR==1{print $1}')
if [ "$DNS_IP" = "$SERVER_IP" ]; then
  command -v certbot >/dev/null || apt-get install -y certbot python3-certbot-nginx
  say "Requesting SSL certificate for $DOMAIN"
  certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos --redirect ${CERT_EMAIL:+-m "$CERT_EMAIL"} ${CERT_EMAIL:---register-unsafely-without-email} \
    || echo "certbot failed - the site still works on http://$DOMAIN. Re-run: certbot --nginx -d $DOMAIN"
else
  echo "DNS for $DOMAIN points to '${DNS_IP:-nothing}', this server is $SERVER_IP."
  echo "Add an A record: $DOMAIN -> $SERVER_IP, then run: certbot --nginx -d $DOMAIN"
fi

say "Done!"
echo "Website : https://$DOMAIN"
echo "Admin   : https://$DOMAIN/admin   (login: admin@buyselladda.com)"
[ -f "$APP_DIR/.admin-password" ] && echo "Admin password: $(cat "$APP_DIR/.admin-password")  (also stored in $APP_DIR/.admin-password)"
echo "API logs: pm2 logs buyselladda-api"
echo "Optional demo data: cd $APP_DIR/backend && npm run seed"
