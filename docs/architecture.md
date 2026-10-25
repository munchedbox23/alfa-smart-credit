# Архитектура

Планируем один монорепозиторий:

```text
React → Go API → PostgreSQL
           ├→ Python ML (ml/): POST /v1/assessments, POST /v1/recommendations
           └→ [будущий HTTP-адаптер]
                        ↓
              assistance API → llm: llama.cpp (Qwen3-4B)
                        ↓ Streamable HTTP
                    mcp-tools
                        ↓
                 заглушки банка и ML
```

Интерфейс сайта и авторизация остаются у Go. Go-адаптер к ассистенту пока не подключён. Основной `docker-compose.yml` поднимает `db`, `ml`, `backend`, `frontend`; ассистент живёт отдельно.

## ML

`ml/` — сервис из двух демонстрационных моделей, подробности в `ml/README.md`.

```text
заявка → worker (этап ML) → POST /v1/assessments → вероятность одобрения в assessments
витрина → GET /offers → POST /v1/recommendations → 4–6 карточек с вероятностью и бейджем
```

Go вызывает ML через `ML_BASE_URL`. При `ASSESSMENT_MODE=MODEL` оценка обязательна для каждой заявки: если ML не ответил, заявка уходит менеджеру с кодом `ML_UNAVAILABLE`. Витрина мягче: при ошибке или пустом ответе Go возвращает подбор из задачи компании и помечает его `source: RULES`. Кредитное решение по-прежнему принимает decision engine по правилам; ML его не подменяет.

## Ассистент

`assistance/` уже работает отдельно: CLI и внутренний `POST /chat`. Два MCP-инструмента читают заглушки банка и каталога. Заявку они не создают и кредитное решение не меняют.

```text
CLI или POST /chat
        ↓
   assistance          диалог в памяти одного процесса
        ↓ Bearer + X-User-ID
   mcp-tools           без своей истории
        ↓
   заглушки банка и ML
        ↑
   llama.cpp           только текст и вызовы инструментов
```

Три контейнера поднимает `assistance/compose.yaml`: `llm`, `mcp-tools`, `assistance`. Образ Python один. API стартует как `credit-assistant-api`, MCP как `credit-assistant-mcp`. Веса Qwen лежат в `src/models` и в образ не входят. `compose.override.yaml` отдаёт GPU только контейнеру `llm`. Без NVIDIA тот же стек запускается через `docker compose -f compose.yaml`.

Модель доступна как `llm:8080`. MCP для ассистента — `http://mcp-tools:8002/mcp`. На хост выведены только `127.0.0.1:8080`, `127.0.0.1:8001` и `127.0.0.1:8002`.

На каждый вызов инструмента уходит служебный Bearer-ключ и `X-User-ID` демоклиента. Общего пользователя внутри MCP нет, в аргументы модели идентичность не попадает. Ключ не заменяет сессию Go. `user_id` в `/chat` только выбирает демопрофиль.

Сборка образа двухэтапная. Этап `test` выполняет `pytest tests`. В рабочий образ тесты и pytest не попадают. Проверки живой модели в эту сборку не входят.
