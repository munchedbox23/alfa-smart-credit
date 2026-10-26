#!/usr/bin/env bash
# Бэкап БД в сжатый SQL. Запускается на сервере из папки с docker-compose.yml.

# Раз в сутки в 03:00, пользовательский cron (crontab -e):
set -euo pipefail

umask 077

BACKUP_DIR="${BACKUP_DIR:-$HOME/alfa-backups}"
KEEP="${KEEP:-14}"
mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

file="$BACKUP_DIR/credit-$(date +%Y%m%d-%H%M%S).sql.gz"
docker compose exec -T db pg_dump -U credit -d credit --clean --if-exists | gzip > "$file"

if ! gzip -t "$file" || [ "$(stat -c%s "$file" 2>/dev/null || stat -f%z "$file")" -lt 200 ]; then
  rm -f "$file"
  echo "Бэкап не получился" >&2
  exit 1
fi

ls -1t "$BACKUP_DIR"/credit-*.sql.gz | tail -n +"$((KEEP + 1))" | xargs -r rm -f
echo "$(date '+%F %T') бэкап: $file ($(du -h "$file" | cut -f1))"
