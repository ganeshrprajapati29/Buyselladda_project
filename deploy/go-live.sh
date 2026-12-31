#!/usr/bin/env bash
# Put the new BuySellAdda on the main domain (buyselladda.com + www).
# - Uses the app that is already installed here (same API, same database as test.buyselladda.com)
# - Backs up every nginx file that currently serves buyselladda.com, then disables only those
# - test.buyselladda.com keeps working; other sites and PM2 apps are not touched
# - Rollback: bash deploy/go-live.sh rollback
# Usage (as root, from the app folder):  bash deploy/go-live.sh
set -euo pipefail

MAIN="${MAIN:-buyselladda.com}"
WWW="www.$MAIN"
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="$APP_DIR/backend/.env"
BACKUP_ROOT=/root/bsa-nginx-backup
say() { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }
die() { printf '\n\033[1;31mERROR: %s\033[0m\n' "$*"; exit 1; }
. "$APP_DIR/deploy/nginx-apply.sh"
[ "$(id -u)" -eq 0 ] || die "Run as root"
[ -f "$ENV_FILE" ] || die "$ENV_FILE not found - run deploy/deploy.sh first"

if [ -d /etc/nginx/sites-available ]; then
  CONF=/etc/nginx/sites-available/$MAIN; LINK=/etc/nginx/sites-enabled/$MAIN
else
  CONF=/etc/nginx/conf.d/$MAIN.conf; LINK=""
fi

# ---------- rollback ----------
if [ "${1:-}" = "rollback" ]; then
  LAST=""; for d in $(ls -1d "$BACKUP_ROOT"/* 2>/dev/null); do [ -s "$d/list.txt" ] && LAST="$d"; done
  [ -n "$LAST" ] || die "No backup found in $BACKUP_ROOT"
  say "Restoring nginx files from $LAST"
  rm -f "$CONF" ${LINK:+"$LINK"}
  while IFS='|' read -r orig enabled_link; do
    cp -a "$LAST/files/$(echo "$orig" | tr '/' '_')" "$orig"
    [ -n "$enabled_link" ] && ln -sf "$orig" "$enabled_link"
    [ -f "$orig.bsa-disabled" ] && rm -f "$orig.bsa-disabled"
  done < "$LAST/list.txt"
  nginx_apply
  echo "Old site restored."
  exit 0
fi

PORT=$(grep -E '^PORT=' "$ENV_FILE" | cut -d= -f2); PORT="${PORT:-5055}"
curl -fs "http://127.0.0.1:$PORT/api/health" >/dev/null || die "API on port $PORT is not running (pm2 logs buyselladda-api)"
[ -f "$APP_DIR/public/index.html" ] || die "Website not built - run: bash deploy/update.sh"

# ---------- find the files that serve the main domain today ----------
say "Looking for nginx files that serve $MAIN"
TS=$(date +%Y%m%d-%H%M%S); BK="$BACKUP_ROOT/$TS"; mkdir -p "$BK/files"; : > "$BK/list.txt"
FILES=$(grep -RlE "server_name[^;]*[[:space:]](www\.)?${MAIN//./\\.}[[:space:];]" /etc/nginx/sites-enabled /etc/nginx/conf.d 2>/dev/null | sort -u || true)
for f in $FILES; do
  real=$(readlink -f "$f")
  [ "$real" = "$(readlink -f "$CONF")" ] && continue
  # refuse to disable a file that also serves some other domain
  others=$(grep -hoE 'server_name[^;]+' "$real" | sed 's/server_name//' | tr ' ' '\n' | grep -vE "^$|^_$|^(www\.)?${MAIN//./\\.}$" || true)
  if [ -n "$others" ]; then
    die "$real also serves: $(echo $others). Remove the $MAIN server blocks from it by hand, then re-run."
  fi
  echo "  disabling $real"
  cp -a "$real" "$BK/files/$(echo "$real" | tr '/' '_')"
  if [ -L "$f" ]; then
    echo "$real|$f" >> "$BK/list.txt"; rm -f "$f"
  else
    echo "$real|" >> "$BK/list.txt"; mv "$real" "$real.bsa-disabled"
  fi
done
[ -s "$BK/list.txt" ] || { echo "  (none found - nothing to disable)"; rm -rf "$BK"; }

# ---------- new config ----------
say "Writing $CONF"
sed -e "s#server_name __DOMAIN__;#server_name $MAIN $WWW;#" -e "s#__DOMAIN__#$MAIN#g" \
    -e "s#__APP_DIR__#$APP_DIR#g" -e "s#__PORT__#$PORT#g" "$APP_DIR/deploy/nginx.conf.template" > "$CONF"
[ -n "$LINK" ] && ln -sf "$CONF" "$LINK"
if ! nginx -t; then
  echo "nginx test failed - restoring the old setup"; bash "$0" rollback; exit 1
fi
nginx_apply || die "nginx could not be started (details above). Nothing else was changed; old files are in $BACKUP_ROOT"

# ---------- backend: allow the new origins ----------
say "Updating backend/.env (CLIENT_URLS, PUBLIC_URL)"
CUR=$(grep -E '^CLIENT_URLS=' "$ENV_FILE" | cut -d= -f2- || true)
NEW="$CUR"
for o in "https://$MAIN" "https://$WWW" "http://$MAIN" "http://$WWW"; do
  case ",$NEW," in *",$o,"*) ;; *) NEW="${NEW:+$NEW,}$o" ;; esac
done
if grep -qE '^CLIENT_URLS=' "$ENV_FILE"; then sed -i "s#^CLIENT_URLS=.*#CLIENT_URLS=$NEW#" "$ENV_FILE"; else echo "CLIENT_URLS=$NEW" >> "$ENV_FILE"; fi
if grep -qE '^PUBLIC_URL=' "$ENV_FILE"; then sed -i "s#^PUBLIC_URL=.*#PUBLIC_URL=https://$MAIN#" "$ENV_FILE"; else echo "PUBLIC_URL=https://$MAIN" >> "$ENV_FILE"; fi
pm2 restart buyselladda-api --update-env >/dev/null && pm2 save >/dev/null

# ---------- HTTPS ----------
SERVER_IP=$(curl -fs4 https://api.ipify.org || hostname -I | awk '{print $1}')
NAMES=()
for h in "$MAIN" "$WWW"; do
  ip=$(getent ahostsv4 "$h" | awk 'NR==1{print $1}' || true)
  if [ "$ip" = "$SERVER_IP" ]; then NAMES+=(-d "$h"); else echo "  $h points to '${ip:-nothing}' (server is $SERVER_IP) - skipped for SSL"; fi
done
if [ ${#NAMES[@]} -gt 0 ]; then
  command -v certbot >/dev/null || apt-get install -y certbot python3-certbot-nginx
  say "Installing SSL certificate"
  certbot --nginx "${NAMES[@]}" --cert-name "$MAIN" --non-interactive --agree-tos --redirect --expand --register-unsafely-without-email \
    || echo "certbot failed - site works on http. Re-run: certbot --nginx ${NAMES[*]} --redirect"
else
  echo "DNS of $MAIN does not point to this server yet ($SERVER_IP). Add A records for $MAIN and $WWW, then re-run this script."
fi

# ---------- check ----------
say "Checking"
for u in "https://$MAIN/" "https://$MAIN/api/health" "https://$MAIN/admin/" "https://test.$MAIN/api/health"; do
  printf '  %-40s %s\n' "$u" "$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 "$u" || echo fail)"
done
echo
echo "Live: https://$MAIN   Admin: https://$MAIN/admin"
echo "Old nginx files backed up in $BK"
echo "Undo: bash $APP_DIR/deploy/go-live.sh rollback"
