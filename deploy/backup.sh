#!/usr/bin/env bash
# Daily encrypted pg_dump to Cloudflare R2. Needs rclone remote "r2" and AGE_RECIPIENT (age public key).
set -euo pipefail
cd /opt/dari
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
docker compose exec -T postgres pg_dump -U dari dari | gzip | age -r "$AGE_RECIPIENT" > "/tmp/dari-$STAMP.sql.gz.age"
rclone copy "/tmp/dari-$STAMP.sql.gz.age" r2:dari-backups/
rm -f "/tmp/dari-$STAMP.sql.gz.age"
rclone delete r2:dari-backups/ --min-age 30d
