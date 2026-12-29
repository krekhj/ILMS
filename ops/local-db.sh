#!/usr/bin/env bash
# Development only. Never starts or stops the system PostgreSQL service.
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
dir="$PWD/.local/postgres"
if [[ "${1:-}" = stop ]]; then
  exec pg_ctl -D "$dir" stop -m fast
fi
if [[ ! -f .env ]]; then sh ops/init-env.sh; fi
password=$(sed -n 's/^POSTGRES_PASSWORD=//p' .env)
[[ "$password" =~ ^[0-9a-f]{48}$ ]] || { echo 'Нужен локальный .env, созданный ops/init-env.sh'; exit 1; }
mkdir -p .local
if [[ ! -f "$dir/PG_VERSION" ]]; then
  initdb -D "$dir" -U uolp -A scram-sha-256 --pwfile=<(printf '%s\n' "$password") --locale=C.UTF-8
fi
if ! pg_ctl -D "$dir" status >/dev/null; then
  pg_ctl -D "$dir" -l "$dir/server.log" -o "-h 127.0.0.1 -k '' -p 55439" start
fi
export PGHOST=127.0.0.1 PGPORT=55439 PGUSER=uolp PGPASSWORD="$password"
if ! psql -d postgres -Atc "SELECT 1 FROM pg_database WHERE datname='uolp'" | grep -qx 1; then
  createdb uolp
fi
