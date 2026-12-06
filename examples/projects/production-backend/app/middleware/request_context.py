"""Request-ID + access-log middleware (a "pure ASGI" middleware).

For every HTTP request it:
1. takes the caller's X-Request-ID header (or generates a new id),
2. stores it in a ContextVar so EVERY log line written during the request includes it,
3. adds X-Request-ID to the response (clients/support can quote it),
4. writes one structured access-log line with method, path, status and duration,
5. turns unexpected exceptions into a JSON 500 that also carries the request id.

Pure ASGI (instead of BaseHTTPMiddleware) wraps the whole request, including background
tasks, and does not buffer streaming responses.
"""

import json
import logging
import re
import time
import uuid

from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app.core.logging import request_id_var

logger = logging.getLogger("app.access")
_VALID_ID = re.compile(r"^[A-Za-z0-9._-]{1,64}$")  # never trust/echo arbitrary header content


class RequestContextMiddleware:
    def __init__(self, app: ASGIApp):
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":  # websockets / lifespan pass straight through
            await self.app(scope, receive, send)
            return

        incoming = dict(scope["headers"]).get(b"x-request-id", b"").decode("latin-1")
        request_id = incoming if _VALID_ID.match(incoming) else uuid.uuid4().hex
        request_id_var.set(request_id)
        start = time.perf_counter()
        status_code = 500
        response_started = False

        async def send_wrapper(message: Message) -> None:
            nonlocal status_code, response_started
            if message["type"] == "http.response.start":
                response_started = True
                status_code = message["status"]
                message["headers"] = [*message.get("headers", []), (b"x-request-id", request_id.encode())]
            await send(message)
            if message["type"] == "http.response.body" and not message.get("more_body", False):
                logger.info(
                    "request completed",
                    extra={
                        "method": scope["method"],
                        "path": scope["path"],
                        "status_code": status_code,
                        "duration_ms": round((time.perf_counter() - start) * 1000, 2),
                        "client_ip": scope["client"][0] if scope.get("client") else None,
                    },
                )

        try:
            await self.app(scope, receive, send_wrapper)
        except Exception:
            logger.exception("unhandled exception", extra={"path": scope["path"]})
            if response_started:  # too late to send a clean error response
                raise
            body = json.dumps({"detail": "Internal Server Error", "request_id": request_id}).encode()
            await send_wrapper(
                {
                    "type": "http.response.start",
                    "status": 500,
                    "headers": [
                        (b"content-type", b"application/json"),
                        (b"content-length", str(len(body)).encode()),
                    ],
                }
            )
            await send_wrapper({"type": "http.response.body", "body": body})
