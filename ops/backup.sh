#!/bin/sh
set -eu
umask 077
while true; do
  file="/backups/uolp-$(date -u +%Y%m%dT%H%M%SZ).dump"
  pg_dump -Fc -f "$file.part"
  pg_restore -l "$file.part" >/dev/null
  mv "$file.part" "$file"
  find /backups -type f -name 'uolp-*.dump' -mtime +7 -delete
  sleep 82800
done
