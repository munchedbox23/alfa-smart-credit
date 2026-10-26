#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

env_value() { { grep -E "^$1=" .env 2>/dev/null || true; } | tail -n1 | cut -d= -f2-; }

if ! grep -q '^POSTGRES_PASSWORD=' .env 2>/dev/null; then
  echo "В $(pwd)/.env нет POSTGRES_PASSWORD. Создайте файл по образцу .env.example и запустите деплой снова." >&2
  exit 1
fi

WEB_PORT="${WEB_PORT:-$(env_value WEB_PORT)}"
WEB_PORT="${WEB_PORT:-8081}"
COMPOSE_FILE="${COMPOSE_FILE:-$(env_value COMPOSE_FILE)}"
case "$COMPOSE_FILE" in *assistant*) WITH_ASSISTANT=1 ;; *) WITH_ASSISTANT=0 ;; esac

echo "==> Собираем и запускаем ядро"
docker compose up -d --build db ml backend frontend

echo "==> Проверяем здоровье"
healthy=0
for _ in $(seq 1 40); do
  if curl -fsS "localhost:${WEB_PORT}/api/v1/healthz" >/dev/null 2>&1; then
    healthy=1
    break
  fi
  sleep 3
done
if [ "$healthy" != 1 ]; then
  echo "Сервис не ответил за 2 минуты" >&2
  docker compose ps >&2
  docker compose logs --tail 30 backend frontend >&2
  exit 1
fi
echo "    готово: сервис отвечает"

if [ "$WITH_ASSISTANT" = 1 ]; then
  echo "==> Запускаем ассистента в фоне (первая загрузка модели занимает несколько минут)"
  nohup docker compose up -d --build mcp-tools llm assistance >> assistant-deploy.log 2>&1 &
  echo "    ход загрузки: docker compose logs -f llm; журнал запуска: assistant-deploy.log"
  echo "    пока ассистент не готов, кабинет отвечает резервным текстом"
else
  echo "==> Ассистент не включён (в .env нет COMPOSE_FILE с docker-compose.assistant.yml)"
fi

docker image prune -f >/dev/null
docker builder prune -f >/dev/null
