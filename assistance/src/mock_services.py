"""Read-only bank and ML fixtures adapted from release e2004e7.

The mock checks catalog compatibility and fixed demo data only. It neither
implements underwriting nor creates credit applications or approval scores.
All monetary values are ruble strings with two decimal places.
"""

import json
from datetime import date, timedelta
from decimal import Decimal
from pathlib import Path

from assistance.config import business_today
from assistance.schemas import CreditRequest

DATA_DIRECTORY = Path(__file__).with_name("data")
FINANCIAL_FIELDS = (
    "confirmed_monthly_receipts",
    "monthly_operating_expenses",
    "known_monthly_debt_payment",
)
MAX_TRANCHE_MONTHS = 6
MAX_RECEIPT_DAYS = 30
LIMIT_NOTE = "Предварительный лимит по данным банка (демо)"
LIMITATIONS = [
    "Банковские данные и результат подбора смоделированы.",
    "Подбор не создает кредитную заявку и не означает одобрение банка.",
]
FIELD_QUESTIONS = {
    "need_purpose": "На какую цель нужно финансирование?",
    "requested_amount": "Какая сумма нужна в рублях?",
    "requested_term_months": "На какой срок в месяцах нужно финансирование?",
    "funds_needed_by": "Когда нужны деньги? Можно ответить «не срочно».",
    "need_text": "Кратко опишите цель финансирования.",
    "confirmed_monthly_receipts": "Укажите средние месячные поступления всего бизнеса.",
    "monthly_operating_expenses": "Укажите средние месячные операционные расходы бизнеса.",
    "known_monthly_debt_payment": "Сколько бизнес платит по долгам в месяц?",
    "collateral_available": "Готовы ли вы предоставить залог?",
    "collateral_type": "Какой залог вы можете предоставить?",
    "estimated_collateral_value": "Какова ориентировочная стоимость залога?",
    "tranche_term_months": "Укажите срок одного транша от 1 до 6 месяцев.",
    "expected_receipt_amount": "Какая сумма поступления ожидается для погашения овердрафта?",
    "expected_receipt_date": "Укажите дату поступления: после сегодня и в пределах 30 дней.",
}


def _load_records(filename: str) -> list[dict[str, object]]:
    """
    Read packaged JSON fixtures as a new list on every call.

    Callers can edit the result. The file on disk stays unchanged.

    Returns:
        `list[dict[str, object]]`: Records from `filename`

    Raises:
        ValueError: If the file is not a JSON array of objects
    """
    records = json.loads((DATA_DIRECTORY / filename).read_text(encoding="utf-8"))
    if not isinstance(records, list) or any(not isinstance(row, dict) for row in records):
        raise ValueError(f"Expected a JSON array of records in {filename}")
    return records


def load_products() -> list[dict[str, object]]:
    """
    Read the seven demo products adapted from the release catalog.

    Each call returns independent records. Amounts are rubles, annual rates are
    percentages, and allowed terms are months.

    Returns:
        `list[dict[str, object]]`: Demo product catalog
    """
    return _load_records("products.json")


def list_clients() -> list[dict[str, str]]:
    """
    List the synthetic identities available to the CLI and the demo HTTP service.

    Bank financials are omitted. The list is only a way to choose a demo user.

    Returns:
        `list[dict[str, str]]`: Alias, user id, company id, and display name
    """
    return [
        {key: client[key] for key in ("alias", "user_id", "company_id", "name")}
        for client in _load_records("clients.json")
    ]


def get_client(user_id: str) -> dict[str, object]:
    """
    Read an independent bank fixture for one known synthetic user.

    The returned dict is a new object. Later edits do not change the fixture file.

    Returns:
        `dict[str, object]`: Demo client, including financials and personal limits

    Raises:
        ValueError: If the trusted demo context contains an unknown user id
    """
    for client in _load_records("clients.json"):
        if client["user_id"] == user_id:
            return client
    raise ValueError(f"Unknown demo user_id: {user_id}")


def _common_result(
    client: dict[str, object], request: CreditRequest, missing_fields: list[str]
) -> dict[str, object]:
    """
    Build the fields shared by a data check and an offer response.

    Known bank financials keep the synthetic-account source. A figure the bank
    does not have is marked as declared by the client when the request contains it.

    Returns:
        `dict[str, object]`: Mock envelope without the final status or offers
    """
    declared = {
        field: getattr(request, field)
        for field in FINANCIAL_FIELDS
        if getattr(request, field) is not None
    }
    return {
        "source": "mock",
        "current_request": request.model_dump(mode="json", exclude_none=True),
        "missing_fields": missing_fields,
        "questions": [FIELD_QUESTIONS[field] for field in missing_fields],
        "reason_codes": ["MISSING_DATA"] if missing_fields else [],
        "known_data": {
            "company_name": client["name"],
            "financials": client["financials"],
        },
        "client_declared_financials": declared,
        # A known bank figure stays a bank source even when the client also declares one.
        "financial_sources": {
            field: (
                "BANK_ACCOUNTS_SYNTHETIC"
                if client["financials"][field] is not None
                else "CLIENT_DECLARED"
            )
            for field in FINANCIAL_FIELDS
            if client["financials"][field] is not None or field in declared
        },
        "limitations": LIMITATIONS.copy(),
    }


def _base_missing(client: dict[str, object], request: CreditRequest) -> list[str]:
    """
    List the need and finance fields that are still empty.

    Purpose, amount, term, and urgency are always required. An "other" purpose
    also needs a short description. A bank figure that is already known is not
    requested again.

    Returns:
        `list[str]`: Field names the client still has to supply
    """
    missing = [
        field
        for field in ("need_purpose", "requested_amount", "requested_term_months")
        if getattr(request, field) is None
    ]
    if request.funds_needed_by is None and request.not_urgent is not True:
        missing.append("funds_needed_by")
    if request.need_purpose == "OTHER" and not (request.need_text or "").strip():
        missing.append("need_text")
    missing.extend(
        field
        for field in FINANCIAL_FIELDS
        if client["financials"][field] is None and getattr(request, field) is None
    )
    return missing


def _candidate_products(
    client: dict[str, object], request: CreditRequest
) -> tuple[list[dict[str, object]], list[str]]:
    """
    Keep demo products that fit the amount, term, and collateral answer.

    A selected product id drops every other product. A personal limit lowers the
    catalog maximum. It does not raise it. Reasons keep their first occurrence.

    Returns:
        `tuple[list[dict[str, object]], list[str]]`: Compatible products and reason codes
    """
    candidates = []
    reasons = []
    for product in load_products():
        product_id = product["product_id"]
        if request.product_id is not None and product_id != request.product_id:
            continue
        maximum = Decimal(product["max_amount"])
        personal_limit = client["personal_limits"].get(product_id)
        if personal_limit is not None:
            maximum = min(maximum, Decimal(personal_limit))
        if request.requested_amount is not None:
            amount = Decimal(request.requested_amount)
            if amount < Decimal(product["min_amount"]) or amount > maximum:
                reasons.append("AMOUNT_OUTSIDE_DEMO_LIMIT")
                continue
        if (
            request.requested_term_months is not None
            and request.requested_term_months not in product["allowed_terms_months"]
        ):
            reasons.append("TERM_NOT_AVAILABLE")
            continue
        if product["secured"] and request.collateral_available is False:
            reasons.append("COLLATERAL_UNAVAILABLE")
            continue
        candidates.append(product)
    # First occurrence wins. Later duplicates of the same reason are dropped.
    return candidates, list(dict.fromkeys(reasons))


def _product_missing(product: dict[str, object], request: CreditRequest, today: date) -> list[str]:
    """
    Return the product fields that still need an answer.

    Collateral type and value are asked only after the client agrees to pledge.
    A tranche longer than the request, and a receipt date outside the next 30
    days, count as still missing.

    Returns:
        `list[str]`: Extra field names this product still requires
    """
    missing = []
    for field in product["extra_fields"]:
        if field in ("collateral_type", "estimated_collateral_value"):
            if request.collateral_available is not True:
                continue
        value = getattr(request, field)
        if value is None or (isinstance(value, str) and not value.strip()):
            missing.append(field)
    if "tranche_term_months" in product["extra_fields"]:
        if request.tranche_term_months is not None:
            maximum = min(MAX_TRANCHE_MONTHS, request.requested_term_months or 6)
            if request.tranche_term_months > maximum:
                missing.append("tranche_term_months")
    if "expected_receipt_date" in product["extra_fields"]:
        receipt_date = request.expected_receipt_date
        if receipt_date is not None and not today < receipt_date <= today + timedelta(
            days=MAX_RECEIPT_DAYS
        ):
            missing.append("expected_receipt_date")
    return missing


def check_data(
    user_id: str, request: CreditRequest, *, today: date | None = None
) -> dict[str, object]:
    """
    Check known bank data and ask only for missing fields that can change the result.

    A selected product uses its own conditional fields. Without a selection, one
    complete compatible product is enough. Otherwise only the first candidate's
    missing fields are requested. A bank value keeps its source when the client
    also declares a different figure.

    Returns:
        `dict[str, object]`: `NEEDS_INFO` or `READY`, with questions and known data

    Raises:
        ValueError: If `user_id` is not a known demo client
    """
    client = get_client(user_id)
    current_date = today or business_today()
    missing = _base_missing(client, request)
    candidates, reasons = _candidate_products(client, request)
    if candidates:
        missing_by_product = [
            _product_missing(product, request, current_date) for product in candidates
        ]
        if all(missing_by_product):
            # Every compatible product still needs detail, so ask only about the first one.
            missing.extend(missing_by_product[0])
    missing = list(dict.fromkeys(missing))
    result = _common_result(client, request, missing)
    result["status"] = "NEEDS_INFO" if missing else "READY"
    if not candidates:
        result["reason_codes"].extend(reasons)
    return result


def get_offers(
    user_id: str, request: CreditRequest, *, today: date | None = None
) -> dict[str, object]:
    """
    Return fixed demo offers after the completeness and catalog checks.

    Inactive-business `NO_MATCH` is the Vektor fixture, not a model prediction.
    No cash-flow ratio, approval probability, or credit decision is computed.
    A product without a personal limit keeps the catalog maximum.

    Returns:
        `dict[str, object]`: `NEEDS_INFO`, `OFFERS_FOUND`, or `NO_MATCH`

    Raises:
        ValueError: If `user_id` is not a known demo client
    """
    result = check_data(user_id, request, today=today)
    result["offers"] = []
    if result["status"] == "NEEDS_INFO":
        return result

    client = get_client(user_id)
    if not client["business_active"]:
        result.update(
            status="NO_MATCH",
            reason_codes=["DEMO_SCENARIO_NO_MATCH"],
            explanation="В этом демонстрационном сценарии предложения отсутствуют.",
        )
        return result

    candidates, reasons = _candidate_products(client, request)
    for product in candidates:
        if _product_missing(product, request, today or business_today()):
            continue
        offer = {
            **product,
            "requested_amount": request.requested_amount,
            "requested_term_months": request.requested_term_months,
        }
        personal_limit = client["personal_limits"].get(product["product_id"])
        if personal_limit is not None:
            offer["personal_limit"] = format(
                min(Decimal(personal_limit), Decimal(product["max_amount"])), ".2f"
            )
            offer["limit_note"] = LIMIT_NOTE
        result["offers"].append(offer)

    if result["offers"]:
        result.update(
            status="OFFERS_FOUND",
            reason_codes=["DEMO_OFFERS_FOUND"],
            explanation="Найдены предварительные предложения по демонстрационным данным.",
        )
    else:
        result.update(
            status="NO_MATCH",
            reason_codes=reasons or ["NO_COMPATIBLE_DEMO_PRODUCT"],
            explanation="По текущим сумме, сроку и уточнениям предложения не найдены.",
        )
    return result
