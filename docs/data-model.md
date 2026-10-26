# Модель данных

Схема построена по реальной базе PostgreSQL (миграции `backend/migrations`, версии 0001–0010). Денежные суммы хранятся в копейках, время в UTC, идентификаторы текстовые (UUID).

```mermaid
erDiagram
  application_messages ||--o{ application_documents : "message_id"
  applications ||--o{ application_documents : "application_id"
  applications ||--o{ application_messages : "application_id"
  applications ||--o{ applications : "parent_application_id"
  applications ||--o{ checks : "application_id"
  applications ||--o{ decisions : "application_id"
  applications ||--o{ disbursements : "application_id"
  applications ||--o{ events : "application_id"
  applications ||--o{ external_checks : "application_id"
  applications ||--o{ information_requests : "application_id"
  applications ||--o{ input_snapshots : "application_id"
  applications ||--o{ jobs : "application_id"
  applications ||--o{ message_reads : "application_id"
  applications ||--o{ ml_assessments : "application_id"
  applications ||--o{ stage_runs : "application_id"
  companies ||--o{ applications : "company_id"
  companies ||--o{ client_offers : "company_id"
  companies ||--o{ company_invitations : "company_id"
  companies ||--o{ users : "company_id"
  input_snapshots ||--o{ applications : "snapshot_id"
  input_snapshots ||--o{ checks : "snapshot_id"
  input_snapshots ||--o{ decisions : "snapshot_id"
  input_snapshots ||--o{ external_checks : "snapshot_id"
  input_snapshots ||--o{ jobs : "snapshot_id"
  input_snapshots ||--o{ ml_assessments : "snapshot_id"
  input_snapshots ||--o{ stage_runs : "snapshot_id"
  ml_assessments ||--o{ decisions : "analysis_run_id"
  products ||--o{ applications : "product_id"
  products ||--o{ client_offers : "product_id"
  products ||--o{ product_versions : "product_id"
  users ||--o{ application_documents : "uploaded_by"
  users ||--o{ application_messages : "author_id"
  users ||--o{ applications : "assigned_manager_id"
  users ||--o{ applications : "client_id"
  users ||--o{ assistant_messages : "user_id"
  users ||--o{ company_invitations : "invited_by"
  users ||--o{ consents : "user_id"
  users ||--o{ decisions : "decided_by"
  users ||--o{ disbursements : "handed_off_by"
  users ||--o{ disbursements : "handed_off_to"
  users ||--o{ disbursements : "signed_by"
  users ||--o{ events : "actor_id"
  users ||--o{ information_requests : "manager_id"
  users ||--o{ mail_outbox : "user_id"
  users ||--o{ message_reads : "user_id"
  users ||--o{ notification_settings : "user_id"
  users ||--o{ notifications : "user_id"
  users ||--o{ operation_keys : "actor_id"
  users ||--o{ sessions : "user_id"
  application_documents {
    text id PK
    text application_id FK
    text message_id FK
    text uploaded_by FK
    text uploader_side
    text title
    text file_name
    text content_type
    int size_bytes
    text sha256
    bytea data
    timestamptz created_at
  }
  application_messages {
    text id PK
    text application_id FK
    text author_id FK
    text author_name
    text author_side
    text body
    timestamptz created_at
  }
  applications {
    text id PK
    bigint number
    text client_id FK
    text company_id FK
    text product_id FK
    int product_version
    text parent_application_id FK
    jsonb form
    text status
    int application_version
    text snapshot_id FK
    text processing_stage
    text processing_status
    text assigned_manager_id FK
    bool manual_route_locked
    text manual_route_reason
    timestamptz submitted_at
    timestamptz status_changed_at
    timestamptz created_at
    timestamptz updated_at
  }
  assistant_messages {
    text id PK
    text user_id FK
    text session_id
    text role
    text body
    text source
    bool fallback
    timestamptz created_at
    jsonb evidence
  }
  audit_log {
    bigint id PK
    timestamptz at
    text actor_id
    text actor_name
    text actor_role
    text company_id
    text action
    text target_type
    text target_id
    jsonb details
    text request_id
    text ip
  }
  checks {
    bigint seq
    text id PK
    text application_id FK
    text snapshot_id FK
    text check_code
    text result
    bool required_for_approval
    text reason_code
    text safe_summary
    text source
    text rules_version
    timestamptz checked_at
  }
  client_offers {
    text company_id PK,FK
    text product_id PK,FK
    bigint personal_limit
    text note
    timestamptz updated_at
  }
  companies {
    text id PK
    text inn
    text name
    text legal_form
    text activity
    text region
    text registration_date
    bool business_active
    bool current_overdue
    jsonb financials
    timestamptz created_at
    jsonb task
  }
  company_invitations {
    text id PK
    text company_id FK
    text invited_by FK
    text full_name
    text position
    text phone
    bool can_prepare
    bool can_submit
    bool can_accept
    bool can_sign
    text token_hash
    timestamptz expires_at
    timestamptz accepted_at
    timestamptz cancelled_at
    timestamptz created_at
  }
  consents {
    text id PK
    text user_id FK
    text document_type
    text document_version
    timestamptz accepted_at
    text ip
    text user_agent
  }
  decisions {
    text id PK
    text application_id FK
    text outcome
    text decision_source
    text reason_code
    ARRAY reason_codes
    text client_explanation
    text internal_comment
    jsonb approved_terms
    text decided_by FK
    timestamptz decided_at
    int application_version
    int product_version
    text policy_version
    text snapshot_id FK
    text analysis_run_id FK
    bool override
  }
  disbursements {
    text application_id PK,FK
    text status
    jsonb terms
    timestamptz created_at
    timestamptz accepted_at
    timestamptz signed_at
    timestamptz disbursed_at
    text handed_off_to FK
    text handed_off_by FK
    timestamptz handed_off_at
    text signed_by FK
  }
  events {
    bigint id PK
    text application_id FK
    text event_code
    int application_version
    text actor_type
    text actor_id FK
    text correlation_id
    text from_status
    text to_status
    text message
    jsonb details
    bool internal_only
    timestamptz created_at
  }
  external_checks {
    bigint seq PK
    text id
    text application_id FK
    text snapshot_id FK
    text source
    text status
    text title
    text summary
    jsonb facts
    bool simulated
    timestamptz checked_at
  }
  information_requests {
    bigint seq
    text id PK
    text application_id FK
    text manager_id FK
    ARRAY requested_fields
    text reason_code
    text message
    text status
    jsonb response
    int requested_at_version
    int answered_at_version
    timestamptz created_at
    timestamptz answered_at
  }
  input_snapshots {
    text id PK
    text application_id FK
    int application_version
    jsonb data
    timestamptz created_at
  }
  jobs {
    bigint id PK
    text application_id FK
    text snapshot_id FK
    text kind
    text stage
    text status
    int attempt
    int max_attempts
    timestamptz run_after
    text locked_by
    timestamptz locked_at
    text last_error
    text dedup_key
    timestamptz created_at
    timestamptz finished_at
  }
  mail_outbox {
    text id PK
    text user_id FK
    text to_email
    text subject
    text body
    text notification_id
    int attempts
    timestamptz next_attempt_at
    timestamptz sent_at
    timestamptz failed_at
    text last_error
    timestamptz created_at
  }
  message_reads {
    text application_id PK,FK
    text user_id PK,FK
    timestamptz read_at
  }
  ml_assessments {
    bigint seq
    text analysis_run_id PK
    text application_id FK
    int application_version
    text snapshot_id FK
    text mode
    text outcome
    text skip_reason
    text model_id
    text model_version
    text assessment_type
    float score
    text score_meaning
    jsonb findings
    jsonb missing_fields
    text recommendation
    jsonb limitations
    timestamptz created_at
  }
  notification_settings {
    text user_id PK,FK
    bool important_only
    bool email_enabled
  }
  notifications {
    text id PK
    text user_id FK
    text kind
    text title
    text body
    text link
    text application_id
    bool important
    timestamptz read_at
    timestamptz created_at
  }
  operation_keys {
    text actor_id PK,FK
    text operation_key PK
    text scope
    text request_hash
    bytea response_body
    timestamptz created_at
  }
  policy_versions {
    text version PK
    jsonb config
    bool is_active
    timestamptz created_at
    text note
    text created_by
  }
  product_versions {
    text product_id PK,FK
    int version PK
    jsonb config
    text note
    text created_by
    timestamptz created_at
  }
  products {
    text id PK
    text family
    text name
    text description
    bool secured
    bool revolving
    bigint min_amount
    bigint max_amount
    ARRAY allowed_terms
    numeric annual_rate
    text route
    ARRAY extra_fields
    int version
    bool is_active
    int sort_order
  }
  sessions {
    text id PK
    text user_id FK
    text token_hash
    timestamptz expires_at
    timestamptz created_at
    int credentials_version
  }
  stage_runs {
    bigint seq
    text id PK
    text application_id FK
    int application_version
    text snapshot_id FK
    text stage
    int attempt
    text processing_status
    timestamptz started_at
    timestamptz finished_at
    text error_code
    text error_message
    text summary
    jsonb versions
    jsonb details
  }
  users {
    text id PK
    text phone
    text password_hash
    text role
    text full_name
    text position
    text company_id FK
    bool demo
    timestamptz created_at
    bool can_sign
    bool can_prepare
    bool can_submit
    bool can_accept
    bool can_decide
    bool can_manage_policy
    int credentials_version
    timestamptz disabled_at
    text email
  }
```

## Назначение таблиц

| Таблица | Назначение |
|---|---|
| `application_documents` | Документы заявки и вложения (bytea) |
| `application_messages` | Переписка по заявке |
| `applications` | Заявки: статус, этап обработки, версия, исполнитель |
| `assistant_messages` | История диалога с ассистентом и доказательства ответа |
| `audit_log` | Неизменяемый журнал аудита |
| `checks` | Результаты проверок правил |
| `client_offers` | Персональные лимиты компании по продуктам |
| `companies` | Компании с финансовыми показателями и задачей на финансирование |
| `company_invitations` | Одноразовые приглашения сотрудников |
| `consents` | Согласия на обработку данных |
| `decisions` | Решения по заявке (автоматические и ручные) |
| `disbursements` | Предложение, принятие, подпись и выдача |
| `events` | Журнал событий заявки |
| `external_checks` | Смоделированные ЕГРЮЛ/ЕГРИП, ФНС и БКИ |
| `information_requests` | Запросы сведений у клиента |
| `input_snapshots` | Снимок данных заявки на момент отправки |
| `jobs` | Очередь фоновых задач |
| `mail_outbox` | Очередь писем |
| `message_reads` | Прочитанность переписки |
| `ml_assessments` | Оценки модели (вероятность одобрения) |
| `notification_settings` | Настройки уведомлений и почты |
| `notifications` | Уведомления |
| `operation_keys` | Ключи идемпотентных операций |
| `policy_versions` | Версии кредитной политики |
| `product_versions` | История изменений продуктов |
| `products` | Каталог кредитных продуктов |
| `sessions` | Сессии входа (хранится хэш токена) |
| `stage_runs` | Запуски этапов обработки |
| `users` | Пользователи: клиенты и сотрудники банка, права, версия учётных данных |

## Ключевые связи

- Компания (`companies`) объединяет пользователей (`users`), персональные лимиты (`client_offers`) и заявки (`applications`).
- Заявка хранит неизменяемые снимки данных (`input_snapshots`); проверки, оценки модели, внешние источники и запуски этапов привязаны к снимку, поэтому при повторной отправке история сохраняется.
- Решение (`decisions`) и условия выдачи (`disbursements`) относятся к одной заявке; события (`events`) и аудит (`audit_log`) только добавляются.
- Все команды клиента и сотрудника идемпотентны через `operation_keys` и защищены от гонок версией заявки (`applications.version`).
