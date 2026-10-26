#!/usr/bin/env bash

set -euo pipefail

APP_DIR="${APP_DIR:-$HOME/alfa-smart-credit}"

mkdir -p "$APP_DIR"
echo "==> Принимаем архив в $APP_DIR"
tar -x -C "$APP_DIR"

cd "$APP_DIR"
exec bash scripts/server-up.sh
