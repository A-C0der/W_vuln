
#!/usr/bin/env bash
# W-Vuln installer for Kali/Debian. Review before running.
set -Eeuo pipefail
BLUE='\033[0;34m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; GREEN='\033[0;32m'; RESET='\033[0m'
info(){ echo -e "${BLUE}[INFO]${RESET} $*"; }; warn(){ echo -e "${YELLOW}[WARN]${RESET} $*"; }; error(){ echo -e "${RED}[ERROR]${RESET} $*" >&2; }; ok(){ echo -e "${GREEN}[OK]${RESET} $*"; }
trap 'error "Stopped at line $LINENO. Check the error above and logs; no automatic rollback was performed."' ERR
[[ $EUID -eq 0 ]] || { error 'Run with sudo: sudo bash install_w_vuln.sh'; exit 1; }
SOURCE_DIR="${SOURCE_DIR:-/home/kali/Documents/redteam/W_vuln}"
PROJECT_DIR=/var/www/html/W_vuln
FRONTEND_DIR="$PROJECT_DIR/frontend"
VENV_DIR="$PROJECT_DIR/venv"
SERVICE_NAME=w-vuln
DB_BASE=W_vuln_scanner
DB_USER_DEFAULT=sec_001_code
ADMIN_DEFAULT=sec_001_code
SETTINGS_MODULE="${DJANGO_SETTINGS_MODULE:-W_vuln.settings}"

printf "${BLUE}====================================\n       W-VULN INSTALLER\n====================================${RESET}\n"
warn 'This script installs packages and changes PostgreSQL, Nginx and systemd.'
warn 'Back up your project/database first. Existing Nginx default config will be backed up.'
read -r -p 'Continue? [y/N]: ' CONFIRM
[[ "$CONFIRM" =~ ^[Yy]$ ]] || exit 0
read -r -p "PostgreSQL username [$DB_USER_DEFAULT]: " DB_USER; DB_USER="${DB_USER:-$DB_USER_DEFAULT}"
read -r -s -p 'PostgreSQL password (enter the password to set): ' DB_PASSWORD; echo
[[ -n "$DB_PASSWORD" ]] || { error 'Database password cannot be empty'; exit 1; }
read -r -p "Django admin username [$ADMIN_DEFAULT]: " ADMIN_USER; ADMIN_USER="${ADMIN_USER:-$ADMIN_DEFAULT}"
read -r -s -p 'Django admin password (enter the password to set): ' ADMIN_PASSWORD; echo
[[ -n "$ADMIN_PASSWORD" ]] || { error 'Admin password cannot be empty'; exit 1; }

# Prefer Python 3.11–3.13; Python 3.14 can break pinned dependencies.
PYTHON_BIN=''
for c in python3.12 python3.13 python3.11 python3; do
  if command -v "$c" >/dev/null 2>&1; then
    v=$("$c" -c 'import sys; print(f"{sys.version_info.major}.{sys.version_info.minor}")')
    if [[ "$v" != 3.14 ]]; then PYTHON_BIN=$(command -v "$c"); break; fi
  fi
done
[[ -n "$PYTHON_BIN" ]] || { error 'No usable Python interpreter found'; exit 1; }
info "Using $PYTHON_BIN ($($PYTHON_BIN --version 2>&1))"
[[ -d "$SOURCE_DIR" || -d "$PROJECT_DIR" ]] || { error "Project not found at $SOURCE_DIR or $PROJECT_DIR"; exit 1; }

export DEBIAN_FRONTEND=noninteractive
info 'Installing system packages...'
apt-get update
apt-get install -y python3-venv python3-pip build-essential libpq-dev postgresql postgresql-contrib nginx nodejs npm curl ca-certificates

if [[ ! -d "$PROJECT_DIR" ]]; then
  info "Copying project into $PROJECT_DIR (source is kept as backup)..."
  mkdir -p /var/www/html
  cp -a "$SOURCE_DIR" "$PROJECT_DIR"
else
  warn "$PROJECT_DIR already exists; using existing copy. Source directory is untouched."
fi
[[ -f "$PROJECT_DIR/manage.py" ]] || { error 'manage.py missing'; exit 1; }
[[ -f "$PROJECT_DIR/requirements.txt" ]] || { error 'requirements.txt missing'; exit 1; }
[[ -d "$FRONTEND_DIR" ]] || { error 'frontend directory missing'; exit 1; }

SERVICE_USER=kali
if ! id kali >/dev/null 2>&1; then
  SERVICE_USER=w-vuln
  id w-vuln >/dev/null 2>&1 || useradd --system --home "$PROJECT_DIR" --shell /usr/sbin/nologin w-vuln
fi
chown -R "$SERVICE_USER:$SERVICE_USER" "$PROJECT_DIR"

info 'Starting PostgreSQL...'
systemctl enable --now postgresql
sudo -u postgres psql -v ON_ERROR_STOP=1 -c 'SELECT version();' >/dev/null
# Use psql variables for safely quoted password/user values.
if sudo -u postgres psql -tAc "SELECT 1 FROM pg_roles WHERE rolname = '$DB_USER'" | grep -q 1; then
  info "Role $DB_USER exists; setting the requested password."
  sudo -u postgres psql -v ON_ERROR_STOP=1 -v dbuser="$DB_USER" -v dbpass="$DB_PASSWORD" -c 'ALTER ROLE :"dbuser" WITH LOGIN PASSWORD :'"'dbpass'"';'
else
  sudo -u postgres psql -v ON_ERROR_STOP=1 -v dbuser="$DB_USER" -v dbpass="$DB_PASSWORD" -c 'CREATE ROLE :"dbuser" WITH LOGIN PASSWORD :'"'dbpass'"';'
fi
DB_NAME=$DB_BASE; i=0
while sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname = '$DB_NAME'" | grep -q 1; do i=$((i+1)); DB_NAME="${DB_BASE}${i}"; done
info "Creating database $DB_NAME (adds a numeric suffix if the base name already exists)..."
sudo -u postgres createdb --owner="$DB_USER" "$DB_NAME"
sudo -u postgres psql -v ON_ERROR_STOP=1 -v dbuser="$DB_USER" -v dbname="$DB_NAME" -c 'GRANT ALL PRIVILEGES ON DATABASE :"dbname" TO :"dbuser";'

info 'Preparing Python virtual environment...'
if [[ -e "$VENV_DIR" ]] && ! "$VENV_DIR/bin/python" --version >/dev/null 2>&1; then
  warn 'Existing virtual environment is broken; backing it up before replacement.'
  mv "$VENV_DIR" "${VENV_DIR}.broken.$(date +%Y%m%d%H%M%S)"
fi
[[ -x "$VENV_DIR/bin/python" ]] || "$PYTHON_BIN" -m venv "$VENV_DIR"
"$VENV_DIR/bin/python" -m pip install --upgrade pip setuptools wheel
"$VENV_DIR/bin/python" -m pip install -r "$PROJECT_DIR/requirements.txt"

# A deployment settings module keeps the original settings.py intact.
cat > "$PROJECT_DIR/deploy_settings.py" <<PYEOF
from ${SETTINGS_MODULE} import *
import os
DATABASES = {"default": {"ENGINE": "django.db.backends.postgresql", "NAME": os.environ.get("W_VULN_DB_NAME", "${DB_NAME}"), "USER": os.environ.get("W_VULN_DB_USER", "${DB_USER}"), "PASSWORD": os.environ.get("W_VULN_DB_PASSWORD", ""), "HOST": os.environ.get("W_VULN_DB_HOST", "127.0.0.1"), "PORT": os.environ.get("W_VULN_DB_PORT", "5432")}}
STATIC_ROOT = os.environ.get("W_VULN_STATIC_ROOT", "${PROJECT_DIR}/staticfiles")
PYEOF
chown "$SERVICE_USER:$SERVICE_USER" "$PROJECT_DIR/deploy_settings.py"
ENV_FILE="/etc/${SERVICE_NAME}.env"
umask 077
cat > "$ENV_FILE" <<ENVEOF
W_VULN_DB_NAME=${DB_NAME}
W_VULN_DB_USER=${DB_USER}
W_VULN_DB_PASSWORD=${DB_PASSWORD}
W_VULN_DB_HOST=127.0.0.1
W_VULN_DB_PORT=5432
DJANGO_SETTINGS_MODULE=deploy_settings
ENVEOF
chmod 600 "$ENV_FILE"

info 'Building React frontend...'
if [[ -f "$FRONTEND_DIR/package-lock.json" ]]; then (cd "$FRONTEND_DIR" && npm ci); else (cd "$FRONTEND_DIR" && npm install); fi
(cd "$FRONTEND_DIR" && npm run build)
[[ -f "$FRONTEND_DIR/dist/index.html" ]] || { error 'React build did not create frontend/dist/index.html'; exit 1; }

info 'Checking Django and applying migrations...'
cd "$PROJECT_DIR"
"$VENV_DIR/bin/python" manage.py check --settings=deploy_settings
"$VENV_DIR/bin/python" manage.py migrate --noinput --settings=deploy_settings
"$VENV_DIR/bin/python" manage.py collectstatic --noinput --settings=deploy_settings || warn 'collectstatic failed; review static file settings.'
export W_VULN_ADMIN_USERNAME="$ADMIN_USER" W_VULN_ADMIN_PASSWORD="$ADMIN_PASSWORD"
"$VENV_DIR/bin/python" manage.py shell --settings=deploy_settings <<'PYEOF'
import os
from django.contrib.auth import get_user_model
User = get_user_model()
username = os.environ['W_VULN_ADMIN_USERNAME']
password = os.environ['W_VULN_ADMIN_PASSWORD']
user, created = User.objects.get_or_create(username=username, defaults={'is_staff': True, 'is_superuser': True, 'is_active': True})
user.is_staff = user.is_superuser = user.is_active = True
user.set_password(password)
user.save()
print('Django admin user created/updated:', username)
PYEOF
unset W_VULN_ADMIN_PASSWORD

info 'Configuring Nginx default site...'
NGINX_SITE=/etc/nginx/sites-available/default
NGINX_ENABLED=/etc/nginx/sites-enabled/default
if [[ -f "$NGINX_SITE" ]]; then cp -a "$NGINX_SITE" "${NGINX_SITE}.backup.$(date +%Y%m%d%H%M%S)"; fi
cat > "$NGINX_SITE" <<NGINXEOF
server {
    listen 80;
    server_name localhost;
    root ${FRONTEND_DIR}/dist;
    index index.html;
    client_max_body_size 25m;
    location / { try_files \$uri \$uri/ /index.html; }
    location /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 600s;
        proxy_connect_timeout 60s;
    }
    location /static/ { alias ${PROJECT_DIR}/staticfiles/; }
}
NGINXEOF
mkdir -p /etc/nginx/sites-enabled
ln -sfn "$NGINX_SITE" "$NGINX_ENABLED"
nginx -t

info 'Creating systemd service...'
cat > "/etc/systemd/system/${SERVICE_NAME}.service" <<SVCEOF
[Unit]
Description=W-Vuln Django Backend
After=network.target postgresql.service
Wants=postgresql.service
[Service]
Type=simple
User=${SERVICE_USER}
Group=${SERVICE_USER}
WorkingDirectory=${PROJECT_DIR}
EnvironmentFile=${ENV_FILE}
Environment=PYTHONUNBUFFERED=1
ExecStart=${VENV_DIR}/bin/python ${PROJECT_DIR}/manage.py runserver 127.0.0.1:8000 --settings=deploy_settings
Restart=on-failure
RestartSec=5
[Install]
WantedBy=multi-user.target
SVCEOF
systemctl daemon-reload
systemctl enable "$SERVICE_NAME"
systemctl reset-failed "$SERVICE_NAME" || true
systemctl restart "$SERVICE_NAME"
systemctl enable --now nginx
sleep 2
if ! systemctl is-active --quiet "$SERVICE_NAME"; then
  error 'Django service failed. Recent logs:'
  journalctl -u "$SERVICE_NAME" -n 60 --no-pager || true
  exit 1
fi
ok 'W-Vuln service is active.'
ok 'Nginx configuration is valid.'
printf "\n${GREEN}========== W-VULN INSTALL SUMMARY ==========\n${RESET}"
printf "${BLUE}Project path:${RESET} %s\n" "$PROJECT_DIR"
printf "${BLUE}Frontend URL:${RESET} http://localhost/\n"
printf "${BLUE}Database:${RESET} %s\n" "$DB_NAME"
printf "${BLUE}DB username:${RESET} %s\n" "$DB_USER"
printf "${BLUE}DB password:${RESET} %s\n" "$DB_PASSWORD"
printf "${BLUE}Django admin username:${RESET} %s\n" "$ADMIN_USER"
printf "${BLUE}Django admin password:${RESET} %s\n" "$ADMIN_PASSWORD"
printf "${YELLOW}Service status:${RESET} systemctl status %s\n" "$SERVICE_NAME"
printf "${YELLOW}Service logs:${RESET} journalctl -u %s -f\n" "$SERVICE_NAME"
warn 'Django runserver is for development/demo, not production. Use Gunicorn for production deployment.'
warn 'Credentials are printed on screen as requested; avoid screenshots/log capture and rotate shared credentials.'

