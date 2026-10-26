"""Opt-in checks against the real GGUF model and a real HTTP MCP service."""

import json
import os

import pytest

from assistance.agent import Assistant
from assistance.config import Settings

pytestmark = pytest.mark.skipif(
    os.getenv("ASSISTANCE_LIVE_TEST") != "1",
    reason="Set ASSISTANCE_LIVE_TEST=1 and start llama-server to test the real model",
)

FINANCING_NEED = (
    "Нужен бизнес-кредит без залога: 800 тысяч рублей на оборудование, на 24 месяца, не срочно."
)


def tool_results(assistant: Assistant, session_id: str) -> list[dict]:
    return [
        json.loads(message["content"])
        for turn in assistant.sessions[session_id].turns
        for message in turn
        if message["role"] == "tool"
    ]


@pytest.mark.parametrize(
    "user_suffix, expected_status", [("101", "OFFERS_FOUND"), ("102", "NO_MATCH")]
)
async def test_real_model_checks_data_and_returns_demo_result(
    user_suffix: str, expected_status: str
) -> None:
    assistant = Assistant(Settings())
    try:
        reply = await assistant.reply(
            f"00000000-0000-4000-8000-000000000{user_suffix}", FINANCING_NEED, "live"
        )
        assert "check_credit_data" in reply.tool_calls
        assert "get_credit_offers" in reply.tool_calls
        results = tool_results(assistant, "live")
        assert results[-1]["status"] == expected_status
        assert results[-1]["source"] == reply.source == "mock"
        assert assistant.sessions["live"].request.requested_amount == "800000.00"
        assert reply.reply.strip()
    finally:
        await assistant.close()


async def test_real_model_collects_missing_expenses_and_resumes() -> None:
    user_id = "00000000-0000-4000-8000-000000000103"
    assistant = Assistant(Settings())
    try:
        first = await assistant.reply(user_id, FINANCING_NEED, "live")
        assert "check_credit_data" in first.tool_calls
        pending = tool_results(assistant, "live")[-1]
        assert pending["status"] == "NEEDS_INFO"
        assert pending["missing_fields"] == ["monthly_operating_expenses"]

        second = await assistant.reply(
            user_id, "Средние месячные операционные расходы бизнеса: 200 тысяч рублей.", "live"
        )
        assert "get_credit_offers" in second.tool_calls
        result = tool_results(assistant, "live")[-1]
        assert result["status"] == "OFFERS_FOUND"
        assert result["source"] == second.source == "mock"
        assert assistant.sessions["live"].request.monthly_operating_expenses == "200000.00"
    finally:
        await assistant.close()
