#!/usr/bin/env bash

set -euo pipefail

APP_DIR="${APP_DIR:-$HOME/alfa-smart-credit}"
WEB_PORT="${WEB_PORT:-8081}"

mkdir -p "$APP_DIR"
echo "==> Принимаем архив в $APP_DIR"
tar -x -C "$APP_DIR"

cd "$APP_DIR"
if ! grep -q '^POSTGRES_PASSWORD=' .env 2>/dev/null; then
  echo "В $APP_DIR/.env нет POSTGRES_PASSWORD. Создайте файл и запустите деплой снова." >&2
  exit 1
fi

echo "==> Собираем и запускаем"
docker compose up -d --build
docker image prune -f >/dev/null
docker builder prune -f >/dev/null

echo "==> Проверяем здоровье"
for _ in $(seq 1 30); do
  if curl -fsS "localhost:${WEB_PORT}/api/v1/healthz" >/dev/null 2>&1; then
    echo "готово: сервис отвечает"
    exit 0
  fi
  sleep 3
done
echo "Сервис не ответил за 90 секунд" >&2
docker compose ps >&2
docker compose logs --tail 30 backend frontend >&2
exit 1
