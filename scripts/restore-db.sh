#!/usr/bin/env bash
# Восстановление БД из бэкапа. Запускается на сервере из папки с docker-compose.yml.
#
# Бэкенд на время восстановления останавливается, потом запускается снова.
set -euo pipefail

file="${1:?Укажите файл бэкапа}"
[ -f "$file" ] || { echo "Нет файла $file" >&2; exit 1; }
gzip -t "$file"

echo "Это перезапишет данные в БД. Продолжить? [y/N]"
read -r answer
[ "$answer" = "y" ] || { echo "Отменено"; exit 1; }

docker compose stop backend
gunzip -c "$file" | docker compose exec -T db psql -U credit -d credit -v ON_ERROR_STOP=1 >/dev/null
docker compose start backend
echo "Восстановлено из $file"
