from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from credit_ml.api import create_app
from credit_ml.approval import ApprovalModel
from credit_ml.config import DEFAULT_DATA_DIR, Settings
from credit_ml.recommender import ShowcaseRecommender
from credit_ml.schemas import CompanyProfile, Features, FinancingNeed, RecommendationRequest


@pytest.fixture(scope="session")
def settings() -> Settings:
    return Settings(data_dir=DEFAULT_DATA_DIR)


@pytest.fixture(scope="session")
def approval(settings: Settings) -> ApprovalModel:
    return ApprovalModel.from_data_dir(settings.data_dir)


@pytest.fixture(scope="session")
def recommender(settings: Settings) -> ShowcaseRecommender:
    return ShowcaseRecommender.from_data_dir(settings.data_dir)


@pytest.fixture(scope="session")
def client(settings: Settings) -> Iterator[TestClient]:
    with TestClient(create_app(settings)) as c:
        yield c


@pytest.fixture
def healthy_features() -> Features:
    """Bakery-like company: 3.0M receipts, 2.0M expenses, 200k debt, asks 1.2M for 24 months."""
    return Features(
        requested_amount_kopecks=120_000_000,
        requested_term_months=24,
        annual_rate=20,
        need_purpose="SEASONAL_PURCHASE",
        confirmed_monthly_receipts_kopecks=300_000_000,
        monthly_operating_expenses_kopecks=200_000_000,
        known_monthly_debt_payment_kopecks=20_000_000,
        business_active=True,
        current_overdue=False,
        legal_form="ООО",
        secured=False,
        product_family="CREDIT",
    )


@pytest.fixture
def healthy_request() -> RecommendationRequest:
    return RecommendationRequest(
        company_id="mayak",
        company=CompanyProfile(
            legal_form="ООО",
            confirmed_monthly_receipts_kopecks=300_000_000,
            monthly_operating_expenses_kopecks=200_000_000,
            known_monthly_debt_payment_kopecks=20_000_000,
        ),
        need=FinancingNeed(purpose="SEASONAL_PURCHASE", amount_kopecks=120_000_000, term_months=24),
    )
