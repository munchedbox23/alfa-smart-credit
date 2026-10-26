# ML

Демонстрационный ML-сервис для Alfa Smart Credit: две модели и HTTP API для Go-бэкенда.

| Модель | Что делает | Эндпоинт |
|---|---|---|
| `approval-logreg-demo` | Вероятность одобрения банком заявки этому клиенту на этих условиях | `POST /v1/assessments` |
| `showcase-ranker-demo` | Витрина из 4–6 предложений: сначала продукты с вероятностью ≥ порога, добор до минимума | `POST /v1/recommendations` |

Обе модели — логистические регрессии scikit-learn, обучаются при старте сервиса на 50 синтетических строках из `data/`.
Точность не цель: датасеты нужны, чтобы показать пайплайн целиком. Все деньги в копейках, как в Go.

## Запуск

```bash
cd ml
uv sync
uv run credit-ml train      # метрики обеих моделей
uv run credit-ml demo       # витрина для четырёх демокомпаний и пример ответа скоринга
uv run credit-ml-api        # http://127.0.0.1:8000, документация на /docs
```

Проверки те же, что в CI: `make ml-check` из корня (Ruff, форматирование, pytest).

Docker: `docker build -t alfa-ml ml/` собирает образ, тесты выполняются на этапе сборки. Порт 8000.

Переменные окружения с префиксом `ML_`: `ML_HOST`, `ML_PORT`, `ML_DATA_DIR`, `ML_APPROVAL_THRESHOLD` (0.5),
`ML_SHOWCASE_MIN_ITEMS` (4), `ML_SHOWCASE_MAX_ITEMS` (6), `ML_RANDOM_SEED` (42).

Подключение к Go: `ASSESSMENT_MODE=MODEL` и `ML_BASE_URL=http://<host>:8000`. Контракт `/v1/assessments`
совпадает с `backend/internal/adapter/outbound/mlclient`.

## Данные

| Файл | Строк | Что внутри |
|---|---|---|
| `data/approval_applications.csv` | 50 | Заявки с признаками контракта Go и меткой `approved` |
| `data/showcase_interactions.csv` | 50 | Пары «цель клиента — продукт» с меткой `chosen` |
| `data/products.json` | 7 | Каталог, зеркало Go-сида; используется, если Go не передал кандидатов |

Метки синтетические и построены по той же формуле покрытия, что и правила Go, поэтому метрики (cv AUC около 0.89) показывают лишь, что модель воспроизводит правило банка, а не качество оценки риска.

Метки синтетические: стоп-факторы банка (просрочка, бизнес не ведёт деятельность) почти всегда дают отказ,
дальше решает покрытие платежа денежным потоком с шумом. Файлы воспроизводятся командой `uv run credit-ml data`;
тест проверяет, что закоммиченные CSV совпадают с генератором.

## Модель 1: вероятность одобрения

Признаки собираются из того, что присылает Go: сумма, срок, ставка, цель, семейство продукта, обеспечение,
форма, флаги активности и просрочки, три финансовых поля. Поверх них считаются покрытие платежа
(чистый поток / (долг + платёж)), отношение суммы к поступлениям, число недостающих полей и общий стоп-фактор.

Ответ полностью повторяет структуру, которую ждёт Go:

```json
{
  "analysis_run_id": "…", "application_id": "…", "application_version": 1, "input_snapshot_id": "…",
  "model_id": "approval-logreg-demo", "model_version": "2026.10.26",
  "assessment_type": "APPROVAL_PROBABILITY",
  "score": 0.98,
  "score_meaning": "Вероятность одобрения банком заявки на запрошенных условиях, от 0 до 1",
  "findings": ["Покрытие платежа свободным денежным потоком: 3.83", "…"],
  "missing_fields": [],
  "recommendation": "LIKELY_APPROVE",
  "limitations": ["Демонстрационная модель: …"]
}
```

`recommendation`: `LIKELY_APPROVE` при score ≥ 0.7, `MANUAL_REVIEW` при 0.5–0.7, иначе `LIKELY_DECLINE`.

Два правила поверх модели:

- **Стоп-факторы.** При текущей просрочке или неактивном бизнесе банк отказывает независимо от потока, поэтому вероятность ограничена сверху 0.05 (`STOP_FACTOR_CAP`), а в `findings` первой строкой идёт пояснение.
- **Нет данных.** Если покрытие платежа посчитать нельзя (нет поступлений, расходов или платежей по кредитам), ответ приходит с `"score": null` и `"recommendation": "NEEDS_DATA"`, а в `missing_fields` перечислено, чего не хватает. Число без данных выглядело бы точнее, чем есть. Витрина при этом по-прежнему получает числовую вероятность.

Ставка не входит в признаки напрямую: в синтетических данных она определяется семейством продукта, и модель читала бы в ней ложную закономерность. Ставка влияет на оценку только через платёж, из которого считается покрытие.
Кредитное решение по-прежнему принимает Go decision engine; оценка только сохраняется и показывается.

## Модель 2: витрина предложений

`POST /v1/recommendations` принимает профиль компании, задачу и список кандидатов с личными лимитами.
Если `candidates` не передан, берётся каталог из `data/products.json`.

```json
{
  "company_id": "…",
  "company": {"legal_form": "ООО", "business_active": true, "current_overdue": false,
              "confirmed_monthly_receipts_kopecks": 300000000,
              "monthly_operating_expenses_kopecks": 200000000,
              "known_monthly_debt_payment_kopecks": 20000000},
  "need": {"purpose": "SEASONAL_PURCHASE", "amount_kopecks": 120000000, "term_months": 24},
  "candidates": [{"product_id": "credit_unsecured", "family": "CREDIT", "secured": false,
                  "min_amount_kopecks": 10000000, "max_amount_kopecks": 3000000000,
                  "personal_limit_kopecks": 500000000, "allowed_terms_months": [6, 12, 24, 36, 60],
                  "annual_rate": 20}],
  "min_items": 4, "max_items": 6, "approval_threshold": 0.5
}
```

Для каждого кандидата сервис подбирает сумму (желаемая, обрезанная по лимитам продукта и личному лимиту)
и ближайший разрешённый срок, прогоняет модель 1 и получает вероятность одобрения. Ранжировщик учитывает
соответствие семейства продукта цели, вероятность, ставку, обеспечение и то, насколько сумма совпала с желаемой.

Отбор: продукты с вероятностью ≥ порога сортируются по релевантности и берутся до `max_items`.
Если их меньше `min_items`, витрина добирается лучшими из оставшихся с бейджем «Потребует проверки менеджером».

```json
{
  "company_id": "…", "model_id": "showcase-ranker-demo", "model_version": "2026.10.26",
  "approval_model_id": "approval-logreg-demo", "approval_model_version": "2026.10.26",
  "approval_threshold": 0.5,
  "items": [{"product_id": "credit_unsecured", "rank": 1, "approval_probability": 0.98, "eligible": true,
             "relevance": 0.82, "badge": "Под задачу", "hint": "Для закупки перед сезоном",
             "reason": "Вероятность одобрения 98%. Продукт хорошо подходит под цель.",
             "suggested_amount_kopecks": 120000000, "suggested_term_months": 24}],
  "limitations": ["…"]
}
```

Поля `badge`, `hint`, `reason`, `suggested_amount_kopecks`, `suggested_term_months` соответствуют
`recommendations` в ответе Go `GET /offers`, так что бэкенд может подменить захардкоженный подбор этим ответом.

## Структура

```text
src/credit_ml/
  schemas.py      контракты pydantic
  features.py     признаки, аннуитет, покрытие
  synth.py        генератор датасетов и каталог
  approval.py     модель 1
  recommender.py  модель 2 и сборка витрины
  api.py          FastAPI
  cli.py          credit-ml data | train | demo
tests/            pytest, включая проверку контракта через TestClient
```
