"""A small in-memory, per-user sliding-window rate limiter.

Why: every chat message costs money (hosted LLMs) or GPU time (local LLMs), so one
user must not be able to send thousands of requests.
Limitation: the counters live in THIS process's memory. With several workers or
servers each one counts separately -> use Redis (e.g. INCR + EXPIRE) in production.
"""
import math
import threading
import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request, status

from app.security import CurrentUser


class SlidingWindowRateLimiter:
    def __init__(self, max_requests: int, window_seconds: float, clock=time.monotonic):
        self.max_requests = max_requests
        self.window = window_seconds
        self.clock = clock  # injectable so tests can fake the passage of time
        self.hits: dict[str, deque[float]] = defaultdict(deque)
        self.lock = threading.Lock()  # sync endpoints run in a thread pool -> protect shared state

    def check(self, key: str) -> float | None:
        """Record a hit. Return None if allowed, else the seconds to wait."""
        now = self.clock()
        with self.lock:
            hits = self.hits[key]
            while hits and hits[0] <= now - self.window:  # forget hits older than the window
                hits.popleft()
            if len(hits) >= self.max_requests:
                return hits[0] + self.window - now
            hits.append(now)
            return None


def enforce_rate_limit(request: Request, user: CurrentUser) -> None:
    limiter: SlidingWindowRateLimiter = request.app.state.rate_limiter
    retry_after = limiter.check(f"user:{user.id}")
    if retry_after is not None:
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Rate limit exceeded. Slow down.",
            headers={"Retry-After": str(math.ceil(retry_after))},
        )
