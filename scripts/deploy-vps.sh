#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/opt/pubgfriends"
REPO_URL=""
DOMAIN=""
NODE_MAJOR="20"

usage() {
  cat <<'EOF'
Usage:
  sudo bash scripts/deploy-vps.sh --repo <git_repo_url> [--domain example.com] [--app-dir /opt/pubgfriends]

What it does:
  - Installs Node.js, PM2, Nginx, Git (Ubuntu/Debian)
  - Clones or updates the repository
  - Installs npm dependencies
  - Creates .env from .env.example if missing
  - Runs Prisma migrations (only if DATABASE_URL is set)
  - Builds and starts app with PM2
  - Configures Nginx reverse proxy (if --domain provided)

After script:
  - Fill/edit .env at APP_DIR
  - If DATABASE_URL was missing during run, execute:
      cd APP_DIR && npx prisma migrate deploy && npm run build && pm2 restart pubgfriends
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --repo)
      REPO_URL="${2:-}"
      shift 2
      ;;
    --domain)
      DOMAIN="${2:-}"
      shift 2
      ;;
    --app-dir)
      APP_DIR="${2:-}"
      shift 2
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown argument: $1"
      usage
      exit 1
      ;;
  esac
done

if [[ -z "$REPO_URL" ]]; then
  echo "Error: --repo is required."
  usage
  exit 1
fi

if [[ "${EUID}" -ne 0 ]]; then
  echo "Please run as root: sudo bash scripts/deploy-vps.sh ..."
  exit 1
fi

export DEBIAN_FRONTEND=noninteractive

echo "==> Installing system packages"
apt-get update
apt-get install -y ca-certificates curl gnupg lsb-release git nginx

if ! command -v node >/dev/null 2>&1 || ! node -v | grep -q "^v${NODE_MAJOR}\."; then
  echo "==> Installing Node.js ${NODE_MAJOR}.x"
  curl -fsSL "https://deb.nodesource.com/setup_${NODE_MAJOR}.x" | bash -
  apt-get install -y nodejs
fi

if ! command -v pm2 >/dev/null 2>&1; then
  echo "==> Installing PM2"
  npm i -g pm2
fi

echo "==> Cloning/updating app at ${APP_DIR}"
mkdir -p "$(dirname "$APP_DIR")"
if [[ -d "${APP_DIR}/.git" ]]; then
  git -C "$APP_DIR" fetch --all
  git -C "$APP_DIR" pull --ff-only
else
  rm -rf "$APP_DIR"
  git clone "$REPO_URL" "$APP_DIR"
fi

cd "$APP_DIR"

echo "==> Installing npm dependencies"
npm ci

if [[ ! -f ".env" && -f ".env.example" ]]; then
  echo "==> Creating .env from .env.example"
  cp .env.example .env
  echo "IMPORTANT: Edit ${APP_DIR}/.env and set real values."
fi

if [[ -f ".env" ]] && grep -q '^DATABASE_URL=' .env && ! grep -Eq '<|YOUR|PASSWORD|PROJECT-REF|GENERATE_A_STRONG_SECRET' .env; then
  echo "==> Running Prisma migrations"
  npx prisma migrate deploy || true
else
  echo "==> DATABASE_URL not ready, skipping migrations for now."
fi

echo "==> Building app"
npm run build

echo "==> Starting app with PM2"
if pm2 describe pubgfriends >/dev/null 2>&1; then
  pm2 restart pubgfriends --update-env
else
  pm2 start npm --name pubgfriends -- start
fi
pm2 save

echo "==> Enabling PM2 startup"
pm2 startup systemd -u root --hp /root >/tmp/pm2-startup.txt 2>/dev/null || true
bash /tmp/pm2-startup.txt >/dev/null 2>&1 || true

if [[ -n "$DOMAIN" ]]; then
  echo "==> Configuring Nginx for ${DOMAIN}"
  cat > /etc/nginx/sites-available/pubgfriends <<EOF
server {
    listen 80;
    server_name ${DOMAIN} www.${DOMAIN};

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
EOF

  rm -f /etc/nginx/sites-enabled/default
  ln -sf /etc/nginx/sites-available/pubgfriends /etc/nginx/sites-enabled/pubgfriends
  nginx -t
  systemctl enable nginx
  systemctl restart nginx
fi

echo
echo "Done."
echo "- App dir: ${APP_DIR}"
echo "- PM2 service: pubgfriends"
echo "- Local check: curl -I http://127.0.0.1:3000"
if [[ -n "$DOMAIN" ]]; then
  echo "- Domain check: http://${DOMAIN}"
  echo "- For HTTPS run: sudo certbot --nginx -d ${DOMAIN} -d www.${DOMAIN}"
fi
