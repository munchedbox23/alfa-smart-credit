from credit_ml.features import FEATURE_NAMES, coverage_ratio, feature_vector, monthly_payment
from credit_ml.schemas import Features


def test_vector_matches_names(healthy_features: Features) -> None:
    assert len(feature_vector(healthy_features)) == len(FEATURE_NAMES)


def test_coverage_is_none_when_financials_missing(healthy_features: Features) -> None:
    f = healthy_features.model_copy(update={"monthly_operating_expenses_kopecks": None})
    assert coverage_ratio(f) is None
    assert coverage_ratio(healthy_features) is not None


def test_annuity_is_above_interest_only() -> None:
    annuity = monthly_payment(1_000_000, 12, 20, "CREDIT")
    interest = monthly_payment(1_000_000, 12, 20, "OVERDRAFT")
    assert annuity > interest > 0
    assert monthly_payment(0, 12, 20, "CREDIT") == 0
