#!/usr/bin/env bash
# Kundalik zaxira nusxa: baza (pg_dump) va fayllar ombori. Cron orqali ishga tushiring (deploy/README.md).
# Natija: /opt/tuylar-backups/<sana>/ ; 14 kundan eskilari o'chiriladi.
set -euo pipefail
cd "$(dirname "$0")/.."
DEST="${BACKUP_DIR:-/opt/tuylar-backups}/$(date +%F)"
mkdir -p "$DEST"

docker compose exec -T postgres pg_dump -U tuylar -d tuylar --format=custom > "$DEST/db.dump"
# Fayllar (rasmlar, musiqa): SeaweedFS ma'lumotlar papkasi
docker compose exec -T s3 tar -czf - -C /data . > "$DEST/files.tar.gz"

find "$(dirname "$DEST")" -mindepth 1 -maxdepth 1 -type d -mtime +14 -exec rm -rf {} +
echo "Zaxira: $DEST ($(du -sh "$DEST" | cut -f1))"
