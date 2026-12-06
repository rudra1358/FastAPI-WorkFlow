"""Fixed-window rate limiting backed by Redis.

Each client gets a counter per time window, e.g. key "ratelimit:203.0.113.7:29541780".
INCR is atomic in Redis, so it is correct even with many API processes/servers sharing
one Redis - which an in-memory dict could never be.
"""

import logging
import time

from fastapi import HTTPException, Request, Response, status
from redis.exceptions import RedisError

logger = logging.getLogger(__name__)


class RateLimiter:
    """Use as a dependency:  dependencies=[Depends(RateLimiter(limit=60, window=60))]"""

    def __init__(self, limit: int | None = None, window_seconds: int | None = None, scope: str = "global"):
        self.limit = limit
        self.window_seconds = window_seconds
        self.scope = scope

    async def __call__(self, request: Request, response: Response) -> None:
        settings = request.app.state.settings
        limit = self.limit or settings.rate_limit_requests
        window = self.window_seconds or settings.rate_limit_window_seconds

        client = request.client.host if request.client else "unknown"
        now = int(time.time())
        window_id = now // window
        key = f"ratelimit:{self.scope}:{client}:{window_id}"

        try:
            redis = request.app.state.redis
            async with redis.pipeline(transaction=True) as pipe:  # INCR + EXPIRE in one round trip
                pipe.incr(key)
                pipe.expire(key, window)
                count, _ = await pipe.execute()
        except RedisError:
            # "Fail open": if Redis is down we let traffic through rather than block everyone.
            logger.warning("rate limiter unavailable, allowing request")
            return

        remaining = max(0, limit - count)
        reset_in = window - (now % window)
        headers = {
            "X-RateLimit-Limit": str(limit),
            "X-RateLimit-Remaining": str(remaining),
            "X-RateLimit-Reset": str(reset_in),
        }
        if count > limit:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Rate limit exceeded. Try again later.",
                headers={**headers, "Retry-After": str(reset_in)},
            )
        response.headers.update(headers)
