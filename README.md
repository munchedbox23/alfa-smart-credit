# Alfa Smart Credit

AI-powered lending portal for small and micro businesses. Built for the Alfa Future hackathon.

## Структура

```text
frontend/    React + TypeScript
backend/     Go
ml/          Python
docs/        договорённости команды
.github/     заготовка GitHub Actions
```

## GitHub Actions

Подготовлены отдельные jobs `Frontend`, `Backend` и `ML`. Зелёный workflow означает, что код протестирован.

Проверки включатся после появления:

| Направление | Что добавить вместе с первой реализацией |
| --- | --- |
| Frontend | `package.json`, `package-lock.json`, скрипт `npm run check` и конфигурации ESLint, форматирования, TypeScript, тестов и сборки |
| Backend | `go.mod`, код; запускаются gofmt, go vet, go test и go build |
| ML | `pyproject.toml`, `uv.lock`, конфигурации Ruff и pytest, тесты |

Локально те же команды доступны через `make check` и `make frontend-check`, `make backend-check`, `make ml-check`. Сейчас они только сообщают о пропуске. Frontend использует npm; управление версиями Node.js через nvm не требуется.

## Документация

- [Архитектура — план](docs/architecture.md)
- [Согласование API](docs/api.md)
