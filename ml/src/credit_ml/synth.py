"""Tiny synthetic datasets for the demo.

Both files are deliberately small (50 rows each) and exist only to show the
pipeline end to end. Labels follow the bank's own policy rules with noise, so
the trained models behave sensibly on the demo companies without pretending to
be a real credit model.
"""

import csv
import json
from pathlib import Path

import numpy as np

from credit_ml.features import coverage_ratio
from credit_ml.schemas import FAMILIES, PURPOSES, Candidate, Features

APPROVAL_FILE = "approval_applications.csv"
SHOWCASE_FILE = "showcase_interactions.csv"
CATALOG_FILE = "products.json"
ROWS = 50

APPROVAL_COLUMNS = [
    "requested_amount_kopecks",
    "requested_term_months",
    "annual_rate",
    "need_purpose",
    "confirmed_monthly_receipts_kopecks",
    "monthly_operating_expenses_kopecks",
    "known_monthly_debt_payment_kopecks",
    "business_active",
    "current_overdue",
    "legal_form",
    "secured",
    "product_family",
    "approved",
]

SHOWCASE_COLUMNS = [
    "purpose",
    "family",
    "secured",
    "revolving",
    "approval_probability",
    "annual_rate",
    "amount_fit",
    "chosen",
]

# How well a product family suits a financing purpose (bank's own product guidance).
AFFINITY: dict[str, dict[str, float]] = {
    "WORKING_CAPITAL": {"CREDIT": 0.9, "CREDIT_LINE": 0.8, "OVERDRAFT": 0.4, "BUSINESS_CARD": 0.3},
    "CASH_GAP": {"CREDIT": 0.3, "CREDIT_LINE": 0.5, "OVERDRAFT": 1.0, "BUSINESS_CARD": 0.6},
    "SEASONAL_PURCHASE": {
        "CREDIT": 0.9,
        "CREDIT_LINE": 0.9,
        "OVERDRAFT": 0.5,
        "BUSINESS_CARD": 0.3,
    },
    "EQUIPMENT": {"CREDIT": 1.0, "CREDIT_LINE": 0.4, "OVERDRAFT": 0.1, "BUSINESS_CARD": 0.2},
    "OTHER": {"CREDIT": 0.6, "CREDIT_LINE": 0.6, "OVERDRAFT": 0.5, "BUSINESS_CARD": 0.5},
}

_FAMILY_TERMS = {"CREDIT": [6, 12, 24, 36, 60], "CREDIT_LINE": [12, 24, 36]}
_FAMILY_RATE = {"CREDIT": 20.0, "CREDIT_LINE": 24.0, "OVERDRAFT": 24.0, "BUSINESS_CARD": 24.0}


def load_catalog(data_dir: Path) -> list[Candidate]:
    """Read the demo product catalog (a mirror of the Go seed) as recommender candidates."""
    raw = json.loads((data_dir / CATALOG_FILE).read_text(encoding="utf-8"))
    return [Candidate.model_validate(item) for item in raw]


def generate_approval_rows(seed: int, rows: int = ROWS) -> list[dict[str, object]]:
    """Synthesise applications labelled by the bank's policy with noise."""
    rng = np.random.default_rng(seed)
    out: list[dict[str, object]] = []
    for _ in range(rows):
        family = str(rng.choice(FAMILIES, p=[0.55, 0.2, 0.15, 0.1]))
        secured = bool(rng.random() < 0.3) if family in ("CREDIT", "CREDIT_LINE") else False
        purpose = str(rng.choice(PURPOSES))
        receipts = int(rng.lognormal(mean=14.6, sigma=0.6))  # ~ 2.2 млн ₽ в копейках
        expenses = int(receipts * rng.uniform(0.45, 0.95))
        debt = int(rng.choice([0, 0, receipts * rng.uniform(0.02, 0.2)]))
        amount = int(receipts * rng.uniform(0.5, 6.0))
        term = int(rng.choice(_FAMILY_TERMS.get(family, [12])))
        rate = _FAMILY_RATE[family] - (2.0 if secured else 0.0)
        active = bool(rng.random() < 0.84)
        overdue = bool(rng.random() < 0.16)
        legal_form = str(rng.choice(["ООО", "ИП"], p=[0.65, 0.35]))
        hide = rng.random() < 0.15  # some applications come without full financials

        f = Features(
            requested_amount_kopecks=amount,
            requested_term_months=term,
            annual_rate=rate,
            need_purpose=purpose,
            confirmed_monthly_receipts_kopecks=receipts,
            monthly_operating_expenses_kopecks=None if hide else expenses,
            known_monthly_debt_payment_kopecks=debt,
            business_active=active,
            current_overdue=overdue,
            legal_form=legal_form,
            secured=secured,
            product_family=family,
        )
        cov = coverage_ratio(f)
        if overdue or not active:
            # Policy stop-factors: the bank declines regardless of cash flow.
            logit = -3.5
        else:
            effective = min(cov if cov is not None else 1.1, 3.0)
            logit = 3.0 * (effective - 1.2)
            logit += -0.6 if hide else 0.0
            logit += 0.5 if secured else 0.0
        logit += rng.normal(0, 0.7)
        approved = int(rng.random() < 1 / (1 + np.exp(-logit)))
        out.append(
            {
                **f.model_dump(exclude={"missing_financial_fields"}),
                "approved": approved,
            }
        )
    return out


def generate_showcase_rows(seed: int, rows: int = ROWS) -> list[dict[str, object]]:
    """Synthesise 'which card the client opened' interactions for the ranker."""
    rng = np.random.default_rng(seed + 1)
    out: list[dict[str, object]] = []
    for _ in range(rows):
        purpose = str(rng.choice(PURPOSES))
        family = str(rng.choice(FAMILIES))
        secured = bool(rng.random() < 0.3) if family in ("CREDIT", "CREDIT_LINE") else False
        revolving = bool(rng.random() < 0.6) if family == "CREDIT_LINE" else False
        prob = float(np.round(rng.beta(2, 2), 3))
        rate = _FAMILY_RATE[family] - (2.0 if secured else 0.0)
        amount_fit = float(np.round(rng.uniform(0.2, 1.0), 3))
        utility = (
            2.0 * AFFINITY[purpose][family]
            + 2.5 * prob
            + 1.0 * amount_fit
            - 0.08 * rate
            - 0.4 * secured
            + rng.normal(0, 0.5)
        )
        out.append(
            {
                "purpose": purpose,
                "family": family,
                "secured": secured,
                "revolving": revolving,
                "approval_probability": prob,
                "annual_rate": rate,
                "amount_fit": amount_fit,
                "chosen": int(utility > 2.4),
            }
        )
    return out


def _write(path: Path, columns: list[str], rows: list[dict[str, object]]) -> None:
    with path.open("w", encoding="utf-8", newline="") as fh:
        writer = csv.DictWriter(fh, fieldnames=columns, lineterminator="\n")
        writer.writeheader()
        for row in rows:
            writer.writerow({k: "" if row[k] is None else row[k] for k in columns})


def write_datasets(data_dir: Path, seed: int) -> tuple[Path, Path]:
    """Regenerate both CSV files deterministically."""
    data_dir.mkdir(parents=True, exist_ok=True)
    approval = data_dir / APPROVAL_FILE
    showcase = data_dir / SHOWCASE_FILE
    _write(approval, APPROVAL_COLUMNS, generate_approval_rows(seed))
    _write(showcase, SHOWCASE_COLUMNS, generate_showcase_rows(seed))
    return approval, showcase


def _parse(value: str) -> object:
    if value == "":
        return None
    if value in ("True", "False"):
        return value == "True"
    try:
        return int(value)
    except ValueError:
        pass
    try:
        return float(value)
    except ValueError:
        return value


def read_rows(path: Path) -> list[dict[str, object]]:
    """Read a CSV written by `write_datasets`, restoring numbers, booleans and None."""
    with path.open(encoding="utf-8", newline="") as fh:
        return [{k: _parse(v) for k, v in row.items()} for row in csv.DictReader(fh)]
