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

echo "==> Запускаем на сервере"
"${SSH[@]}" "cd '$DEPLOY_PATH' && bash scripts/server-up.sh"
