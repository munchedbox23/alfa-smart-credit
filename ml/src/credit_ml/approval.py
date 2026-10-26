"""Model 1: probability that the bank approves this application for this client."""

from dataclasses import dataclass
from pathlib import Path

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import cross_val_predict
from sklearn.pipeline import Pipeline, make_pipeline
from sklearn.preprocessing import StandardScaler

from credit_ml.features import FEATURE_LABELS, FEATURE_NAMES, coverage_ratio, feature_vector
from credit_ml.schemas import AssessmentRequest, AssessmentResponse, Features
from credit_ml.synth import APPROVAL_FILE, read_rows

MODEL_ID = "approval-logreg-demo"
MODEL_VERSION = "2026.10.26"
ASSESSMENT_TYPE = "APPROVAL_PROBABILITY"
BINARY_FEATURES = {"secured", "legal_form_ip"}
STOP_FACTOR_CAP = 0.05
SCORE_MEANING = "Вероятность одобрения банком заявки на запрошенных условиях, от 0 до 1"
LIMITATIONS = [
    "Демонстрационная модель: логистическая регрессия на 50 синтетических заявках",
    "Оценка не является кредитным решением и не заменяет проверку правилами банка",
]


def has_stop_factor(f: Features) -> bool:
    return f.current_overdue or not f.business_active


@dataclass(frozen=True)
class Metrics:
    rows: int
    positive_share: float
    train_accuracy: float
    cv_auc: float | None


class ApprovalModel:
    def __init__(self, pipeline: Pipeline, metrics: Metrics) -> None:
        self.pipeline = pipeline
        self.metrics = metrics

    @classmethod
    def train(cls, rows: list[dict[str, object]]) -> "ApprovalModel":
        feats = [
            Features.model_validate({k: v for k, v in r.items() if k != "approved"}) for r in rows
        ]
        x = np.array([feature_vector(f) for f in feats])
        y = np.array([int(r["approved"]) for r in rows])
        pipeline = make_pipeline(StandardScaler(), LogisticRegression(C=1.0, max_iter=2000))
        cv_auc: float | None = None
        if len(y) >= 10 and 0 < y.sum() < len(y):
            folds = max(2, min(5, int(min(y.sum(), len(y) - y.sum()))))
            pred = cross_val_predict(pipeline, x, y, cv=folds, method="predict_proba")[:, 1]
            cv_auc = float(roc_auc_score(y, pred))
        pipeline.fit(x, y)
        metrics = Metrics(
            rows=len(y),
            positive_share=float(y.mean()),
            train_accuracy=float((pipeline.predict(x) == y).mean()),
            cv_auc=cv_auc,
        )
        return cls(pipeline, metrics)

    @classmethod
    def from_data_dir(cls, data_dir: Path) -> "ApprovalModel":
        return cls.train(read_rows(data_dir / APPROVAL_FILE))

    def predict_proba(self, f: Features) -> float:
        p = self.pipeline.predict_proba(np.array([feature_vector(f)]))[0, 1]
        p = float(min(max(p, 0.0), 1.0))
        # The bank declines these cases whatever the cash flow, so the model must not argue.
        return min(p, STOP_FACTOR_CAP) if has_stop_factor(f) else p

    def contributions(self, f: Features) -> list[tuple[str, float]]:
        """Per-feature contribution to the logit, largest absolute first."""
        scaler: StandardScaler = self.pipeline.named_steps["standardscaler"]
        clf: LogisticRegression = self.pipeline.named_steps["logisticregression"]
        z = scaler.transform(np.array([feature_vector(f)]))[0]
        contrib = z * clf.coef_[0]
        order = np.argsort(-np.abs(contrib))
        return [(FEATURE_NAMES[i], float(contrib[i])) for i in order]

    def findings(self, f: Features, limit: int = 3) -> list[str]:
        """Human-readable drivers for the client card and the manager."""
        out: list[str] = []
        if has_stop_factor(f):
            out.append(f"Стоп-фактор банка: вероятность не выше {STOP_FACTOR_CAP:.0%}")
        cov = coverage_ratio(f)
        if cov is not None:
            out.append(f"Покрытие платежа свободным денежным потоком: {cov:.2f}")
        else:
            out.append("Покрытие не рассчитано: не хватает финансовых сведений")
        if f.current_overdue:
            out.append("Есть текущая просрочка: сильно снижает вероятность")
        if not f.business_active:
            out.append("Бизнес не ведёт деятельность: сильно снижает вероятность")
        explained = {
            "coverage_ratio",
            "coverage_known",
            "missing_count",
            "current_overdue",
            "business_active",
            "hard_stop",
        }
        raw = dict(zip(FEATURE_NAMES, feature_vector(f), strict=True))
        for name, value in self.contributions(f):
            if len(out) >= limit + 1:
                break
            label = FEATURE_LABELS.get(name)
            if name in explained or label is None or abs(value) < 0.15:
                continue
            if name in BINARY_FEATURES and raw[name] == 0.0:
                continue  # an absent flag is not a finding worth showing
            direction = "повышает" if value > 0 else "снижает"
            out.append(f"{label[0].upper()}{label[1:]} {direction} вероятность")
        return out[: limit + 1]

    @staticmethod
    def missing_data_findings(f: Features) -> list[str]:
        out = ["Оценка не рассчитана: не хватает финансовых сведений для покрытия платежа"]
        if f.current_overdue:
            out.append("Есть текущая просрочка: банк откажет независимо от потока")
        if not f.business_active:
            out.append("Бизнес не ведёт деятельность: банк откажет независимо от потока")
        return out

    def assess(self, req: AssessmentRequest) -> AssessmentResponse:
        f = req.features
        if coverage_ratio(f) is None:
            # Without the full cash-flow picture a number would only look precise.
            return AssessmentResponse(
                analysis_run_id=req.analysis_run_id,
                application_id=req.application_id,
                application_version=req.application_version,
                input_snapshot_id=req.input_snapshot_id,
                model_id=MODEL_ID,
                model_version=MODEL_VERSION,
                assessment_type=ASSESSMENT_TYPE,
                score=None,
                score_meaning=SCORE_MEANING,
                findings=self.missing_data_findings(f),
                missing_fields=list(f.missing_financial_fields),
                recommendation="NEEDS_DATA",
                limitations=list(LIMITATIONS),
            )
        score = self.predict_proba(req.features)
        if score >= 0.7:
            rec = "LIKELY_APPROVE"
        elif score >= 0.5:
            rec = "MANUAL_REVIEW"
        else:
            rec = "LIKELY_DECLINE"
        return AssessmentResponse(
            analysis_run_id=req.analysis_run_id,
            application_id=req.application_id,
            application_version=req.application_version,
            input_snapshot_id=req.input_snapshot_id,
            model_id=MODEL_ID,
            model_version=MODEL_VERSION,
            assessment_type=ASSESSMENT_TYPE,
            score=round(score, 4),
            score_meaning=SCORE_MEANING,
            findings=self.findings(req.features),
            missing_fields=list(req.features.missing_financial_fields),
            recommendation=rec,
            limitations=list(LIMITATIONS),
        )
