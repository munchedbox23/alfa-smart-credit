"""Feature engineering shared by training, inference and the recommender."""

import math

from credit_ml.schemas import FAMILIES, PURPOSES, Features

# Policy threshold used when coverage cannot be computed; the model learns the
# penalty for missing data from `coverage_known` and `missing_count` instead.
NEUTRAL_COVERAGE = 1.2

FEATURE_NAMES = [
    "log_amount",
    "term_months",
    "annual_rate",
    "coverage_ratio",
    "coverage_known",
    "loan_to_receipts",
    "missing_count",
    "business_active",
    "current_overdue",
    "hard_stop",
    "secured",
    "legal_form_ip",
    *[f"purpose_{p}" for p in PURPOSES],
    *[f"family_{f}" for f in FAMILIES],
]

FEATURE_LABELS = {
    "log_amount": "сумма заявки",
    "term_months": "срок",
    "annual_rate": "ставка",
    "coverage_ratio": "покрытие платежа денежным потоком",
    "coverage_known": "полнота финансовых сведений",
    "missing_count": "недостающие финансовые поля",
    "business_active": "действующий бизнес",
    "current_overdue": "текущая просрочка",
    "hard_stop": "стоп-фактор банка",
    "secured": "наличие обеспечения",
    "legal_form_ip": "форма ИП",
}


def monthly_payment(amount: float, term_months: int, annual_rate: float, family: str) -> float:
    """
    Estimate the monthly payment for a product.

    Classic credits use the annuity formula; lines, overdrafts and cards are
    approximated by interest on the full limit, which is what the bank
    conservatively assumes before any tranche is drawn.
    """
    if amount <= 0 or term_months <= 0:
        return 0.0
    monthly_rate = annual_rate / 100 / 12
    if family != "CREDIT":
        return amount * monthly_rate
    if monthly_rate == 0:
        return amount / term_months
    factor = (1 + monthly_rate) ** term_months
    return amount * monthly_rate * factor / (factor - 1)


def coverage_ratio(f: Features) -> float | None:
    """Net monthly cash flow divided by total debt service, or None when data is missing."""
    receipts, expenses, debt = (
        f.confirmed_monthly_receipts_kopecks,
        f.monthly_operating_expenses_kopecks,
        f.known_monthly_debt_payment_kopecks,
    )
    if receipts is None or expenses is None or debt is None:
        return None
    payment = monthly_payment(
        f.requested_amount_kopecks, f.requested_term_months, f.annual_rate, f.product_family
    )
    denominator = debt + payment
    if denominator <= 0:
        return None
    return (receipts - expenses) / denominator


def feature_vector(f: Features) -> list[float]:
    """Turn a contract `Features` object into the numeric row the models consume."""
    cov = coverage_ratio(f)
    receipts = f.confirmed_monthly_receipts_kopecks
    if receipts:
        loan_to_receipts = min(f.requested_amount_kopecks / receipts, 50.0)
    else:
        loan_to_receipts = 50.0
    missing = len(f.missing_financial_fields)
    if missing == 0:
        missing = sum(
            v is None
            for v in (
                f.confirmed_monthly_receipts_kopecks,
                f.monthly_operating_expenses_kopecks,
                f.known_monthly_debt_payment_kopecks,
            )
        )
    row = [
        math.log10(max(f.requested_amount_kopecks, 1)),
        float(f.requested_term_months),
        float(f.annual_rate),
        min(max(cov, -1.0), 5.0) if cov is not None else NEUTRAL_COVERAGE,
        1.0 if cov is not None else 0.0,
        loan_to_receipts,
        float(missing),
        1.0 if f.business_active else 0.0,
        1.0 if f.current_overdue else 0.0,
        1.0 if (f.current_overdue or not f.business_active) else 0.0,
        1.0 if f.secured else 0.0,
        1.0 if f.legal_form.strip().upper() == "ИП" else 0.0,
        *[1.0 if f.need_purpose == p else 0.0 for p in PURPOSES],
        *[1.0 if f.product_family == fam else 0.0 for fam in FAMILIES],
    ]
    assert len(row) == len(FEATURE_NAMES)
    return row
