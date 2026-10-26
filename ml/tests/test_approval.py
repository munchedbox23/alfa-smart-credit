from credit_ml.approval import ASSESSMENT_TYPE, MODEL_ID, STOP_FACTOR_CAP, ApprovalModel
from credit_ml.features import FEATURE_NAMES
from credit_ml.schemas import AssessmentRequest, Features


def test_score_is_probability(approval: ApprovalModel, healthy_features: Features) -> None:
    p = approval.predict_proba(healthy_features)
    assert 0.0 <= p <= 1.0
    assert p > 0.5


def test_stop_factors_lower_probability(
    approval: ApprovalModel, healthy_features: Features
) -> None:
    base = approval.predict_proba(healthy_features)
    overdue = approval.predict_proba(healthy_features.model_copy(update={"current_overdue": True}))
    inactive = approval.predict_proba(
        healthy_features.model_copy(update={"business_active": False})
    )
    assert overdue < base and inactive < base
    assert overdue <= STOP_FACTOR_CAP and inactive <= STOP_FACTOR_CAP


def test_weaker_cash_flow_lowers_probability(
    approval: ApprovalModel, healthy_features: Features
) -> None:
    base = approval.predict_proba(healthy_features)
    thin = healthy_features.model_copy(update={"monthly_operating_expenses_kopecks": 295_000_000})
    assert approval.predict_proba(thin) < base


def test_assess_echoes_identifiers(approval: ApprovalModel, healthy_features: Features) -> None:
    req = AssessmentRequest(
        analysis_run_id="run-42",
        application_id="app-1",
        application_version=3,
        input_snapshot_id="snap-9",
        features=healthy_features.model_copy(
            update={"missing_financial_fields": ["known_monthly_debt_payment"]}
        ),
    )
    resp = approval.assess(req)
    assert (resp.analysis_run_id, resp.application_id, resp.application_version) == (
        "run-42",
        "app-1",
        3,
    )
    assert resp.input_snapshot_id == "snap-9"
    assert resp.model_id == MODEL_ID and resp.assessment_type == ASSESSMENT_TYPE
    assert resp.score is not None and resp.score_meaning
    assert resp.missing_fields == ["known_monthly_debt_payment"]
    assert resp.recommendation in {"LIKELY_APPROVE", "MANUAL_REVIEW", "LIKELY_DECLINE"}
    assert resp.findings and resp.limitations


def test_metrics_are_reported(approval: ApprovalModel) -> None:
    assert approval.metrics.rows == 50
    assert approval.metrics.cv_auc is not None and approval.metrics.cv_auc > 0.6


def _request(features: Features) -> AssessmentRequest:
    return AssessmentRequest(
        analysis_run_id="run", application_id="app", application_version=1,
        input_snapshot_id="snap", features=features,
    )  # fmt: skip


def test_stop_factor_is_explained_in_findings(
    approval: ApprovalModel, healthy_features: Features
) -> None:
    resp = approval.assess(_request(healthy_features.model_copy(update={"current_overdue": True})))
    assert resp.score is not None and resp.score <= STOP_FACTOR_CAP
    assert resp.recommendation == "LIKELY_DECLINE"
    assert "Стоп-фактор" in resp.findings[0]


def test_missing_cash_flow_gives_no_score(
    approval: ApprovalModel, healthy_features: Features
) -> None:
    for field in (
        "confirmed_monthly_receipts_kopecks",
        "monthly_operating_expenses_kopecks",
        "known_monthly_debt_payment_kopecks",
    ):
        resp = approval.assess(
            _request(
                healthy_features.model_copy(
                    update={field: None, "missing_financial_fields": [field]}
                )
            )
        )
        assert resp.score is None, field
        assert resp.recommendation == "NEEDS_DATA"
        assert resp.missing_fields == [field]
        assert resp.score_meaning and resp.limitations


def test_rate_is_not_a_standalone_feature() -> None:
    assert "annual_rate" not in FEATURE_NAMES
