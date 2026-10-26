# Матрица доступа

Файл создаётся тестом `TestWriteAccessMatrixDoc` из той же таблицы, которую проверяет `TestAccessMatrix`.
Ожидания заданы независимо от текущих ответов сервера и сверяются с реальными HTTP-вызовами.

- `ok` — запрос допущен к выполнению: проверки доступа пройдены, дальше возможен любой ответ бизнес-логики (200, 201, 409, 422…).
- `401` — нет входа, `403` — недостаточно прав, `404` — объект чужой компании или не существует, `204` — успешный ответ без тела.
- Роли: подписант и сотрудник без подписи — одна компания, «Чужая компания» — подписант другой компании; менеджер, андеррайтер и риск-администратор — сотрудники банка с разными флагами прав.

| Операция | Без входа | Подписант | Сотрудник без подписи | Чужая компания | Менеджер | Андеррайтер | Риск-администратор |
|---|---|---|---|---|---|---|---|
| `GET /me` | 401 | ok | ok | ok | ok | ok | ok |
| `GET /offers` | 401 | ok | ok | ok | ok | ok | ok |
| `GET /applications` | 401 | ok | ok | ok | 403 | 403 | 403 |
| `POST /applications` | 401 | ok | ok | ok | 403 | 403 | 403 |
| `GET /applications/{app}` | 401 | ok | ok | 404 | ok | ok | ok |
| `PATCH /applications/{draft}` | 401 | ok | ok | 404 | 403 | 403 | 403 |
| `POST /applications/{draft}/submit` | 401 | ok | 403 | 404 | 403 | 403 | 403 |
| `GET /applications/{app}/events` | 401 | ok | ok | 404 | ok | ok | ok |
| `POST /applications/{app}/information-responses` | 401 | ok | 403 | 404 | 403 | 403 | 403 |
| `POST /applications/{app}/offer/accept` | 401 | ok | 403 | 404 | 403 | 403 | 403 |
| `POST /applications/{app}/offer/sign` | 401 | ok | 403 | 404 | 403 | 403 | 403 |
| `POST /applications/{app}/offer/handoff` | 401 | ok | ok | 404 | 403 | 403 | 403 |
| `GET /applications/{app}/messages` | 401 | ok | ok | 404 | ok | ok | ok |
| `POST /applications/{app}/messages` | 401 | ok | ok | 404 | ok | ok | ok |
| `POST /applications/{app}/messages/read` | 401 | ok | ok | 404 | ok | ok | ok |
| `GET /applications/{app}/files` | 401 | 409 | 409 | 404 | 409 | 409 | 409 |
| `GET /applications/{app}/files/terms` | 401 | 409 | 409 | 404 | 409 | 409 | 409 |
| `GET /applications/{app}/documents` | 401 | ok | ok | 404 | ok | ok | ok |
| `POST /applications/{app}/documents` | 401 | ok | ok | 404 | 403 | 403 | 403 |
| `GET /applications/{app}/documents/{doc}/content` | 401 | ok | ok | 404 | ok | ok | ok |
| `DELETE /applications/{app}/documents/{doc}` | 401 | 204 | 403 | 404 | 403 | 403 | 403 |
| `POST /assistant/messages` | 401 | ok | ok | ok | 403 | 403 | 403 |
| `GET /assistant/history` | 401 | ok | ok | ok | 403 | 403 | 403 |
| `DELETE /assistant/history` | 401 | 204 | 204 | 204 | 403 | 403 | 403 |
| `POST /auth/password` | 401 | ok | ok | ok | ok | ok | ok |
| `POST /auth/logout-all` | 401 | 204 | 204 | 204 | 204 | 204 | 204 |
| `GET /company/team` | 401 | ok | ok | ok | 403 | 403 | 403 |
| `POST /company/invitations` | 401 | 201 | 403 | 201 | 403 | 403 | 403 |
| `POST /company/invitations/{inv}/resend` | 401 | ok | 403 | 404 | 403 | 403 | 403 |
| `DELETE /company/invitations/{inv}` | 401 | 204 | 403 | 404 | 403 | 403 | 403 |
| `PATCH /company/employees/{emp}` | 401 | ok | 403 | 404 | 403 | 403 | 403 |
| `DELETE /company/employees/{emp}/access` | 401 | 204 | 403 | 404 | 403 | 403 | 403 |
| `GET /company/audit` | 401 | ok | 403 | ok | 403 | 403 | 403 |
| `GET /notifications` | 401 | ok | ok | ok | ok | ok | ok |
| `GET /notifications/unread-count` | 401 | ok | ok | ok | ok | ok | ok |
| `POST /notifications/read-all` | 401 | 204 | 204 | 204 | 204 | 204 | 204 |
| `GET /notifications/settings` | 401 | ok | ok | ok | ok | ok | ok |
| `PUT /notifications/settings` | 401 | ok | ok | ok | ok | ok | ok |
| `POST /notifications/{notification}/read` | 401 | 404 | 404 | 404 | 404 | 404 | 404 |
| `GET /manager/applications` | 401 | 403 | 403 | 403 | ok | ok | ok |
| `GET /manager/applications/page` | 401 | 403 | 403 | 403 | ok | ok | ok |
| `GET /manager/metrics` | 401 | 403 | 403 | 403 | ok | ok | ok |
| `GET /manager/analytics` | 401 | 403 | 403 | 403 | ok | ok | ok |
| `POST /manager/applications/{app}/claim` | 401 | 403 | 403 | 403 | ok | ok | ok |
| `POST /manager/applications/{app}/information-requests` | 401 | 403 | 403 | 403 | ok | ok | ok |
| `POST /manager/applications/{app}/decision` | 401 | 403 | 403 | 403 | 403 | ok | 403 |
| `POST /manager/applications/{app}/retry` | 401 | 403 | 403 | 403 | ok | ok | ok |
| `GET /manager/policies` | 401 | 403 | 403 | 403 | ok | ok | ok |
| `POST /manager/policies` | 401 | 403 | 403 | 403 | 403 | 403 | ok |
| `GET /manager/products` | 401 | 403 | 403 | 403 | ok | ok | ok |
| `GET /manager/products/credit_unsecured/versions` | 401 | 403 | 403 | 403 | ok | ok | ok |
| `PUT /manager/products/credit_unsecured` | 401 | 403 | 403 | 403 | 403 | 403 | ok |

## Поток событий

`GET /events/stream` — server-sent events: без входа ответ 401; вошедший пользователь получает события только своей компании (клиент) или всех заявок (сотрудник банка) и собственные уведомления. Не более пяти потоков на пользователя, шестой получает 429.

## Публичные маршруты

Доступны без входа; в таблице — ответ на заведомо неверный запрос.

| Операция | Ответ |
|---|---|
| `GET /catalog` | 200 |
| `GET /demo-profiles` | 200 |
| `GET /demo-scenarios` | 200 |
| `GET /documents/privacy` | 200 |
| `GET /healthz` | 200 |
| `GET /openapi.yaml` | 200 |
| `POST /auth/invitations/accept` | 422 |
| `POST /auth/invitations/inspect` | 410 |
| `POST /auth/login` | 401 |
| `POST /auth/logout` | 204 |
| `POST /demo-sessions` | 400 |
