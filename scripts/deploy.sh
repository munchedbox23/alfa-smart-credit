#!/usr/bin/env bash
set -euo pipefail

: "${DEPLOY_HOST:?Укажите DEPLOY_HOST, например user@1.2.3.4}"
DEPLOY_PORT="${DEPLOY_PORT:-22}"
DEPLOY_REF="${DEPLOY_REF:-origin/release/1.0.0}"
DEPLOY_PATH="${DEPLOY_PATH:-alfa-smart-credit}"
SSH=(ssh -p "$DEPLOY_PORT" "$DEPLOY_HOST")

echo "==> Получаем $DEPLOY_REF"
git fetch --quiet origin
git rev-parse --verify --quiet "$DEPLOY_REF" >/dev/null || { echo "Нет ссылки $DEPLOY_REF"; exit 1; }
echo "    коммит: $(git rev-parse --short "$DEPLOY_REF")"

echo "==> Отправляем код на $DEPLOY_HOST:$DEPLOY_PATH"
git archive --format=tar "$DEPLOY_REF" | "${SSH[@]}" "mkdir -p '$DEPLOY_PATH' && tar -x -C '$DEPLOY_PATH'"

echo "==> Проверяем .env на сервере"
"${SSH[@]}" "test -f '$DEPLOY_PATH/.env' && grep -q '^POSTGRES_PASSWORD=' '$DEPLOY_PATH/.env'" || {
  echo "На сервере нет $DEPLOY_PATH/.env с POSTGRES_PASSWORD. Создайте его (см. комментарий в начале скрипта) и запустите снова."
  exit 1
}

echo "==> Собираем и запускаем"
"${SSH[@]}" "cd '$DEPLOY_PATH' && docker compose up -d --build && docker image prune -f >/dev/null && docker builder prune -f >/dev/null"

echo "==> Проверяем здоровье"
for _ in $(seq 1 20); do
  if "${SSH[@]}" "curl -fsS localhost:8081/api/v1/healthz" >/dev/null 2>&1; then
    echo "    готово: сервис отвечает"
    exit 0
  fi
  sleep 3
done
echo "Сервис не ответил за минуту. Логи: ssh ... 'cd $DEPLOY_PATH && docker compose logs --tail 50'"
exit 1
