#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${1:-/opt/pubgfriends}"

if [[ ! -d "${APP_DIR}" ]]; then
  echo "Directory not found: ${APP_DIR}"
  echo "Usage: bash scripts/update-vps.sh [/opt/pubgfriends]"
  exit 1
fi

cd "${APP_DIR}"

echo "==> Pulling latest code"
git pull --ff-only

echo "==> Installing dependencies"
npm ci

echo "==> Running migrations"
npx prisma migrate deploy

echo "==> Building app"
npm run build

echo "==> Restarting PM2 app"
if pm2 describe pubgfriends >/dev/null 2>&1; then
  pm2 restart pubgfriends --update-env
else
  pm2 start npm --name pubgfriends -- start
fi

pm2 save
echo "Done. Service 'pubgfriends' updated."
