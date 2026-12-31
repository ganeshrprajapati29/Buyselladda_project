# Sourced by deploy scripts: apply nginx config whether nginx runs under systemd, by hand, or not at all.
nginx_apply() {
  nginx -t || return 1
  if systemctl is-active --quiet nginx 2>/dev/null; then
    systemctl reload nginx
  elif pgrep -x nginx >/dev/null 2>&1; then
    echo "  nginx is running outside systemd - reloading it directly"
    nginx -s reload
  else
    local busy
    busy=$(ss -ltnpH '( sport = :80 or sport = :443 )' 2>/dev/null | grep -v '"nginx"' | grep -oE 'users:\(\("[^"]+",pid=[0-9]+' | sort -u)
    if [ -n "$busy" ]; then
      echo
      echo "nginx is stopped and port 80/443 is held by another program:"
      echo "$busy" | sed 's/users:((/  /'
      echo "That program (not nginx) is serving your domains. Stop/disable it, e.g.:"
      echo "  systemctl stop apache2 && systemctl disable apache2      # if it is apache2/httpd"
      echo "  docker ps                                                 # if it is docker-proxy"
      echo "then run this script again."
      return 1
    fi
    echo "  nginx was stopped - starting it"
    systemctl enable nginx >/dev/null 2>&1 || true
    systemctl start nginx 2>/dev/null || nginx
    sleep 1
    pgrep -x nginx >/dev/null || { systemctl status nginx --no-pager -l | tail -15; journalctl -u nginx --no-pager -n 15; return 1; }
  fi
}
