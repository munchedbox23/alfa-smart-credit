"""Exercise MCP authentication and client isolation over the real HTTP transport."""

import asyncio
import json
import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

import httpx
import pytest
from mcp import ClientSession
from mcp.client.streamable_http import streamable_http_client
from pydantic import SecretStr
from starlette.testclient import TestClient

from assistance.config import Settings
from assistance.mcp_server import create_app, ensure_mcp_token

TOKEN = "test-mcp-service-token"
MAYAK = "00000000-0000-4000-8000-000000000101"
ANNA = "00000000-0000-4000-8000-000000000103"
COMPLETE_REQUEST = {
    "need_purpose": "WORKING_CAPITAL",
    "requested_amount": "1200000.00",
    "requested_term_months": 24,
    "not_urgent": True,
}


@asynccontextmanager
async def connected_client(endpoint: tuple[str, str], user_id: str) -> AsyncIterator[ClientSession]:
    url, token = endpoint
    headers = {"Authorization": f"Bearer {token}", "X-User-ID": user_id}
    async with httpx.AsyncClient(headers=headers, timeout=15) as http_client:
        async with streamable_http_client(url, http_client=http_client) as (read, write, _):
            async with ClientSession(read, write) as session:
                await session.initialize()
                yield session


def test_factory_rejects_an_empty_service_token() -> None:
    settings = Settings(_env_file=None, mcp_token=SecretStr(""), mcp_token_file=None)
    ensure_mcp_token(settings)
    with pytest.raises(ValueError, match="ASSISTANCE_MCP_TOKEN"):
        create_app(settings)


def test_health_is_public_and_reveals_no_client_data() -> None:
    application = create_app(Settings(_env_file=None, mcp_token=SecretStr(TOKEN)))
    with TestClient(application) as client:
        response = client.get("/healthz")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
    assert MAYAK not in response.text
    assert "financials" not in response.text


@pytest.mark.parametrize("use_file", [False, True])
def test_container_host_can_initialize_mcp_when_listening_on_all_interfaces(
    tmp_path: Path, use_file: bool
) -> None:
    token_file = tmp_path / "token"
    token_file.write_text(TOKEN, encoding="utf-8")
    settings = Settings(
        _env_file=None,
        mcp_token=SecretStr("" if use_file else TOKEN),
        mcp_token_file=token_file if use_file else None,
        mcp_host="0.0.0.0",
        mcp_port=8002,
    )
    headers = {
        "Authorization": f"Bearer {TOKEN}",
        "X-User-ID": MAYAK,
        "Accept": "application/json, text/event-stream",
    }
    with TestClient(create_app(settings), base_url="http://mcp-tools:8002") as client:
        response = client.post(
            "/mcp",
            headers=headers,
            json={
                "jsonrpc": "2.0",
                "id": 1,
                "method": "initialize",
                "params": {
                    "protocolVersion": "2025-06-18",
                    "capabilities": {},
                    "clientInfo": {"name": "container-test", "version": "1.0"},
                },
            },
        )
    assert response.status_code == 200
    assert response.json()["result"]["serverInfo"]["name"] == "alfa-credit-tools"


def test_shared_key_is_created_once_without_output(
    tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    token_file = tmp_path / "shared" / "token"
    settings = Settings(_env_file=None, mcp_token=SecretStr(""), mcp_token_file=token_file)
    ensure_mcp_token(settings)
    first_key = settings.get_mcp_token()
    assert len(first_key) >= 32
    ensure_mcp_token(settings)
    assert settings.get_mcp_token() == first_key
    if os.name == "posix":
        assert token_file.stat().st_mode & 0o777 == 0o600
    captured = capsys.readouterr()
    assert captured.out == captured.err == ""


def test_explicit_key_does_not_create_a_shared_file(tmp_path: Path) -> None:
    token_file = tmp_path / "token"
    settings = Settings(_env_file=None, mcp_token=SecretStr(TOKEN), mcp_token_file=token_file)
    ensure_mcp_token(settings)
    assert not token_file.exists()


def test_empty_shared_file_is_rejected_without_replacing_it(tmp_path: Path) -> None:
    token_file = tmp_path / "token"
    token_file.write_text("", encoding="utf-8")
    settings = Settings(_env_file=None, mcp_token=SecretStr(""), mcp_token_file=token_file)
    ensure_mcp_token(settings)
    with pytest.raises(ValueError, match="ASSISTANCE_MCP_TOKEN_FILE"):
        create_app(settings)
    assert token_file.read_text(encoding="utf-8") == ""


def test_app_factory_does_not_create_a_missing_shared_file(tmp_path: Path) -> None:
    token_file = tmp_path / "token"
    settings = Settings(_env_file=None, mcp_token=SecretStr(""), mcp_token_file=token_file)
    with pytest.raises(FileNotFoundError):
        create_app(settings)
    assert not token_file.exists()


@pytest.mark.parametrize(
    "authorization,user_id,expected_status",
    [
        (None, MAYAK, 401),
        ("Bearer wrong-token", MAYAK, 401),
        (f"Bearer {TOKEN}", None, 403),
        (f"Bearer {TOKEN}", "", 403),
        (f"Bearer {TOKEN}", "unknown-user", 403),
    ],
)
def test_mcp_requires_service_authentication_and_a_known_client(
    authorization: str | None, user_id: str | None, expected_status: int
) -> None:
    headers = {}
    if authorization is not None:
        headers["Authorization"] = authorization
    if user_id is not None:
        headers["X-User-ID"] = user_id
    with TestClient(create_app(Settings(_env_file=None, mcp_token=SecretStr(TOKEN)))) as client:
        response = client.post("/mcp", headers=headers, json={})
    assert response.status_code == expected_status
    if expected_status == 401:
        assert response.headers["WWW-Authenticate"] == "Bearer"


async def test_http_tools_exclude_identity_from_the_model_schema(
    mcp_endpoint: tuple[str, str],
) -> None:
    async with connected_client(mcp_endpoint, MAYAK) as session:
        tools = (await session.list_tools()).tools
    assert {tool.name for tool in tools} == {"check_credit_data", "get_credit_offers"}
    for tool in tools:
        assert set(tool.inputSchema["properties"]) == {"request"}
        assert "user_id" not in json.dumps(tool.inputSchema)
        assert "ctx" not in tool.inputSchema["properties"]
        assert tool.annotations is not None
        assert tool.annotations.readOnlyHint is True


async def test_nested_identity_injection_is_rejected_by_the_real_mcp_tool(
    mcp_endpoint: tuple[str, str],
) -> None:
    async with connected_client(mcp_endpoint, MAYAK) as session:
        result = await session.call_tool(
            "check_credit_data", {"request": {**COMPLETE_REQUEST, "user_id": ANNA}}
        )
        following = await session.call_tool("check_credit_data", {"request": COMPLETE_REQUEST})
    assert result.isError is True
    assert following.isError is False
    assert following.structuredContent["known_data"]["company_name"] == "ООО «Пекарня Маяк»"


async def test_top_level_identity_cannot_switch_the_authenticated_client(
    mcp_endpoint: tuple[str, str],
) -> None:
    async with connected_client(mcp_endpoint, MAYAK) as session:
        result = await session.call_tool(
            "check_credit_data", {"request": COMPLETE_REQUEST, "user_id": ANNA}
        )
    assert result.isError is False
    assert result.structuredContent["status"] == "READY"
    assert result.structuredContent["known_data"]["company_name"] == "ООО «Пекарня Маяк»"


async def test_concurrent_clients_share_a_server_without_sharing_identity(
    mcp_endpoint: tuple[str, str],
) -> None:
    async def observe(user_id: str) -> dict[str, object]:
        async with connected_client(mcp_endpoint, user_id) as session:
            result = await session.call_tool("check_credit_data", {"request": COMPLETE_REQUEST})
            assert result.isError is False
            return result.structuredContent

    mayak, anna = await asyncio.gather(observe(MAYAK), observe(ANNA))
    assert mayak["status"] == "READY"
    assert mayak["known_data"]["financials"]["monthly_operating_expenses"] == "2000000.00"
    assert anna["status"] == "NEEDS_INFO"
    assert anna["known_data"]["company_name"] == "ИП Анна Смирнова"
    assert anna["missing_fields"] == ["monthly_operating_expenses"]


async def test_tools_use_current_request_data_without_persisting_client_overrides(
    mcp_endpoint: tuple[str, str],
) -> None:
    async with connected_client(mcp_endpoint, ANNA) as session:
        completed = await session.call_tool(
            "get_credit_offers",
            {"request": {**COMPLETE_REQUEST, "monthly_operating_expenses": "0.00"}},
        )
        unchanged = await session.call_tool("check_credit_data", {"request": COMPLETE_REQUEST})
    assert completed.isError is False
    assert completed.structuredContent["status"] == "OFFERS_FOUND"
    assert completed.structuredContent["source"] == "mock"
    assert completed.structuredContent["offers"]
    assert unchanged.structuredContent["status"] == "NEEDS_INFO"
    assert unchanged.structuredContent["missing_fields"] == ["monthly_operating_expenses"]
