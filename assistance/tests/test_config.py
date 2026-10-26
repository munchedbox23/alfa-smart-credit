from pathlib import Path

import pytest
from pydantic import SecretStr

from assistance.agent import Assistant, AssistantError
from assistance.config import Settings


def test_explicit_service_key_takes_priority_over_a_missing_file(tmp_path: Path) -> None:
    settings = Settings(
        _env_file=None,
        mcp_token=SecretStr("explicit-key"),
        mcp_token_file=tmp_path / "missing-token",
    )
    assert settings.get_mcp_token() == "explicit-key"
    assert not settings.mcp_token_file.exists()


def test_shared_key_is_read_without_exposing_it_in_settings(tmp_path: Path) -> None:
    token_file = tmp_path / "token"
    token_file.write_text("file-service-key\n", encoding="utf-8")
    settings = Settings(_env_file=None, mcp_token=SecretStr(""), mcp_token_file=token_file)
    assert settings.get_mcp_token() == "file-service-key"
    assert "file-service-key" not in repr(settings)
    assert "file-service-key" not in settings.model_dump_json()


def test_missing_key_file_reports_the_filesystem_error(tmp_path: Path) -> None:
    settings = Settings(
        _env_file=None, mcp_token=SecretStr(""), mcp_token_file=tmp_path / "missing-token"
    )
    with pytest.raises(FileNotFoundError):
        settings.get_mcp_token()


def test_no_key_sources_return_an_empty_key() -> None:
    settings = Settings(_env_file=None, mcp_token=SecretStr(""), mcp_token_file=None)
    assert settings.get_mcp_token() == ""


async def test_missing_key_file_becomes_a_clear_dependency_failure(tmp_path: Path) -> None:
    settings = Settings(
        _env_file=None, mcp_token=SecretStr(""), mcp_token_file=tmp_path / "missing-token"
    )
    assistant = Assistant(settings)
    try:
        with pytest.raises(AssistantError, match="llama-server или MCP"):
            await assistant.reply("00000000-0000-4000-8000-000000000101", "Здравствуйте")
        assert assistant.sessions["00000000-0000-4000-8000-000000000101"].turns == []
    finally:
        await assistant.close()
