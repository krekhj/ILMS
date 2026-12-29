#!/bin/sh
set -eu
umask 077
set -C
db=$(openssl rand -hex 24)
cat > .env <<VARS
POSTGRES_PASSWORD=$db
APP_DB_PASSWORD=$(openssl rand -hex 24)
JWT_SECRET=$(openssl rand -hex 48)
ADMIN_LOGIN=admin
ADMIN_PASSWORD=$(openssl rand -hex 16)
DATABASE_URL=postgresql://uolp:$db@127.0.0.1:55439/uolp
PORT=3080
COOKIE_SECURE=false
VARS
