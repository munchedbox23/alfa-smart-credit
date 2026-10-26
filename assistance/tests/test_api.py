import httpx
import pytest

from assistance.agent import Assistant
from assistance.api import create_app
from assistance.config import Settings

MAYAK = "00000000-0000-4000-8000-000000000101"


@pytest.mark.asyncio
@pytest.mark.parametrize("message", ["Здравствуйте", "Здравствуйте 👋"])
async def test_api_uses_same_agent_and_reports_mock_source(message: str) -> None:
    def respond(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "choices": [
                    {
                        "message": {"role": "assistant", "content": "Здравствуйте"},
                        "finish_reason": "stop",
                    }
                ]
            },
        )

    model = httpx.AsyncClient(base_url="http://llama.test", transport=httpx.MockTransport(respond))
    assistant = Assistant(Settings(_env_file=None), model)
    app = create_app(settings=assistant.settings, assistant=assistant)
    try:
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://test"
        ) as client:
            health = await client.get("/healthz")
            assert health.json()["llama_checked"] is False
            assert len((await client.get("/demo-clients")).json()["items"]) == 7
            reply = await client.post("/chat", json={"user_id": MAYAK, "message": message})
            assert reply.status_code == 200
            body = reply.json()
            assert body.pop("evidence") == {
                "versions": {
                    "assistant_model": "qwen3-4b",
                    "catalog": "demo-catalog-2026-10",
                    "rules": "mock-rules-1",
                },
                "facts": [],
                "reasons": [],
                "actions": [],
            }
            assert body == {
                "reply": "Здравствуйте",
                "session_id": MAYAK,
                "source": "mock",
                "tool_calls": [],
            }
            reset = await client.delete(f"/sessions/{MAYAK}", params={"user_id": MAYAK})
            assert reset.status_code == 204
            assert not assistant.sessions
    finally:
        await assistant.close()


@pytest.mark.parametrize("escaped_message", [r"\ud800", r"\udcd0"])
async def test_raw_json_surrogates_receive_a_controlled_error(escaped_message: str) -> None:
    def unexpected(request: httpx.Request) -> httpx.Response:
        pytest.fail("Invalid Unicode must not reach inference")

    model = httpx.AsyncClient(
        base_url="http://llama.test", transport=httpx.MockTransport(unexpected)
    )
    assistant = Assistant(Settings(_env_file=None), model)
    application = create_app(settings=assistant.settings, assistant=assistant)
    try:
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=application), base_url="http://test"
        ) as client:
            body = f'{{"user_id": "{MAYAK}", "message": "{escaped_message}"}}'
            result = await client.post(
                "/chat", content=body.encode("ascii"), headers={"Content-Type": "application/json"}
            )
            assert result.status_code == 422
            assert result.json()["detail"]
            assert assistant.sessions == {}
    finally:
        await assistant.close()


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "payload",
    [
        {"user_id": MAYAK, "message": " "},
        {"user_id": "unknown", "message": "Здравствуйте"},
        {"user_id": MAYAK, "message": "Здравствуйте", "role": "MANAGER"},
    ],
)
async def test_bad_api_input_never_calls_model(payload: dict) -> None:
    def unexpected(request: httpx.Request) -> httpx.Response:
        pytest.fail("Invalid input must not reach inference")

    model = httpx.AsyncClient(
        base_url="http://llama.test", transport=httpx.MockTransport(unexpected)
    )
    assistant = Assistant(Settings(_env_file=None), model)
    try:
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(
                app=create_app(settings=assistant.settings, assistant=assistant)
            ),
            base_url="http://test",
        ) as client:
            response = await client.post("/chat", json=payload)
            assert response.status_code == 422
    finally:
        await assistant.close()
