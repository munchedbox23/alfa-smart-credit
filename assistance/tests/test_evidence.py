from assistance.evidence import Evidence, rubles
from assistance.mock_services import get_offers
from assistance.schemas import CreditRequest

MAYAK = "00000000-0000-4000-8000-000000000101"
VEKTOR = "00000000-0000-4000-8000-000000000102"


def request(**values: object) -> CreditRequest:
    base = {
        "need_purpose": "WORKING_CAPITAL",
        "requested_amount": "1200000.00",
        "requested_term_months": 24,
        "not_urgent": True,
    }
    return CreditRequest.model_validate(base | values)


def test_rubles_are_grouped() -> None:
    assert rubles("3000000.00") == "3 000 000 ₽"
    assert rubles("garbage") == "garbage"


def test_offers_become_bank_facts_with_a_safe_action() -> None:
    evidence = Evidence("qwen3-4b")
    evidence.add(get_offers(MAYAK, request(product_id="credit_unsecured")))
    built = evidence.build()
    facts = {fact["id"]: fact for fact in built["facts"]}
    assert facts["fin.confirmed_monthly_receipts"]["provenance"] == "bank_data"
    assert facts["fin.confirmed_monthly_receipts"]["value"] == "3 000 000 ₽"
    assert facts["request.amount"]["provenance"] == "client_input"
    assert facts["offer.credit_unsecured"]["provenance"] == "bank_rules"
    assert built["reasons"][0]["code"] == "DEMO_OFFERS_FOUND"
    action = built["actions"][0]
    assert action["code"] == "prepare_application"
    assert (action["product_id"], action["amount"], action["term_months"]) == (
        "credit_unsecured",
        "1200000.00",
        24,
    )
    assert built["versions"]["catalog"] == "demo-catalog-2026-10"


def test_no_match_gives_no_actions() -> None:
    evidence = Evidence("qwen3-4b")
    evidence.add(get_offers(VEKTOR, request()))
    built = evidence.build()
    assert built["actions"] == []
    assert built["reasons"][0]["code"] == "DEMO_SCENARIO_NO_MATCH"


def test_a_later_result_replaces_the_earlier_offers() -> None:
    evidence = Evidence("qwen3-4b")
    evidence.add(get_offers(MAYAK, request(product_id="credit_unsecured")))
    evidence.add(get_offers(VEKTOR, request()))
    assert evidence.build()["actions"] == []
