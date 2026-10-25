"""Authenticated MCP service that exposes the two read-only credit tools."""

import hmac
import logging
import secrets

import uvicorn
from mcp.server.fastmcp import Context, FastMCP
from mcp.types import ToolAnnotations
from starlette.applications import Starlette
from starlette.datastructures import Headers
from starlette.requests import Request
from starlette.responses import JSONResponse
from starlette.types import ASGIApp, Receive, Scope, Send

from assistance.config import Settings
from assistance.mock_services import check_data, get_client, get_offers, load_products
from assistance.schemas import CreditRequest


class TrustedClientMiddleware:
    """
    Authenticate service traffic and bind a demo identity to each HTTP request.

    The bearer token authenticates the calling service. `X-User-ID` is accepted
    only after that check and is never taken from model-generated tool input.
    Lifespan messages pass through unchanged to the MCP session manager.
    """

    def __init__(self, app: ASGIApp, token: str) -> None:
        """
        Store the downstream app and the expected bearer token.

        The token is encoded once. Each request is compared with `hmac.compare_digest`.
        """
        self.app = app
        self.authorization = f"Bearer {token}".encode()

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        """
        Accept a tool call only with the service token and a known demo user.

        Lifespan and health are not tool calls. The session manager must see them
        unchanged. A failed check ends the request before the tool runs.
        """
        # Lifespan and health stay outside the tool check. The session manager must see them.
        if scope["type"] != "http" or scope["path"].rstrip("/") != "/mcp":
            await self.app(scope, receive, send)
            return

        headers = Headers(scope=scope)
        authorization = headers.get("authorization", "").encode("utf-8")
        if not hmac.compare_digest(authorization, self.authorization):
            response = JSONResponse(
                {"detail": "A valid MCP service bearer token is required"},
                status_code=401,
                headers={"WWW-Authenticate": "Bearer"},
            )
            await response(scope, receive, send)
            return

        user_id = headers.get("x-user-id", "")
        try:
            get_client(user_id)
        except ValueError:
            response = JSONResponse(
                {"detail": "A known demo X-User-ID is required"}, status_code=403
            )
            await response(scope, receive, send)
            return

        # Starlette copies scope["state"] onto request.state, which the tools read.
        scope.setdefault("state", {})["user_id"] = user_id
        await self.app(scope, receive, send)


def _trusted_user_id(ctx: Context) -> str:
    """
    Read the demo user bound by `TrustedClientMiddleware`.

    The model cannot supply this value. A missing request state means the tool
    was reached without the middleware.

    Returns:
        `str`: Demo user id stored on the HTTP request

    Raises:
        ValueError: If the authenticated request context is missing
    """
    request = ctx.request_context.request
    user_id = getattr(request.state, "user_id", None) if request is not None else None
    if not isinstance(user_id, str) or not user_id:
        raise ValueError("Authenticated MCP request context is missing")
    return user_id


# FastMCP publishes a tool description verbatim. These strings are the text the model
# already receives, including the indentation of the original docstrings.
CHECK_CREDIT_DATA_DESCRIPTION = (
    "Check known bank data and return missing credit request fields. Source: mock.\n"
    "\n"
    '    Money values are ruble strings with two decimal places, for example "800000.00".\n'
    "    Pass known fields only. Never invent missing values.\n"
    "    "
)
GET_CREDIT_OFFERS_DESCRIPTION = (
    "Get preliminary offers from the ML mock after collecting missing fields.\n"
    "\n"
    "    Returns NEEDS_INFO, OFFERS_FOUND or NO_MATCH. Does not create an application\n"
    "    or approve credit. Money is expressed as ruble strings with two decimal places.\n"
    "    "
)


def check_credit_data(request: CreditRequest, ctx: Context) -> dict[str, object]:
    """
    Check known bank data and return the credit fields that are still missing.

    The result is a mock. Money values are ruble strings with two decimal places,
    for example "800000.00". Pass known fields only. Never invent missing values.
    The published tool description is `CHECK_CREDIT_DATA_DESCRIPTION`.

    Returns:
        `dict[str, object]`: Mock status, missing fields, questions, and known data
    """
    return check_data(_trusted_user_id(ctx), request)


def get_credit_offers(request: CreditRequest, ctx: Context) -> dict[str, object]:
    """
    Return preliminary offers from the ML mock after the request is complete enough.

    The status is NEEDS_INFO, OFFERS_FOUND, or NO_MATCH. This does not create an
    application or approve credit. Money is a ruble string with two decimal places.
    The published tool description is `GET_CREDIT_OFFERS_DESCRIPTION`.

    Returns:
        `dict[str, object]`: Mock status, offers, and the limits of the demo result
    """
    return get_offers(_trusted_user_id(ctx), request)


def create_app(settings: Settings | None = None) -> Starlette:
    """
    Create an authenticated stateless HTTP MCP server at `/mcp`.

    Both tools are read-only. The offers tool description includes the demo catalog
    so the model can use real product ids.

    Returns:
        `Starlette`: MCP application with a public health route

    Raises:
        ValueError: If neither service-key source provides a non-empty key
    """
    settings = settings or Settings()
    token = settings.get_mcp_token()
    if not token:
        raise ValueError("Set ASSISTANCE_MCP_TOKEN or a non-empty ASSISTANCE_MCP_TOKEN_FILE")

    server = FastMCP(
        "alfa-credit-tools",
        host=settings.mcp_host,
        port=settings.mcp_port,
        stateless_http=True,
        json_response=True,
        streamable_http_path="/mcp",
    )
    annotations = ToolAnnotations(
        readOnlyHint=True, destructiveHint=False, idempotentHint=True, openWorldHint=False
    )
    server.add_tool(
        check_credit_data,
        description=CHECK_CREDIT_DATA_DESCRIPTION,
        annotations=annotations,
    )
    catalog = "\n".join(
        f"{product['product_id']}: {product['name']}" for product in load_products()
    )
    server.add_tool(
        get_credit_offers,
        description=f"{GET_CREDIT_OFFERS_DESCRIPTION}\nAvailable demo products:\n{catalog}",
        annotations=annotations,
    )

    @server.custom_route("/healthz", methods=["GET"])
    async def healthz(request: Request) -> JSONResponse:
        """
        Report that the MCP process is accepting HTTP.

        This route does not check the model or the demo fixtures.

        Returns:
            `JSONResponse`: `{"status": "ok"}`
        """
        return JSONResponse({"status": "ok"})

    application = server.streamable_http_app()
    application.add_middleware(TrustedClientMiddleware, token=token)
    return application


def ensure_mcp_token(settings: Settings) -> None:
    """
    Create a private shared key once when file authentication is configured.

    An explicit token or a missing file path leaves the disk untouched. An empty
    existing file is not replaced.
    """
    token_file = settings.mcp_token_file
    if settings.mcp_token.get_secret_value().strip() or token_file is None:
        return
    token_file.parent.mkdir(parents=True, exist_ok=True)
    try:
        # "x" creates the file only when it is absent, so two processes keep the first key.
        with token_file.open("x", encoding="utf-8") as stream:
            token_file.chmod(0o600)
            stream.write(secrets.token_urlsafe(32) + "\n")
    except FileExistsError:
        return


def main() -> None:
    """
    Run the local MCP HTTP service from environment configuration.

    The shared key file is created first when that is the configured source.
    """
    logging.basicConfig(level=logging.WARNING)
    settings = Settings()
    ensure_mcp_token(settings)
    uvicorn.run(create_app(settings), host=settings.mcp_host, port=settings.mcp_port)


if __name__ == "__main__":
    main()
