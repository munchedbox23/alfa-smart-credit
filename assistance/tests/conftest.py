import os
import secrets
import socket
import subprocess
import sys
import time
from collections.abc import Iterator

import httpx
import pytest


@pytest.fixture(scope="session")
def mcp_endpoint(tmp_path_factory: pytest.TempPathFactory) -> Iterator[tuple[str, str]]:
    """Run the real HTTP MCP service once, with a random test-only key and port."""
    with socket.socket() as listener:
        listener.bind(("127.0.0.1", 0))
        port = listener.getsockname()[1]
    token = secrets.token_urlsafe(32)
    environment = os.environ | {
        "ASSISTANCE_MCP_TOKEN": token,
        "ASSISTANCE_MCP_HOST": "127.0.0.1",
        "ASSISTANCE_MCP_PORT": str(port),
    }
    directory = tmp_path_factory.mktemp("mcp-service")
    url = f"http://127.0.0.1:{port}"
    with (directory / "server.log").open("w", encoding="utf-8") as log:
        process = subprocess.Popen(
            [sys.executable, "-m", "assistance.mcp_server"],
            cwd=directory,
            env=environment,
            stdout=log,
            stderr=subprocess.STDOUT,
            creationflags=subprocess.CREATE_NO_WINDOW if sys.platform == "win32" else 0,
        )
        try:
            with httpx.Client(timeout=0.2, trust_env=False) as client:
                for _ in range(100):
                    if process.poll() is not None:
                        raise RuntimeError("MCP test service exited before startup")
                    try:
                        if client.get(url + "/healthz").status_code == 200:
                            break
                    except httpx.HTTPError:
                        pass  # The subprocess is still starting; the loop has a fixed deadline.
                    time.sleep(0.05)
                else:
                    raise RuntimeError("MCP test service did not become ready")
            yield url + "/mcp", token
        finally:
            process.terminate()
            try:
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait(timeout=5)


@pytest.fixture(autouse=True)
def configure_mcp(monkeypatch: pytest.MonkeyPatch, mcp_endpoint: tuple[str, str]) -> None:
    url, token = mcp_endpoint
    monkeypatch.setenv("ASSISTANCE_MCP_URL", url)
    monkeypatch.setenv("ASSISTANCE_MCP_TOKEN", token)
