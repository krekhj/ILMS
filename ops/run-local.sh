#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
bash ops/local-db.sh
set -a
. ./.env
set +a
export PGUSER=uolp POSTGRES_USER=uolp POSTGRES_DB=uolp PGHOST=127.0.0.1 PGPORT=55439 PGPASSWORD="$POSTGRES_PASSWORD"
if ! psql -d uolp -Atc "SELECT 1 FROM pg_roles WHERE rolname='uolp_app'" | grep -qx 1; then
  sh ops/app-role.sh
fi
npm run migrate
./node_modules/.bin/prisma db execute --schema backend/prisma/schema.prisma --file ops/permissions.sql
npm run seed
export DATABASE_URL="postgresql://uolp_app:$APP_DB_PASSWORD@127.0.0.1:55439/uolp"
unset PGUSER PGHOST PGPORT PGPASSWORD POSTGRES_PASSWORD APP_DB_PASSWORD ADMIN_LOGIN ADMIN_PASSWORD
exec node dist/api/main.js
