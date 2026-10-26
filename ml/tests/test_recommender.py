from credit_ml.approval import ApprovalModel
from credit_ml.recommender import ShowcaseRecommender
from credit_ml.schemas import Candidate, CompanyProfile, RecommendationRequest

KW = {"threshold": 0.5, "min_items": 4, "max_items": 6}


def test_showcase_size_and_order(
    recommender: ShowcaseRecommender,
    approval: ApprovalModel,
    healthy_request: RecommendationRequest,
) -> None:
    resp = recommender.build(healthy_request, approval, **KW)
    assert 4 <= len(resp.items) <= 6
    assert [i.rank for i in resp.items] == list(range(1, len(resp.items) + 1))
    flags = [i.eligible for i in resp.items]
    assert flags == sorted(flags, reverse=True), "eligible products come first"
    assert resp.approval_threshold == 0.5
    assert resp.items[0].badge == "Под задачу"


def test_top_up_when_nothing_is_eligible(
    recommender: ShowcaseRecommender,
    approval: ApprovalModel,
    healthy_request: RecommendationRequest,
) -> None:
    req = healthy_request.model_copy(
        update={
            "company": healthy_request.company.model_copy(
                update={"business_active": False, "current_overdue": True}
            )
        }
    )
    resp = recommender.build(req, approval, **KW)
    assert len(resp.items) == 4
    assert all(not i.eligible for i in resp.items)
    assert all(i.badge == "Потребует проверки менеджером" for i in resp.items)


def test_respects_limits_and_terms(
    recommender: ShowcaseRecommender,
    approval: ApprovalModel,
    healthy_request: RecommendationRequest,
) -> None:
    by_id = {c.product_id: c for c in recommender.catalog}
    resp = recommender.build(healthy_request, approval, **KW)
    for item in resp.items:
        c = by_id[item.product_id]
        assert c.min_amount_kopecks <= item.suggested_amount_kopecks <= c.max_amount_kopecks
        assert item.suggested_term_months in c.allowed_terms_months


def test_personal_limit_caps_amount(
    recommender: ShowcaseRecommender,
    approval: ApprovalModel,
    healthy_request: RecommendationRequest,
) -> None:
    candidates = [
        Candidate(
            product_id="credit_unsecured",
            family="CREDIT",
            min_amount_kopecks=10_000_000,
            max_amount_kopecks=3_000_000_000,
            personal_limit_kopecks=50_000_000,
            allowed_terms_months=[12, 24],
            annual_rate=20,
        ),
        Candidate(
            product_id="overdraft",
            family="OVERDRAFT",
            min_amount_kopecks=10_000_000,
            max_amount_kopecks=300_000_000,
            allowed_terms_months=[12],
            annual_rate=24,
        ),
    ]
    req = healthy_request.model_copy(update={"candidates": candidates, "min_items": 1})
    resp = recommender.build(req, approval, **KW)
    amounts = {i.product_id: i.suggested_amount_kopecks for i in resp.items}
    assert amounts["credit_unsecured"] == 50_000_000
    assert amounts["overdraft"] == 120_000_000


def test_max_items_from_request(
    recommender: ShowcaseRecommender,
    approval: ApprovalModel,
    healthy_request: RecommendationRequest,
) -> None:
    req = healthy_request.model_copy(update={"min_items": 2, "max_items": 3})
    assert len(recommender.build(req, approval, **KW).items) == 3


def test_works_without_need_or_financials(
    recommender: ShowcaseRecommender, approval: ApprovalModel
) -> None:
    req = RecommendationRequest(company=CompanyProfile())
    resp = recommender.build(req, approval, **KW)
    assert len(resp.items) == 4
