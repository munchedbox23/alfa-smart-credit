"""Evidence for one assistant reply, built only from tool results.

The language model writes the wording. Every figure that the client can check
comes from here: bank data, values the client typed, and the rules of the mock
bank service. The model cannot add, edit or relabel an item.
"""

from decimal import Decimal, InvalidOperation

CATALOG_VERSION = "demo-catalog-2026-10"
RULES_VERSION = "mock-rules-1"

BANK_DATA = "bank_data"
CLIENT_INPUT = "client_input"
BANK_RULES = "bank_rules"

FINANCIAL_LABELS = {
    "confirmed_monthly_receipts": "Подтверждённые поступления за месяц",
    "monthly_operating_expenses": "Операционные расходы за месяц",
    "known_monthly_debt_payment": "Платежи по кредитам за месяц",
}
PURPOSE_LABELS = {
    "WORKING_CAPITAL": "Оборотный капитал",
    "CASH_GAP": "Кассовый разрыв",
    "SEASONAL_PURCHASE": "Сезонная закупка",
    "EQUIPMENT": "Оборудование",
    "OTHER": "Другое",
}
REASON_LABELS = {
    "DEMO_OFFERS_FOUND": "Найдены предварительные предложения",
    "DEMO_SCENARIO_NO_MATCH": "В демонстрационном сценарии предложений нет",
    "NO_COMPATIBLE_DEMO_PRODUCT": "Нет подходящего продукта для этих условий",
    "MISSING_DATA": "Не хватает сведений",
}
MAX_ACTIONS = 3
BANK_SOURCE = "BANK_ACCOUNTS_SYNTHETIC"


def rubles(value: object) -> str:
    """Format a ruble string such as ``3000000.00`` as ``3 000 000 ₽``."""
    try:
        number = Decimal(str(value))
    except InvalidOperation:
        return str(value)
    whole = f"{number:,.0f}".replace(",", " ")
    return f"{whole} ₽"


class Evidence:
    """Collect facts, reason codes and safe actions over the tool calls of one reply."""

    def __init__(self, model: str) -> None:
        self.model = model
        self.facts: dict[str, dict[str, str]] = {}
        self.reasons: list[str] = []
        self.actions: list[dict[str, object]] = []

    def _fact(self, key: str, label: str, value: str, provenance: str, source: str = "") -> None:
        self.facts[key] = {
            "id": key,
            "label": label,
            "value": value,
            "provenance": provenance,
            "source": source,
        }

    def add(self, payload: dict) -> None:
        """Add the facts of one successful tool result. Later results replace earlier ones."""
        known = payload.get("known_data", {}).get("financials", {})
        sources = payload.get("financial_sources", {})
        declared = payload.get("client_declared_financials", {})
        for field, label in FINANCIAL_LABELS.items():
            if sources.get(field) == BANK_SOURCE and known.get(field) is not None:
                self._fact(f"fin.{field}", label, rubles(known[field]), BANK_DATA, BANK_SOURCE)
            if field in declared:
                self._fact(f"declared.{field}", label, rubles(declared[field]), CLIENT_INPUT)

        request = payload.get("current_request", {})
        if request.get("need_purpose"):
            purpose = PURPOSE_LABELS.get(request["need_purpose"], request["need_purpose"])
            self._fact("request.purpose", "Цель финансирования", purpose, CLIENT_INPUT)
        if request.get("requested_amount"):
            amount = rubles(request["requested_amount"])
            self._fact("request.amount", "Запрошенная сумма", amount, CLIENT_INPUT)
        if request.get("requested_term_months"):
            self._fact(
                "request.term",
                "Запрошенный срок",
                f"{request['requested_term_months']} мес.",
                CLIENT_INPUT,
            )

        self.reasons = [code for code in payload.get("reason_codes", []) if code in REASON_LABELS]
        self.actions = []
        for offer in payload.get("offers", []):
            parts = [f"ставка {offer['annual_rate']}%"]
            if offer.get("personal_limit"):
                parts.append(f"личный лимит {rubles(offer['personal_limit'])}")
            self._fact(f"offer.{offer['product_id']}", offer["name"], " · ".join(parts), BANK_RULES)
            if (
                len(self.actions) < MAX_ACTIONS
                and offer.get("requested_amount")
                and offer.get("requested_term_months")
            ):
                self.actions.append(
                    {
                        "code": "prepare_application",
                        "label": f"Подготовить заявку: {offer['name']}",
                        "product_id": offer["product_id"],
                        "amount": offer["requested_amount"],
                        "term_months": offer["requested_term_months"],
                    }
                )

    def build(self) -> dict[str, object]:
        """Return the public evidence object of the reply."""
        reasons = [
            {"code": code, "label": REASON_LABELS[code], "provenance": BANK_RULES}
            for code in self.reasons
        ]
        return {
            "versions": {
                "assistant_model": self.model,
                "catalog": CATALOG_VERSION,
                "rules": RULES_VERSION,
            },
            "facts": list(self.facts.values()),
            "reasons": reasons,
            "actions": self.actions,
        }
