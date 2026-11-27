#!/usr/bin/env bash
# Pull the latest code and redeploy Buyselladda (keeps .env, uploads and database)
set -euo pipefail
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$APP_DIR"
git pull --ff-only
PORT=$(grep -E '^PORT=' backend/.env | cut -d= -f2)
PORT="${PORT:-5055}" bash deploy/deploy.sh
