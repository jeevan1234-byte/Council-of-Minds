"""ASGI middleware for request ids and rate limiting."""

from __future__ import annotations

import math
import re
import uuid

from fastapi.responses import JSONResponse
from starlette.datastructures import MutableHeaders
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app.core.config import Settings
from app.core.errors import error_payload
from app.core.rate_limit import SlidingWindowRateLimiter

_REQUEST_ID = re.compile(r"^[A-Za-z0-9._-]{1,128}$")


class RequestIDMiddleware:
    """Attach ``X-Request-ID`` to every HTTP response.

    A client-supplied id is reused when it is safe (letters, digits, dot,
    underscore, dash), otherwise a new one is generated. The id is also stored
    on ``request.state`` so handlers and logs can reference it.
    """

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        request_id = ""
        for name, value in scope.get("headers", []):
            if name == b"x-request-id":
                candidate = value.decode("latin-1").strip()
                if _REQUEST_ID.fullmatch(candidate):
                    request_id = candidate
                break
        if not request_id:
            request_id = uuid.uuid4().hex

        scope.setdefault("state", {})["request_id"] = request_id

        async def send_with_request_id(message: Message) -> None:
            if message["type"] == "http.response.start":
                MutableHeaders(scope=message)["X-Request-ID"] = request_id
            await send(message)

        await self.app(scope, receive, send_with_request_id)


class RateLimitMiddleware:
    """Sliding-window rate limit per client IP.

    ``POST .../debate`` gets the stricter bucket because every call runs the
    AI council; all other routes share the general bucket.
    """

    def __init__(self, app: ASGIApp, settings: Settings) -> None:
        self.app = app
        self.settings = settings
        self.limiter = SlidingWindowRateLimiter()

    def _bucket(self, scope: Scope) -> tuple[str, int]:
        path = scope.get("path", "").rstrip("/")
        if scope.get("method") == "POST" and path.endswith("/debate"):
            return "debate", self.settings.rate_limit_debate_requests
        return "default", self.settings.rate_limit_requests

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http" or not self.settings.rate_limit_enabled:
            await self.app(scope, receive, send)
            return

        client = scope.get("client")
        client_ip = client[0] if client else "unknown"
        bucket, limit = self._bucket(scope)
        result = self.limiter.hit(
            f"{client_ip}:{bucket}",
            limit,
            self.settings.rate_limit_window_seconds,
        )

        if not result.allowed:
            retry_after = max(1, math.ceil(result.retry_after))
            response = JSONResponse(
                status_code=429,
                content=error_payload(
                    "rate_limited",
                    "Too many requests. Please wait a moment and try again.",
                    {"retry_after_seconds": retry_after},
                ),
                headers={"Retry-After": str(retry_after)},
            )
            await response(scope, receive, send)
            return

        async def send_with_limits(message: Message) -> None:
            if message["type"] == "http.response.start":
                headers = MutableHeaders(scope=message)
                headers["X-RateLimit-Limit"] = str(limit)
                headers["X-RateLimit-Remaining"] = str(result.remaining)
            await send(message)

        await self.app(scope, receive, send_with_limits)
