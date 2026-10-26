# HTTP API сайта

Все запросы идут через nginx по `/api/v1`. Полная спецификация со схемами полей и ответов: [OpenAPI](../backend/api/openapi.yaml). Готовые примеры: [Postman](api.postman_collection.json) и [requests.http](requests.http).

## Как работать

1. `GET /api/v1/healthz` проверяет API и базу.
2. `GET /api/v1/catalog` возвращает публичные продукты; `GET /api/v1/demo-scenarios` — синтетические сценарии.
3. `POST /api/v1/auth/login` открывает сессию. Браузер использует HttpOnly-куку; для Postman можно запросить Bearer-токен заголовком `X-Auth-Mode: bearer`.
4. Клиент получает предложения, создаёт черновик через `POST /api/v1/applications`, сохраняет его через `PATCH /api/v1/applications/{id}` и отправляет через `POST /api/v1/applications/{id}/submit`.
5. Сотрудник банка читает очередь `GET /api/v1/manager/applications`, берёт заявку `/claim`, запрашивает сведения `/information-requests` или принимает решение `/decision`.
6. Клиент отвечает на запрос через `/information-responses`. Подписант принимает предложение и подписывает его через `/offer/accept` и `/offer/sign`. Документы доступны через `/files/{kind}`.

Суммы в API передаются строкой в копейках: `"120000000"` = 1 200 000 ₽. Меняющие запросы используют `expected_version` и `operation_key`, чтобы обнаруживать конфликт версий и безопасно повторять команду. Ошибки имеют `code`, `message`, `field_errors`, `request_id`, `retryable`. Права проверяет сервер, а не интерфейс. Подробная матрица ролей: [access-matrix.md](access-matrix.md). Состояния заявки: [state-diagram.md](state-diagram.md).

Ассистент доступен через `POST /api/v1/assistant/messages`; внутренний контракт отдельного сервиса описан в [api.md](api.md). Внешние реестры и БКИ в локальном запуске смоделированы.
