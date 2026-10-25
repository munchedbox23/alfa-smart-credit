from fastapi.testclient import TestClient

ASSESSMENT = {
    "analysis_run_id": "run-1",
    "application_id": "app-1",
    "application_version": 1,
    "input_snapshot_id": "snap-1",
    "feature_schema_version": "v1",
    "product_id": "credit_unsecured",
    "features": {
        "requested_amount_kopecks": 120000000,
        "requested_term_months": 24,
        "annual_rate": 20,
        "need_purpose": "SEASONAL_PURCHASE",
        "confirmed_monthly_receipts_kopecks": 300000000,
        "monthly_operating_expenses_kopecks": 200000000,
        "known_monthly_debt_payment_kopecks": 20000000,
        "business_active": True,
        "current_overdue": False,
        "legal_form": "ООО",
        "secured": False,
        "product_family": "CREDIT",
        "missing_financial_fields": [],
    },
}


def test_health(client: TestClient) -> None:
    body = client.get("/health").json()
    assert body["status"] == "ok" and body["approval_model"]["rows"] == 50


def test_assessments_contract(client: TestClient) -> None:
    r = client.post("/v1/assessments", json=ASSESSMENT)
    assert r.status_code == 200
    body = r.json()
    expected = {
        "analysis_run_id", "application_id", "application_version", "input_snapshot_id",
        "model_id", "model_version", "assessment_type", "score", "score_meaning",
        "findings", "missing_fields", "recommendation", "limitations",
    }  # fmt: skip
    assert expected <= body.keys()
    assert body["analysis_run_id"] == "run-1" and 0 <= body["score"] <= 1


def test_assessments_null_financials(client: TestClient) -> None:
    payload = {
        **ASSESSMENT,
        "features": {
            **ASSESSMENT["features"],
            "monthly_operating_expenses_kopecks": None,
            "missing_financial_fields": ["monthly_operating_expenses"],
        },
    }
    body = client.post("/v1/assessments", json=payload).json()
    assert body["missing_fields"] == ["monthly_operating_expenses"]


def test_assessments_accepts_go_null_slice(client: TestClient) -> None:
    """Go encodes an empty `missing_financial_fields` as null."""
    payload = {
        **ASSESSMENT,
        "features": {**ASSESSMENT["features"], "missing_financial_fields": None},
    }
    r = client.post("/v1/assessments", json=payload)
    assert r.status_code == 200
    assert r.json()["missing_fields"] == []


def test_assessments_rejects_bad_payload(client: TestClient) -> None:
    assert client.post("/v1/assessments", json={"analysis_run_id": "x"}).status_code == 422


def test_recommendations(client: TestClient) -> None:
    payload = {
        "company_id": "mayak",
        "company": {
            "legal_form": "ООО",
            "confirmed_monthly_receipts_kopecks": 300000000,
            "monthly_operating_expenses_kopecks": 200000000,
            "known_monthly_debt_payment_kopecks": 20000000,
        },
        "need": {"purpose": "EQUIPMENT", "amount_kopecks": 150000000, "term_months": 36},
    }
    r = client.post("/v1/recommendations", json=payload)
    assert r.status_code == 200
    body = r.json()
    assert 4 <= len(body["items"]) <= 6
    assert body["items"][0]["rank"] == 1
    assert {"product_id", "approval_probability", "eligible", "badge", "reason"} <= body["items"][
        0
    ].keys()
