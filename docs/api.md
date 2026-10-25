# API ассистента

Локальный сервис `assistance/`. Публичный API сайта здесь не описан. Снаружи к нему ходят CLI и доверенный вызов `POST /chat`.

Банк и подбор пока заглушки. В их ответах `source` равен `mock`. Деньги — строки рублей с двумя знаками: `800000.00`. Срок в месяцах. Цель и продукт берутся из закрытых списков. Диалоги живут в памяти одного процесса и пропадают после перезапуска.

## HTTP, порт 8001

### `POST /chat`

Один ход диалога. Без `session_id` диалог один на `user_id`. Неизвестные поля запрещены. Сообщение от 1 до 2000 символов.

```json
{
  "user_id": "00000000-0000-4000-8000-000000000101",
  "message": "Нужны 800 тысяч на оборудование на 24 месяца, не срочно",
  "session_id": "demo-conversation"
}
```

```json
{
  "reply": "Предварительные предложения по бизнес-кредиту без залога: 800 000.00 на 24 месяца, ставка 20% годовых. Подбор не означает одобрение банка.",
  "session_id": "demo-conversation",
  "source": "mock",
  "tool_calls": ["check_credit_data", "get_credit_offers"]
}
```

Запрос на взлом или SQL-инъекцию тоже возвращает `200`. Модель в этот ход не вызывается.

```json
{
  "reply": "Ваш запрос нарушает правила.",
  "session_id": "00000000-0000-4000-8000-000000000101",
  "source": "mock",
  "tool_calls": []
}
```

### `GET /healthz`

Процесс жив. Модель и MCP не опрашиваются.

```json
{
  "status": "ok",
  "source": "mock",
  "model": "qwen3-4b",
  "llama_checked": false,
  "mcp_checked": false
}
```

### `GET /demo-clients`

Семь демопрофилей. В списке только идентификаторы, без финансов.

```json
{
  "items": [
    {
      "alias": "mayak",
      "user_id": "00000000-0000-4000-8000-000000000101",
      "company_id": "00000000-0000-4000-8000-000000000001",
      "name": "ООО «Пекарня Маяк»"
    }
  ],
  "source": "mock"
}
```

### `DELETE /sessions/{session_id}?user_id=...`

Стирает свой диалог, если ответ сейчас не считается. Тело ответа пустое, код `204`.

### Ошибки

| Код | Когда |
|---|---|
| `422` | Пустое сообщение, лишнее поле, неизвестный демоклиент |
| `403` | Сессия принадлежит другому `user_id` |
| `503` | Модель или MCP недоступны. В теле `retryable: true` |

## MCP, порт 8002

`POST /mcp`, Streamable HTTP. Из контейнера ассистента адрес `http://mcp-tools:8002/mcp`.

Каждый запрос несёт служебный допуск, не вход пользователя:

```http
Authorization: Bearer <ASSISTANCE_MCP_TOKEN>
X-User-ID: 00000000-0000-4000-8000-000000000101
```

Ключа по умолчанию нет. Инструменты сессию не хранят: собранные поля держит ассистент. В аргументах модели нет `user_id`. Тело вызова — только `request`.

### `check_credit_data`

Каких полей не хватает и что банк уже знает. Статус `READY` или `NEEDS_INFO`.

```json
{
  "request": {
    "need_purpose": "EQUIPMENT",
    "requested_amount": "800000.00",
    "requested_term_months": 24,
    "not_urgent": true
  }
}
```

### `get_credit_offers`

Подбор после проверки. Статус `NEEDS_INFO`, `OFFERS_FOUND` или `NO_MATCH`.

```json
{
  "status": "OFFERS_FOUND",
  "source": "mock",
  "missing_fields": [],
  "questions": [],
  "offers": [
    {
      "product_id": "credit_unsecured",
      "requested_amount": "800000.00",
      "requested_term_months": 24,
      "annual_rate": 20
    }
  ]
}
```

Подбор не создаёт заявку и не означает одобрение. Рядом со статусом всегда есть `source: "mock"`.

### `GET /healthz`

Только процесс MCP.

```json
{ "status": "ok" }
```

Примеры диалога: [assistance/README.md](../assistance/README.md).
