"""`credit-ml` command line: regenerate data, report metrics, run the demo."""

import argparse
import json
import sys

from credit_ml.approval import ApprovalModel
from credit_ml.config import Settings
from credit_ml.recommender import ShowcaseRecommender
from credit_ml.schemas import (
    AssessmentRequest,
    CompanyProfile,
    FinancingNeed,
    RecommendationRequest,
)
from credit_ml.synth import write_datasets

DEMO_COMPANIES = [
    (
        "Пекарня Маяк",
        CompanyProfile(
            legal_form="ООО",
            confirmed_monthly_receipts_kopecks=300_000_000,
            monthly_operating_expenses_kopecks=200_000_000,
            known_monthly_debt_payment_kopecks=20_000_000,
        ),
        FinancingNeed(purpose="SEASONAL_PURCHASE", amount_kopecks=120_000_000, term_months=24),
    ),
    (
        "Вектор (не ведёт деятельность)",
        CompanyProfile(
            legal_form="ООО",
            business_active=False,
            confirmed_monthly_receipts_kopecks=180_000_000,
            monthly_operating_expenses_kopecks=120_000_000,
            known_monthly_debt_payment_kopecks=10_000_000,
        ),
        FinancingNeed(purpose="WORKING_CAPITAL", amount_kopecks=60_000_000, term_months=12),
    ),
    (
        "ИП Анна Смирнова (нет расходов)",
        CompanyProfile(
            legal_form="ИП",
            confirmed_monthly_receipts_kopecks=230_000_000,
            known_monthly_debt_payment_kopecks=10_000_000,
        ),
        FinancingNeed(purpose="EQUIPMENT", amount_kopecks=200_000_000, term_months=24),
    ),
    (
        "Сезон (тонкий поток)",
        CompanyProfile(
            legal_form="ООО",
            confirmed_monthly_receipts_kopecks=110_000_000,
            monthly_operating_expenses_kopecks=100_000_000,
            known_monthly_debt_payment_kopecks=0,
        ),
        FinancingNeed(purpose="CASH_GAP", amount_kopecks=300_000_000, term_months=24),
    ),
]


def cmd_data(settings: Settings) -> None:
    a, s = write_datasets(settings.data_dir, settings.random_seed)
    print(f"written {a}\nwritten {s}")


def cmd_train(settings: Settings) -> None:
    approval = ApprovalModel.from_data_dir(settings.data_dir)
    ranker = ShowcaseRecommender.from_data_dir(settings.data_dir)
    m = approval.metrics
    auc = "n/a" if m.cv_auc is None else f"{m.cv_auc:.3f}"
    print(
        f"approval model: rows={m.rows} approved_share={m.positive_share:.2f} "
        f"train_acc={m.train_accuracy:.2f} cv_auc={auc}"
    )
    print(f"showcase ranker: train_acc={ranker.train_accuracy:.2f}")


def cmd_demo(settings: Settings, as_json: bool) -> None:
    approval = ApprovalModel.from_data_dir(settings.data_dir)
    ranker = ShowcaseRecommender.from_data_dir(settings.data_dir)
    for name, company, need in DEMO_COMPANIES:
        req = RecommendationRequest(company_id=name, company=company, need=need)
        resp = ranker.build(
            req,
            approval,
            threshold=settings.approval_threshold,
            min_items=settings.showcase_min_items,
            max_items=settings.showcase_max_items,
        )
        if as_json:
            print(resp.model_dump_json(indent=2))
            continue
        print(
            f"\n=== {name} · цель {need.purpose} · {need.amount_kopecks // 100:,} ₽ "
            f"на {need.term_months} мес ===".replace(",", " ")
        )
        for it in resp.items:
            mark = "✓" if it.eligible else "·"
            amount = f"{it.suggested_amount_kopecks // 100:>12,}".replace(",", " ")
            print(
                f" {it.rank}. {mark} {it.product_id:<26} p={it.approval_probability:.2f} "
                f"rel={it.relevance:.2f}  {amount} ₽ / {it.suggested_term_months} мес"
                f"  [{it.badge}]"
            )
    print()
    sample = AssessmentRequest(
        analysis_run_id="run-1",
        application_id="app-1",
        application_version=1,
        input_snapshot_id="snap-1",
        product_id="credit_unsecured",
        features={
            "requested_amount_kopecks": 120_000_000,
            "requested_term_months": 24,
            "annual_rate": 20,
            "need_purpose": "SEASONAL_PURCHASE",
            "confirmed_monthly_receipts_kopecks": 300_000_000,
            "monthly_operating_expenses_kopecks": 200_000_000,
            "known_monthly_debt_payment_kopecks": 20_000_000,
            "business_active": True,
            "current_overdue": False,
            "legal_form": "ООО",
            "secured": False,
            "product_family": "CREDIT",
            "missing_financial_fields": [],
        },
    )
    print("=== POST /v1/assessments (пример ответа) ===")
    print(json.dumps(approval.assess(sample).model_dump(), ensure_ascii=False, indent=2))


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(prog="credit-ml")
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("data", help="regenerate synthetic CSV files")
    sub.add_parser("train", help="train both models and print metrics")
    demo = sub.add_parser("demo", help="score demo companies and print the showcase")
    demo.add_argument("--json", action="store_true")
    args = parser.parse_args(argv)
    settings = Settings()
    if args.command == "data":
        cmd_data(settings)
    elif args.command == "train":
        cmd_train(settings)
    else:
        cmd_demo(settings, args.json)


if __name__ == "__main__":
    main(sys.argv[1:])
