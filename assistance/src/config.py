from datetime import date, datetime, timedelta, timezone
from pathlib import Path

from pydantic import Field, HttpUrl, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


def business_today() -> date:
    """
    Return today's calendar date at the Moscow offset used by demo checks.

    The assistant and the mock share this date, so a phrase such as "not urgent"
    and a receipt window cannot disagree about which day is current.

    Returns:
        `date`: Current date at UTC+3
    """
    return datetime.now(timezone(timedelta(hours=3))).date()


class Settings(BaseSettings):
    """
    Read local settings without importing or downloading a model.

    Environment variables use the `ASSISTANCE_` prefix. Unknown variables are ignored.
    """

    model_config = SettingsConfigDict(env_prefix="ASSISTANCE_", env_file=".env", extra="ignore")

    llama_url: HttpUrl = HttpUrl("http://127.0.0.1:8080")
    mcp_url: HttpUrl = HttpUrl("http://127.0.0.1:8002/mcp")
    mcp_token: SecretStr = SecretStr("")
    mcp_token_file: Path | None = None
    mcp_host: str = "127.0.0.1"
    mcp_port: int = Field(default=8002, ge=1, le=65535)
    # Any OpenAI-compatible chat server works: set the URL, the key and the model name.
    llm_api_key: SecretStr = SecretStr("")
    llm_chat_path: str = Field(default="/v1/chat/completions", pattern=r"^/")
    model: str = "qwen3-4b"
    context_length: int = Field(default=8192, ge=4096)
    max_output_tokens: int = Field(default=768, ge=128, le=2048)
    timeout_seconds: float = Field(default=120, gt=0)
    max_tool_calls: int = Field(default=4, ge=1, le=8)
    history_turns: int = Field(default=3, ge=0, le=10)
    max_sessions: int = Field(default=100, ge=1)
    session_ttl_seconds: int = Field(default=1800, ge=60)
    host: str = "127.0.0.1"
    port: int = Field(default=8001, ge=1, le=65535)

    def get_mcp_token(self) -> str:
        """
        Read the explicit service key, or the configured shared file when it is empty.

        An empty string means neither source provides a key. A missing or unreadable
        file raises, so the caller can report the filesystem error.

        Returns:
            `str`: Service key with surrounding whitespace removed

        Raises:
            OSError: If the configured key file cannot be read
        """
        token = self.mcp_token.get_secret_value().strip()
        if token or self.mcp_token_file is None:
            return token
        return self.mcp_token_file.read_text(encoding="utf-8").strip()
