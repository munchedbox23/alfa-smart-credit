"""Model 2: rank approved products into a small showcase (4–6 cards)."""

from dataclasses import dataclass
from pathlib import Path

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline, make_pipeline
from sklearn.preprocessing import StandardScaler

from credit_ml.approval import MODEL_ID as APPROVAL_MODEL_ID
from credit_ml.approval import MODEL_VERSION as APPROVAL_MODEL_VERSION
from credit_ml.approval import ApprovalModel
from credit_ml.schemas import (
    Candidate,
    Features,
    RecommendationRequest,
    RecommendationResponse,
    ShowcaseItem,
)
from credit_ml.synth import AFFINITY, SHOWCASE_FILE, load_catalog, read_rows

MODEL_ID = "showcase-ranker-demo"
MODEL_VERSION = "2026.10.26"
LIMITATIONS = [
    "Демонстрационный ранжировщик: логистическая регрессия на 50 синтетических взаимодействиях",
    "Витрина не является предложением банка; условия подтверждаются после рассмотрения заявки",
]
RANKER_FEATURES = [
    "affinity",
    "approval_probability",
    "annual_rate",
    "secured",
    "revolving",
    "amount_fit",
]

PURPOSE_HINT = {
    "WORKING_CAPITAL": "Для пополнения оборотных средств",
    "CASH_GAP": "Если расходы раньше поступлений",
    "SEASONAL_PURCHASE": "Для закупки перед сезоном",
    "EQUIPMENT": "Для покупки оборудования",
    "OTHER": "Под вашу задачу",
}
FAMILY_HINT = {
    "CREDIT": "Вся сумма сразу, фиксированный платёж",
    "CREDIT_LINE": "Лимит выбирается частями по мере надобности",
    "OVERDRAFT": "Закрывает кассовый разрыв на расчётном счёте",
    "BUSINESS_CARD": "Лимит на повседневные расходы",
}


@dataclass(frozen=True)
class Scored:
    candidate: Candidate
    amount: int
    term: int
    probability: float
    relevance: float
    affinity: float


def _ranker_row(
    affinity: float, prob: float, rate: float, secured: bool, revolving: bool, fit: float
) -> list[float]:
    return [affinity, prob, rate, float(secured), float(revolving), fit]


class ShowcaseRecommender:
    def __init__(self, pipeline: Pipeline, catalog: list[Candidate], train_accuracy: float) -> None:
        self.pipeline = pipeline
        self.catalog = catalog
        self.train_accuracy = train_accuracy

    @classmethod
    def train(
        cls, rows: list[dict[str, object]], catalog: list[Candidate]
    ) -> "ShowcaseRecommender":
        x = np.array(
            [
                _ranker_row(
                    AFFINITY[str(r["purpose"])][str(r["family"])],
                    float(r["approval_probability"]),  # type: ignore[arg-type]
                    float(r["annual_rate"]),  # type: ignore[arg-type]
                    bool(r["secured"]),
                    bool(r["revolving"]),
                    float(r["amount_fit"]),  # type: ignore[arg-type]
                )
                for r in rows
            ]
        )
        y = np.array([int(r["chosen"]) for r in rows])  # type: ignore[call-overload]
        pipeline = make_pipeline(StandardScaler(), LogisticRegression(C=1.0, max_iter=2000))
        pipeline.fit(x, y)
        return cls(pipeline, catalog, float((pipeline.predict(x) == y).mean()))

    @classmethod
    def from_data_dir(cls, data_dir: Path) -> "ShowcaseRecommender":
        return cls.train(read_rows(data_dir / SHOWCASE_FILE), load_catalog(data_dir))

    @staticmethod
    def pick_terms(c: Candidate, req: RecommendationRequest) -> tuple[int, int]:
        """Choose a representative amount and term for scoring this product."""
        ceiling = c.max_amount_kopecks
        if c.personal_limit_kopecks is not None:
            ceiling = min(ceiling, c.personal_limit_kopecks)
        wanted = req.need.amount_kopecks
        if wanted is None:
            receipts = req.company.confirmed_monthly_receipts_kopecks or 0
            wanted = int(receipts * 0.6) if receipts else c.min_amount_kopecks
        amount = int(min(max(wanted, c.min_amount_kopecks), max(ceiling, c.min_amount_kopecks)))
        terms = sorted(c.allowed_terms_months)
        if req.need.term_months is None:
            term = terms[len(terms) // 2]
        else:
            term = min(terms, key=lambda t: (abs(t - req.need.term_months), t))  # type: ignore[operator]
        return amount, term

    def score(self, c: Candidate, req: RecommendationRequest, approval: ApprovalModel) -> Scored:
        amount, term = self.pick_terms(c, req)
        f = Features(
            requested_amount_kopecks=amount,
            requested_term_months=term,
            annual_rate=c.annual_rate,
            need_purpose=req.need.purpose,
            confirmed_monthly_receipts_kopecks=req.company.confirmed_monthly_receipts_kopecks,
            monthly_operating_expenses_kopecks=req.company.monthly_operating_expenses_kopecks,
            known_monthly_debt_payment_kopecks=req.company.known_monthly_debt_payment_kopecks,
            business_active=req.company.business_active,
            current_overdue=req.company.current_overdue,
            legal_form=req.company.legal_form,
            secured=c.secured,
            product_family=c.family,
        )
        prob = approval.predict_proba(f)
        affinity = AFFINITY.get(req.need.purpose, AFFINITY["OTHER"]).get(c.family, 0.5)
        wanted = req.need.amount_kopecks or amount
        fit = min(amount, wanted) / max(amount, wanted, 1)
        row = _ranker_row(affinity, prob, c.annual_rate, c.secured, bool(c.revolving), fit)
        relevance = float(self.pipeline.predict_proba(np.array([row]))[0, 1])
        return Scored(c, amount, term, prob, relevance, affinity)

    def build(
        self,
        req: RecommendationRequest,
        approval: ApprovalModel,
        *,
        threshold: float,
        min_items: int,
        max_items: int,
    ) -> RecommendationResponse:
        threshold = req.approval_threshold if req.approval_threshold is not None else threshold
        min_items = req.min_items if req.min_items is not None else min_items
        max_items = max(req.max_items if req.max_items is not None else max_items, min_items)
        candidates = req.candidates if req.candidates is not None else self.catalog

        scored = [self.score(c, req, approval) for c in candidates]
        scored.sort(key=lambda s: (-s.relevance, -s.probability, s.candidate.product_id))
        eligible = [s for s in scored if s.probability >= threshold]
        rest = [s for s in scored if s.probability < threshold]
        chosen = eligible[:max_items]
        if len(chosen) < min_items:
            chosen += rest[: min_items - len(chosen)]

        items = [
            self._item(s, rank, s.probability >= threshold, req.need.purpose)
            for rank, s in enumerate(chosen, start=1)
        ]
        return RecommendationResponse(
            company_id=req.company_id,
            model_id=MODEL_ID,
            model_version=MODEL_VERSION,
            approval_model_id=APPROVAL_MODEL_ID,
            approval_model_version=APPROVAL_MODEL_VERSION,
            approval_threshold=threshold,
            items=items,
            limitations=list(LIMITATIONS),
        )

    @staticmethod
    def _item(s: Scored, rank: int, eligible: bool, purpose: str) -> ShowcaseItem:
        pct = round(s.probability * 100)
        if not eligible:
            badge = "Потребует проверки менеджером"
            reason = f"Вероятность одобрения {pct}%: ниже порога, решение примет менеджер."
        elif s.probability >= 0.7:
            badge = "Высокая вероятность одобрения"
            reason = f"Вероятность одобрения {pct}%."
        else:
            badge = "Можно подать заявку"
            reason = f"Вероятность одобрения {pct}%."
        if rank == 1 and eligible:
            badge = "Под задачу"
        if s.affinity >= 0.8:
            reason += " Продукт хорошо подходит под цель."
        hint = PURPOSE_HINT.get(purpose, PURPOSE_HINT["OTHER"])
        if s.affinity < 0.5:
            hint = FAMILY_HINT.get(s.candidate.family, hint)
        return ShowcaseItem(
            product_id=s.candidate.product_id,
            rank=rank,
            approval_probability=round(s.probability, 4),
            eligible=eligible,
            relevance=round(s.relevance, 4),
            badge=badge,
            hint=hint,
            reason=reason,
            suggested_amount_kopecks=s.amount,
            suggested_term_months=s.term,
        )
