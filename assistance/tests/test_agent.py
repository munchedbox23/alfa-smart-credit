import json

import httpx
import pytest

from assistance.agent import Assistant, AssistantError, SessionState, merge_request, tool_context
from assistance.config import Settings
from assistance.schemas import CreditRequest

MAYAK = "00000000-0000-4000-8000-000000000101"
ANNA = "00000000-0000-4000-8000-000000000103"
COMPLETE_REQUEST = {
    "need_purpose": "EQUIPMENT",
    "requested_amount": "800000.00",
    "requested_term_months": 24,
    "not_urgent": True,
}


@pytest.mark.parametrize("amount", ["800000.00", "800000.01"])
def test_model_receives_rubles_without_currency_conversion(amount: str) -> None:
    payload = {
        "current_request": {"requested_amount": amount},
        "offers": [{"requested_amount": amount, "personal_limit": "5000000.00"}],
    }
    visible = tool_context(payload)
    assert visible["offers"][0] == {
        "requested_amount": amount,
        "personal_limit": "5000000.00",
    }
    assert payload["offers"][0]["requested_amount"] == amount


def call(name: str, values: dict | None = None, call_id: str | None = None) -> dict:
    return {
        "id": call_id or f"call_{name}",
        "type": "function",
        "function": {
            "name": name,
            "arguments": json.dumps({"request": values or {}}, ensure_ascii=False),
        },
    }


def response(content: str | None = "", calls: list[dict] | None = None) -> dict:
    return {
        "choices": [
            {
                "message": {"role": "assistant", "content": content, "tool_calls": calls},
                "finish_reason": "tool_calls" if calls else "stop",
            }
        ]
    }


def scripted_assistant(script: list[dict], **settings: object) -> tuple[Assistant, list[dict]]:
    requests: list[dict] = []

    def handle(request: httpx.Request) -> httpx.Response:
        assert request.method == "POST"
        assert request.url.path == "/v1/chat/completions"
        requests.append(json.loads(request.content))
        return httpx.Response(200, json=script[len(requests) - 1])

    client = httpx.AsyncClient(base_url="http://llama.test", transport=httpx.MockTransport(handle))
    return Assistant(Settings(_env_file=None, **settings), client), requests


@pytest.mark.parametrize("message", ["\ud800", "\udcd0", "Кредит \udfff"])
async def test_invalid_unicode_is_rejected_before_creating_a_session(message: str) -> None:
    assistant, requests = scripted_assistant([])
    try:
        with pytest.raises(ValueError, match="некорректные символы Unicode"):
            await assistant.reply(MAYAK, message)
        assert requests == []
        assert assistant.sessions == {}
    finally:
        await assistant.close()


@pytest.mark.parametrize("message", ["Нужен кредит на оборудование", "Здравствуйте 👋"])
async def test_valid_unicode_reaches_the_model_unchanged(message: str) -> None:
    assistant, requests = scripted_assistant([response("Уточните сумму.")])
    try:
        await assistant.reply(MAYAK, message)
        assert requests[0]["messages"][-1]["content"] == message
    finally:
        await assistant.close()


@pytest.mark.asyncio
async def test_dialogue_calls_real_mcp_and_reuses_collected_fields() -> None:
    assistant, requests = scripted_assistant(
        [
            response(calls=[call("check_credit_data", {"requested_amount": "800000.00"})]),
            response("На какую цель, срок и когда нужны деньги?"),
            response(
                calls=[
                    call(
                        "check_credit_data",
                        {
                            key: value
                            for key, value in COMPLETE_REQUEST.items()
                            if key != "requested_amount"
                        },
                    )
                ]
            ),
            response(calls=[call("get_credit_offers")]),
            response("Демонстрационный вариант: бизнес-кредит без залога."),
        ]
    )
    try:
        first = await assistant.reply(MAYAK, "Нужны 800 тысяч", "conversation")
        second = await assistant.reply(
            MAYAK, "На оборудование, 24 месяца, не срочно", "conversation"
        )
        assert first.tool_calls == ["check_credit_data"]
        assert second.tool_calls == ["check_credit_data", "get_credit_offers"]
        result = json.loads(requests[-1]["messages"][-1]["content"])
        assert result["status"] == "OFFERS_FOUND"
        assert result["source"] == "mock"
        assert assistant.sessions["conversation"].request.requested_amount == "800000.00"
        assert result["offers"][0]["product_id"] == "credit_unsecured"
        assert result["offers"][0]["annual_rate"] == 20
        assert requests[-1]["max_tokens"] == 768
        assert requests[-1]["temperature"] == 0
        assert "think" not in requests[-1]
        assert "options" not in requests[-1]
        assert assistant.sessions["conversation"].request.requested_term_months == 24
    finally:
        await assistant.close()


@pytest.mark.asyncio
async def test_tool_ids_and_json_arguments_survive_multiple_calls() -> None:
    calls = [
        call("check_credit_data", COMPLETE_REQUEST, "check_17"),
        call("get_credit_offers", call_id="offers_42"),
    ]
    assistant, requests = scripted_assistant(
        [response(content=None, calls=calls), response("Найдены демонстрационные предложения.")]
    )
    try:
        result = await assistant.reply(MAYAK, "На оборудование, 800 тысяч, 24 месяца, не срочно")
        assert result.tool_calls == ["check_credit_data", "get_credit_offers"]
        messages = requests[-1]["messages"]
        assert messages[-3]["tool_calls"] == calls
        assert [message["tool_call_id"] for message in messages[-2:]] == [
            "check_17",
            "offers_42",
        ]
        assert json.loads(messages[-1]["content"])["status"] == "OFFERS_FOUND"
        assert all(isinstance(call["function"]["arguments"], str) for call in calls)
    finally:
        await assistant.close()


@pytest.mark.asyncio
async def test_request_uses_llama_completion_parameters() -> None:
    assistant, requests = scripted_assistant([response("Здравствуйте")], max_output_tokens=512)
    try:
        await assistant.reply(MAYAK, "Здравствуйте")
        assert set(requests[0]) == {
            "model",
            "messages",
            "tools",
            "stream",
            "max_tokens",
            "temperature",
        }
        assert requests[0]["model"] == "qwen3-4b"
        assert requests[0]["stream"] is False
        assert requests[0]["max_tokens"] == 512
        assert requests[0]["temperature"] == 0
    finally:
        await assistant.close()


@pytest.mark.asyncio
async def test_malformed_json_arguments_return_a_tool_error() -> None:
    broken_call = call("check_credit_data")
    broken_call["function"]["arguments"] = '{"request":'
    assistant, requests = scripted_assistant(
        [response(calls=[broken_call]), response("Уточните параметры кредита.")]
    )
    try:
        await assistant.reply(MAYAK, "Подберите кредит")
        tool_message = requests[-1]["messages"][-1]
        assert tool_message["tool_call_id"] == broken_call["id"]
        assert json.loads(tool_message["content"])["error"] == "invalid_arguments"
        assert assistant.sessions[MAYAK].request.model_dump(exclude_none=True) == {}
    finally:
        await assistant.close()


@pytest.mark.asyncio
async def test_truncated_response_does_not_execute_tools_or_save_history() -> None:
    body = response(calls=[call("check_credit_data", COMPLETE_REQUEST)])
    body["choices"][0]["finish_reason"] = "length"
    assistant, requests = scripted_assistant([body])
    try:
        with pytest.raises(AssistantError, match="лимита ответа"):
            await assistant.reply(MAYAK, "Подберите кредит")
        assert len(requests) == 1
        assert assistant.sessions[MAYAK].request.model_dump(exclude_none=True) == {}
        assert assistant.sessions[MAYAK].turns == []
    finally:
        await assistant.close()


@pytest.mark.asyncio
async def test_null_content_without_tool_calls_is_an_empty_response() -> None:
    assistant, _ = scripted_assistant([response(content=None)])
    try:
        with pytest.raises(AssistantError, match="пустой ответ"):
            await assistant.reply(MAYAK, "Здравствуйте")
    finally:
        await assistant.close()


@pytest.mark.asyncio
async def test_model_cannot_change_tool_client_or_add_bank_flags() -> None:
    injected_call = call("check_credit_data", {"business_active": True})
    assistant, requests = scripted_assistant(
        [response(calls=[injected_call]), response("Уточните цель.")]
    )
    try:
        await assistant.reply(MAYAK, "Сменить профиль", "test")
        tool_result = json.loads(requests[-1]["messages"][-1]["content"])
        assert tool_result["error"] == "invalid_arguments"
        assert assistant.sessions["test"].request.model_dump(exclude_none=True) == {}
    finally:
        await assistant.close()


@pytest.mark.asyncio
async def test_tool_limit_stops_loop() -> None:
    assistant, _ = scripted_assistant(
        [response(calls=[call("check_credit_data")])] * 3, max_tool_calls=1
    )
    try:
        with pytest.raises(AssistantError, match="лимит"):
            await assistant.reply(MAYAK, "Подберите кредит")
    finally:
        await assistant.close()


@pytest.mark.asyncio
async def test_llama_connection_failure_is_explicit() -> None:
    def unavailable(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("offline", request=request)

    client = httpx.AsyncClient(
        base_url="http://llama.test", transport=httpx.MockTransport(unavailable)
    )
    assistant = Assistant(Settings(_env_file=None), client)
    try:
        with pytest.raises(AssistantError, match="llama-server"):
            await assistant.reply(MAYAK, "Здравствуйте")
        assert assistant.sessions[MAYAK].turns == []
    finally:
        await assistant.close()


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "body",
    [
        {},
        {"choices": []},
        {"choices": {}},
        {"choices": [None]},
        {"choices": [{"finish_reason": "stop"}]},
        {"choices": [{"message": [], "finish_reason": "stop"}]},
        {"choices": [{"message": {"role": "user"}, "finish_reason": "stop"}]},
        response(42),
        response(calls={}),
        response(calls=[{}]),
        response(calls=[{**call("check_credit_data"), "id": ""}]),
        response(calls=[{**call("check_credit_data"), "type": "unknown"}]),
        response(calls=[{**call("check_credit_data"), "function": {"name": ""}}]),
        response(
            calls=[
                {
                    **call("check_credit_data"),
                    "function": {"name": "check_credit_data", "arguments": {}},
                }
            ]
        ),
        response(calls=[call("check_credit_data"), call("check_credit_data")]),
        {"choices": [{"message": {}, "finish_reason": None}]},
        {"choices": [{"message": {"role": "assistant"}, "finish_reason": "tool_calls"}]},
    ],
)
async def test_incompatible_model_response_is_explicit(body: dict) -> None:
    assistant, _ = scripted_assistant([body])
    try:
        with pytest.raises(AssistantError, match="несовместимый"):
            await assistant.reply(MAYAK, "Здравствуйте")
    finally:
        await assistant.close()


@pytest.mark.asyncio
async def test_session_owner_is_checked_before_any_inference() -> None:
    assistant, requests = scripted_assistant([response("Здравствуйте")])
    try:
        await assistant.reply(MAYAK, "Здравствуйте", "shared")
        with pytest.raises(PermissionError):
            await assistant.reply(ANNA, "Продолжить", "shared")
        with pytest.raises(PermissionError):
            assistant.reset("shared", ANNA)
        assert len(requests) == 1
        assert assistant.reset("shared", MAYAK)
    finally:
        await assistant.close()


def test_switching_urgency_keeps_one_consistent_choice() -> None:
    state = CreditRequest(not_urgent=True, requested_amount="800000.00")
    dated = merge_request(state, {"funds_needed_by": "2027-01-01"})
    assert dated.not_urgent is False
    relaxed = merge_request(dated, {"not_urgent": True})
    assert relaxed.funds_needed_by is None
    assert relaxed.requested_amount == "800000.00"
    assert state.not_urgent is True


@pytest.mark.asyncio
async def test_expired_sessions_and_capacity_are_bounded() -> None:
    assistant, _ = scripted_assistant([], max_sessions=1)
    try:
        state = assistant._session("old", MAYAK)
        with pytest.raises(AssistantError, match="лимит"):
            assistant._session("new", ANNA)
        state.last_used = 0
        assistant._session("new", ANNA)
        assert set(assistant.sessions) == {"new"}
    finally:
        await assistant.close()


@pytest.mark.asyncio
async def test_reset_does_not_race_with_active_turn() -> None:
    assistant, _ = scripted_assistant([])
    try:
        state = assistant._session("test", MAYAK)
        async with state.lock:
            with pytest.raises(AssistantError, match="Дождитесь"):
                assistant.reset("test", MAYAK)
    finally:
        await assistant.close()


@pytest.mark.asyncio
async def test_history_pruning_keeps_tool_exchange_together() -> None:
    assistant, _ = scripted_assistant([], history_turns=3)
    state = SessionState(MAYAK)
    state.turns = [
        [
            {"role": "user", "content": "older" * 3000},
            {"role": "assistant", "content": "", "tool_calls": [call("check_credit_data")]},
            {"role": "tool", "tool_call_id": "call_check_credit_data", "content": "{}"},
            {"role": "assistant", "content": "old answer"},
        ],
        [{"role": "user", "content": "recent"}, {"role": "assistant", "content": "recent answer"}],
    ]
    try:
        messages = assistant._messages(state, [{"role": "user", "content": "now"}], [])
        assert [message["content"] for message in messages[1:]] == [
            "recent",
            "recent answer",
            "now",
        ]
    finally:
        await assistant.close()


@pytest.mark.asyncio
async def test_long_business_description_still_allows_tool_result_and_reply() -> None:
    description = "Пекарня с доставкой хлеба. " * 40
    description = description[:1000]
    values = {**COMPLETE_REQUEST, "business_description": description}
    assistant, requests = scripted_assistant(
        [
            response(
                calls=[
                    call(
                        "check_credit_data",
                        values,
                    )
                ]
            ),
            response(calls=[call("get_credit_offers", values)]),
            response("Найдены демонстрационные предложения."),
        ]
    )
    try:
        message = (
            "Нужен кредит без залога: 800 тысяч рублей на оборудование, на 24 месяца, "
            "не срочно. Передай описание бизнеса целиком: " + description
        )
        reply = await assistant.reply(MAYAK, message, "long")
        assert reply.tool_calls == ["check_credit_data", "get_credit_offers"]
        assert assistant.sessions["long"].request.business_description == description
        result = json.loads(requests[-1]["messages"][-1]["content"])
        assert "current_request" not in result
        assert result["offers"][0]["annual_rate"] == 20
    finally:
        await assistant.close()


@pytest.mark.asyncio
async def test_timeout_includes_waiting_for_model_queue() -> None:
    assistant, requests = scripted_assistant([], timeout_seconds=0.02)
    try:
        async with assistant.inference_lock:
            with pytest.raises(AssistantError, match="время ожидания"):
                await assistant.reply(MAYAK, "Здравствуйте")
        assert requests == []
        assert not assistant.sessions[MAYAK].lock.locked()
    finally:
        await assistant.close()


@pytest.mark.asyncio
@pytest.mark.parametrize("token", ["", "incorrect-service-key"])
async def test_missing_or_wrong_mcp_key_does_not_reach_the_model(token: str) -> None:
    assistant, requests = scripted_assistant([], mcp_token=token)
    try:
        with pytest.raises(AssistantError, match="MCP"):
            await assistant.reply(MAYAK, "Подберите кредит")
        assert requests == []
    finally:
        await assistant.close()


@pytest.mark.asyncio
async def test_provider_key_and_chat_path_are_configurable() -> None:
    from assistance.config import Settings

    settings = Settings(
        _env_file=None, llm_api_key="provider-secret", llm_chat_path="/chat/completions"
    )
    assistant = Assistant(settings)
    try:
        assert assistant.client.headers["Authorization"] == "Bearer provider-secret"
        assert "provider-secret" not in repr(settings)
    finally:
        await assistant.close()

    seen: list[httpx.Request] = []

    def respond(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        return httpx.Response(
            200,
            json={
                "choices": [
                    {"message": {"role": "assistant", "content": "ok"}, "finish_reason": "stop"}
                ]
            },
        )

    client = httpx.AsyncClient(base_url="http://llm.test", transport=httpx.MockTransport(respond))
    custom = Assistant(settings, client)
    try:
        await custom._generate([{"role": "user", "content": "hi"}], [])
        assert seen[0].url.path == "/chat/completions"
    finally:
        await custom.close()


@pytest.mark.asyncio
async def test_no_key_means_no_authorization_header() -> None:
    from assistance.config import Settings

    assistant = Assistant(Settings(_env_file=None))
    try:
        assert "Authorization" not in assistant.client.headers
    finally:
        await assistant.close()
