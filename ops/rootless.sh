#!/usr/bin/env bash
# Local Linux profile. Only talk to this user's dedicated Docker socket.
set -euo pipefail
cd "$(dirname "$0")/.."
tools="$PWD/.local/docker-tools"
runtime="/run/user/$(id -u)"
unset DOCKER_CONTEXT DOCKER_TLS_VERIFY DOCKER_CERT_PATH
export DOCKER_CONFIG="$tools/config"
export DOCKER_HOST="unix://$runtime/uolp-docker.sock"
export PORT="${PORT:-3081}"

if ! docker info >/dev/null 2>&1; then
  if [[ ! -x "$tools/bin/dockerd-rootless.sh" ]]; then
    echo "Локальный комплект Docker Rootless не найден. Инструкции для стандартного Docker приведены в README.md." >&2
    exit 1
  fi
  if ! systemctl --user is-active --quiet uolp-docker; then
    systemd-run --user --unit=uolp-docker --collect \
      --property=Delegate=yes --property=Type=exec --property=KillMode=mixed \
      --setenv=PATH="$tools/bin:$tools/usr/bin:/usr/bin" \
      --setenv=LD_LIBRARY_PATH="$tools/usr/lib" \
      --setenv=DOCKERD_ROOTLESS_ROOTLESSKIT_STATE_DIR="$runtime/uolp-rootlesskit" \
      --setenv=XDG_CONFIG_HOME="$tools/daemon-config" \
      --setenv=XDG_DATA_HOME="$tools/daemon-data" \
      "$tools/bin/dockerd-rootless.sh" --host="$DOCKER_HOST" \
      --exec-root="$runtime/uolp-docker-exec" --pidfile="$runtime/uolp-docker.pid" \
      --data-root="$PWD/.local/docker-data" --storage-driver=overlay2
  fi
  for attempt in {1..60}; do
    if docker info >/dev/null 2>&1; then break; fi
    sleep 0.5
  done
  docker info >/dev/null
fi
if [[ ${1:-} == test ]]; then
  exec npm run test:compose
fi
exec docker compose "$@"
