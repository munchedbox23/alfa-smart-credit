"""Verify fixture fidelity, money units, and read-only recommendation behavior."""

import json
from datetime import date, timedelta
from decimal import Decimal

import pytest
from pydantic import ValidationError

from assistance.mock_services import (
    check_data,
    get_client,
    get_offers,
    list_clients,
    load_products,
)
from assistance.schemas import CreditRequest

MAYAK = "00000000-0000-4000-8000-000000000101"
VEKTOR = "00000000-0000-4000-8000-000000000102"
ANNA = "00000000-0000-4000-8000-000000000103"
SEZON = "00000000-0000-4000-8000-000000000105"
TODAY = date(2026, 10, 25)
BASE_REQUEST = {
    "need_purpose": "WORKING_CAPITAL",
    "requested_amount": "1200000.00",
    "requested_term_months": 24,
    "not_urgent": True,
}


def test_catalog_retains_seven_release_products_with_ruble_amounts() -> None:
    products = load_products()
    assert [product["product_id"] for product in products] == [
        "credit_unsecured",
        "credit_secured",
        "line_revolving_unsecured",
        "line_revolving_secured",
        "line_nonrevolving_secured",
        "overdraft",
        "business_card",
    ]
    assert products[0]["min_amount"] == "100000.00"
    assert products[0]["max_amount"] == "30000000.00"
    assert products[0]["annual_rate"] == 20
    assert products[0]["allowed_terms_months"] == [6, 12, 24, 36, 60]
    assert products[4]["revolving"] is False
    assert {product["family"] for product in products} == {
        "CREDIT",
        "CREDIT_LINE",
        "OVERDRAFT",
        "BUSINESS_CARD",
    }


def test_clients_retain_current_release_finances_and_company_membership() -> None:
    clients = list_clients()
    assert [client["alias"] for client in clients] == [
        "mayak",
        "vektor",
        "anna",
        "vertikal",
        "sezon",
        "mayak_signer",
        "vertikal_signer",
    ]
    signer = get_client("00000000-0000-4000-8000-000000000106")
    assert signer["company_id"] == get_client(MAYAK)["company_id"]
    assert signer["financials"] == get_client(MAYAK)["financials"]
    assert signer["personal_limits"] == get_client(MAYAK)["personal_limits"]
    assert signer["financials"]["period"] == "апрель–сентябрь 2026"
    assert get_client(MAYAK)["personal_limits"] == {
        "credit_unsecured": "5000000.00",
        "credit_secured": "10000000.00",
        "line_revolving_unsecured": "3000000.00",
        "overdraft": "1000000.00",
        "business_card": "500000.00",
    }
    assert get_client(ANNA)["financials"]["monthly_operating_expenses"] is None
    assert get_client(SEZON)["financials"]["known_monthly_debt_payment"] == "0.00"
    assert get_client(VEKTOR)["business_active"] is False
    serialized = json.dumps([get_client(client["user_id"]) for client in clients])
    for excluded in ("password", "phone", '"inn"', "full_name"):
        assert excluded not in serialized


@pytest.mark.parametrize(
    "patch",
    [
        {"requested_amount": 1200000},
        {"requested_amount": 1200000.00},
        {"requested_amount": "1200000"},
        {"requested_amount": "1200000.0"},
        {"requested_amount": "1200000.000"},
        {"requested_amount": "1200000,00"},
        {"requested_amount": " 1200000.00"},
        {"requested_amount": "1200000.00 "},
        {"requested_amount": "1e6"},
        {"requested_amount": "NaN"},
        {"requested_amount": "Infinity"},
        {"requested_amount": "-1.00"},
        {"requested_amount": "0.00"},
        {"monthly_operating_expenses": "-1.00"},
        {"requested_term_months": True},
        {"requested_term_months": "24"},
        {"requested_term_months": 0},
        {"not_urgent": "true"},
        {"collateral_available": 1},
        {"product_id": "invented_product"},
        {"source": "BANK"},
        {"business_active": True},
        {"user_id": MAYAK},
        {"need_text": "x" * 1001},
    ],
)
def test_schema_rejects_invalid_units_types_and_bank_overrides(patch: dict) -> None:
    with pytest.raises(ValidationError):
        CreditRequest.model_validate({**BASE_REQUEST, **patch})


def test_schema_requires_iso_calendar_dates_and_exclusive_urgency() -> None:
    request = CreditRequest(funds_needed_by="2026-11-01")
    assert request.model_dump(mode="json", exclude_none=True) == {"funds_needed_by": "2026-11-01"}
    for value in ("2026-02-30", "25.10.2026", "20261025", 1792886400):
        with pytest.raises(ValidationError):
            CreditRequest(expected_receipt_date=value)
    with pytest.raises(ValidationError):
        CreditRequest(funds_needed_by="2026-11-01", not_urgent=True)


def test_check_asks_for_basic_need_but_not_known_bank_finances() -> None:
    result = check_data(MAYAK, CreditRequest(), today=TODAY)
    assert result["status"] == "NEEDS_INFO"
    assert result["missing_fields"] == [
        "need_purpose",
        "requested_amount",
        "requested_term_months",
        "funds_needed_by",
    ]
    assert len(result["questions"]) == 4
    assert result["source"] == "mock"
    assert result["current_request"] == {}


def test_client_declarations_do_not_replace_known_bank_values() -> None:
    request = CreditRequest(**BASE_REQUEST, monthly_operating_expenses="0.00")
    result = check_data(MAYAK, request, today=TODAY)
    assert result["status"] == "READY"
    assert result["known_data"]["financials"]["monthly_operating_expenses"] == "2000000.00"
    assert result["client_declared_financials"] == {"monthly_operating_expenses": "0.00"}
    assert result["financial_sources"]["monthly_operating_expenses"] == "BANK_ACCOUNTS_SYNTHETIC"


def test_missing_anna_expenses_accept_zero_as_a_client_declaration() -> None:
    result = get_offers(ANNA, CreditRequest(**BASE_REQUEST), today=TODAY)
    assert result["status"] == "NEEDS_INFO"
    assert result["missing_fields"] == ["monthly_operating_expenses"]
    completed = get_offers(
        ANNA, CreditRequest(**BASE_REQUEST, monthly_operating_expenses="0.00"), today=TODAY
    )
    assert completed["status"] == "OFFERS_FOUND"
    assert completed["financial_sources"]["monthly_operating_expenses"] == "CLIENT_DECLARED"
    assert completed["known_data"]["financials"]["monthly_operating_expenses"] is None
    assert get_client(ANNA)["financials"]["monthly_operating_expenses"] is None


def test_other_purpose_requires_a_short_description() -> None:
    request = CreditRequest(**{**BASE_REQUEST, "need_purpose": "OTHER"})
    assert check_data(MAYAK, request)["missing_fields"] == ["need_text"]
    completed = request.model_copy(update={"need_text": "Новая мастерская"})
    assert check_data(MAYAK, completed)["status"] == "READY"


def test_secured_product_asks_only_for_its_applicable_fields() -> None:
    request = CreditRequest(**BASE_REQUEST, product_id="credit_secured")
    assert check_data(MAYAK, request)["missing_fields"] == ["collateral_available"]
    available = request.model_copy(update={"collateral_available": True})
    assert check_data(MAYAK, available)["missing_fields"] == [
        "collateral_type",
        "estimated_collateral_value",
    ]
    unavailable = request.model_copy(update={"collateral_available": False})
    assert get_offers(MAYAK, unavailable)["status"] == "NO_MATCH"
    complete = available.model_copy(
        update={"collateral_type": "Недвижимость", "estimated_collateral_value": "5000000.00"}
    )
    assert get_offers(MAYAK, complete)["offers"][0]["product_id"] == "credit_secured"


def test_line_requests_tranche_term_and_rejects_an_out_of_range_value() -> None:
    request = CreditRequest(**BASE_REQUEST, product_id="line_revolving_unsecured")
    assert check_data(MAYAK, request)["missing_fields"] == ["tranche_term_months"]
    too_long = request.model_copy(update={"tranche_term_months": 7})
    assert check_data(MAYAK, too_long)["status"] == "NEEDS_INFO"
    complete = request.model_copy(update={"tranche_term_months": 6})
    result = get_offers(MAYAK, complete)
    assert result["status"] == "OFFERS_FOUND"
    assert result["offers"][0]["has_annuity"] is False


@pytest.mark.parametrize(
    "days,expected_status", [(0, "NEEDS_INFO"), (30, "OFFERS_FOUND"), (31, "NEEDS_INFO")]
)
def test_overdraft_receipt_date_uses_the_explicit_calendar_boundary(
    days: int, expected_status: str
) -> None:
    request = CreditRequest(
        **{**BASE_REQUEST, "requested_amount": "500000.00", "requested_term_months": 12},
        product_id="overdraft",
        expected_receipt_amount="600000.00",
        expected_receipt_date=TODAY + timedelta(days=days),
    )
    result = get_offers(MAYAK, request, today=TODAY)
    assert result["status"] == expected_status
    if expected_status == "NEEDS_INFO":
        assert result["missing_fields"] == ["expected_receipt_date"]


def test_no_match_is_not_an_approval_or_a_credit_application() -> None:
    request = CreditRequest(**BASE_REQUEST)
    result = get_offers(VEKTOR, request)
    assert result["status"] == "NO_MATCH"
    assert result["reason_codes"] == ["DEMO_SCENARIO_NO_MATCH"]
    assert result["offers"] == []
    serialized = json.dumps(result)
    for excluded in ("application_id", "APPROVED", "REJECTED", "probability", '"score"'):
        assert excluded not in serialized


@pytest.mark.parametrize(
    "patch,reason",
    [
        ({"requested_amount": "5000000.01"}, "AMOUNT_OUTSIDE_DEMO_LIMIT"),
        ({"requested_amount": "99999.99"}, "AMOUNT_OUTSIDE_DEMO_LIMIT"),
        ({"requested_term_months": 13}, "TERM_NOT_AVAILABLE"),
    ],
)
def test_incompatible_selected_product_does_not_silently_change_parameters(
    patch: dict, reason: str
) -> None:
    request = CreditRequest(**{**BASE_REQUEST, "product_id": "credit_unsecured", **patch})
    result = get_offers(MAYAK, request)
    assert result["status"] == "NO_MATCH"
    assert reason in result["reason_codes"]
    assert result["current_request"] == request.model_dump(mode="json", exclude_none=True)


def test_without_selection_a_complete_candidate_avoids_unrelated_questions() -> None:
    request = CreditRequest(**BASE_REQUEST)
    result = get_offers(MAYAK, request)
    assert result["status"] == "OFFERS_FOUND"
    assert result["missing_fields"] == []
    offer = result["offers"][0]
    assert offer["product_id"] == "credit_unsecured"
    assert offer["requested_amount"] == "1200000.00"
    assert offer["personal_limit"] == "5000000.00"
    assert offer["annual_rate"] == 20


@pytest.mark.parametrize("amount", ["100000.00", "5000000.00", "800000.01"])
def test_offer_preserves_rubles_and_inclusive_amount_boundaries(amount: str) -> None:
    request = CreditRequest(
        **{**BASE_REQUEST, "product_id": "credit_unsecured", "requested_amount": amount}
    )
    result = get_offers(MAYAK, request)
    assert result["status"] == "OFFERS_FOUND"
    assert result["offers"][0]["requested_amount"] == amount
    assert result["offers"][0]["personal_limit"] == "5000000.00"
    assert result["current_request"]["requested_amount"] == amount


def test_calls_return_independent_data_and_never_mutate_the_request() -> None:
    request = CreditRequest(**BASE_REQUEST)
    before = request.model_dump(mode="json")
    client = get_client(MAYAK)
    client["financials"]["confirmed_monthly_receipts"] = "0.00"
    products = load_products()
    products[0]["allowed_terms_months"].append(999)
    result = get_offers(MAYAK, request)
    result["offers"][0]["annual_rate"] = 0
    result["limitations"].clear()
    assert get_client(MAYAK)["financials"]["confirmed_monthly_receipts"] == "3000000.00"
    assert 999 not in load_products()[0]["allowed_terms_months"]
    assert get_offers(MAYAK, request)["offers"][0]["annual_rate"] == 20
    assert get_offers(MAYAK, request)["limitations"]
    assert request.model_dump(mode="json") == before
    with pytest.raises(ValueError, match="Unknown demo user_id"):
        get_client("unknown")


@pytest.mark.parametrize(
    "field",
    [
        "requested_amount",
        "desired_monthly_payment",
        "estimated_collateral_value",
        "expected_receipt_amount",
        "asset_cost",
        "own_contribution",
        "confirmed_monthly_receipts",
        "monthly_operating_expenses",
        "known_monthly_debt_payment",
    ],
)
def test_money_preserves_the_maximum_ruble_amount(field: str) -> None:
    maximum = "92233720368547758.07"
    request = CreditRequest.model_validate({field: maximum})
    assert getattr(request, field) == maximum
    with pytest.raises(ValidationError, match="must not exceed"):
        CreditRequest.model_validate({field: "92233720368547758.08"})


def test_money_rejects_oversized_strings_before_decimal_conversion() -> None:
    with pytest.raises(ValidationError, match="at most 20 characters"):
        CreditRequest(requested_amount="1" * 10000)
    request = CreditRequest(
        requested_amount="00000000000000001.00",
        monthly_operating_expenses="00000000000000000.00",
    )
    assert Decimal(request.requested_amount) == Decimal("1.00")
    assert Decimal(request.monthly_operating_expenses) == Decimal("0.00")
