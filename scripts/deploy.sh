#!/usr/bin/env bash
set -euo pipefail

# Загружаем переменные окружения
if [ -f .env ]; then
  export $(cat .env | grep -v '^#' | xargs)
else
  echo "Ошибка: файл .env не найден"
  exit 1
fi

if [ -z "${DEPLOY_HOST:-}" ]; then
  echo "Ошибка: DEPLOY_HOST не задан в .env"
  exit 1
fi

echo "==> Сборка проекта..."
npm run build

echo "==> Копирование dist на стенд..."
rsync -avz --delete dist/ "$DEPLOY_HOST/"

echo "==> Готово"
