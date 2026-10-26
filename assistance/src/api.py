"""Internal HTTP API for the local credit assistant."""

import logging
from contextlib import asynccontextmanager
from dataclasses import asdict

import uvicorn
from fastapi import FastAPI, Query, Request, Response
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field

from assistance.agent import MAX_MESSAGE_LENGTH, Assistant, AssistantError
from assistance.config import Settings
from assistance.mock_services import get_client, list_clients
from assistance.schemas import constrained_string

Identifier = constrained_string(strip_whitespace=True, min_length=1, max_length=100)
Message = constrained_string(strip_whitespace=True, min_length=1, max_length=MAX_MESSAGE_LENGTH)
# Query() is a field marker, built once so the default argument is not a call.
USER_ID_QUERY = Query()


class ChatRequest(BaseModel):
    """Internal request from the trusted Go adapter, or a local demonstration client."""

    model_config = ConfigDict(extra="forbid")

    user_id: Identifier
    message: Message
    session_id: Identifier | None = None


class ChatResponse(BaseModel):
    """Assistant reply for one accepted chat turn. Bank and ML results stay mock."""

    reply: str
    session_id: str
    source: str = "mock"
    tool_calls: list[str] = Field(default_factory=list)
    evidence: dict | None = None


def create_app(settings: Settings | None = None, assistant: Assistant | None = None) -> FastAPI:
    """
    Build the internal HTTP API.

    Authentication remains the public Go API's job. The local mock API binds to
    loopback by default. A caller-supplied user id only selects a demo client.

    Returns:
        `FastAPI`: Application with health, demo clients, chat, and session reset
    """
    settings = settings or Settings()
    agent = assistant or Assistant(settings)

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        """
        Close the assistant HTTP pool when the application stops.

        Startup does nothing. The pool is the only resource this process owns.
        """
        yield
        await agent.close()

    app = FastAPI(title="Credit assistance (bank/ML mocks)", version="0.1.0", lifespan=lifespan)
    app.state.assistant = agent

    @app.exception_handler(AssistantError)
    async def unavailable(request: Request, error: AssistantError) -> JSONResponse:
        """
        Report a dependency failure the caller may retry.

        The model and MCP are outside this process. Their absence is not a bad request.

        Returns:
            `JSONResponse`: HTTP 503 with the public error text
        """
        return JSONResponse(status_code=503, content={"detail": str(error), "retryable": True})

    @app.exception_handler(PermissionError)
    async def forbidden(request: Request, error: PermissionError) -> JSONResponse:
        """
        Refuse a session that belongs to another demo client.

        Returns:
            `JSONResponse`: HTTP 403 with the public error text
        """
        return JSONResponse(status_code=403, content={"detail": str(error)})

    @app.exception_handler(ValueError)
    async def invalid_request(request: Request, error: ValueError) -> JSONResponse:
        """
        Report a message or demo identity this API will not process.

        Returns:
            `JSONResponse`: HTTP 422 with the public error text
        """
        return JSONResponse(status_code=422, content={"detail": str(error)})

    @app.get("/healthz")
    async def health() -> dict:
        """
        Report process liveness without calling the model or MCP.

        A successful response does not mean llama-server is up.

        Returns:
            `dict`: Status, mock source, configured model name, and unchecked flags
        """
        # Liveness does not imply that the separate model service is available.
        return {
            "status": "ok",
            "source": "mock",
            "model": settings.model,
            "llama_checked": False,
            "mcp_checked": False,
        }

    @app.get("/demo-clients")
    async def demo_clients() -> dict:
        """
        List the synthetic clients the CLI and this API can address.

        Returns:
            `dict`: Demo identities and the mock source tag
        """
        return {"items": list_clients(), "source": "mock"}

    @app.post("/chat", response_model=ChatResponse)
    async def chat(payload: ChatRequest) -> dict:
        """
        Send one message through the shared assistant.

        Returns:
            `dict`: Reply text, session id, mock source, tool names and evidence of the reply
        """
        result = await agent.reply(payload.user_id, payload.message, payload.session_id)
        return asdict(result)

    @app.delete("/sessions/{session_id}", status_code=204)
    async def reset(session_id: str, user_id: Identifier = USER_ID_QUERY) -> Response:
        """
        Delete one idle dialogue after checking that the demo user exists.

        An unknown user is a validation error. An active turn cannot be reset.

        Returns:
            `Response`: Empty HTTP 204 when the session is gone or was already absent

        Raises:
            ValueError: If `user_id` is not a known demo client
            PermissionError: If the dialogue belongs to another client
            AssistantError: If a reply is still running on that dialogue
        """
        get_client(user_id)
        agent.reset(session_id, user_id)
        return Response(status_code=204)

    return app


def main() -> None:
    """
    Start one API worker.

    Dialogues live in that process. More than one worker would split them.
    """
    settings = Settings()
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
    uvicorn.run("assistance.api:create_app", factory=True, host=settings.host, port=settings.port)


if __name__ == "__main__":
    main()
