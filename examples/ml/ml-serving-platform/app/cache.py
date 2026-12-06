"""Prediction cache in Redis.

Same model version + same input = same output, so repeated requests can skip
inference. The key contains the RESOLVED version number (never "production"), so
promoting a new version can never serve stale answers from the old one.
A cache must never break predictions: Redis errors are logged and ignored.
"""
import hashlib
import json
import logging
from typing import Any

import redis

log = logging.getLogger("ml_platform.cache")


def cache_key(model: str, version: int, instance: dict[str, Any]) -> str:
    canonical = json.dumps(instance, sort_keys=True, separators=(",", ":"))  # same dict -> same string
    return f"pred:{model}:{version}:{hashlib.sha256(canonical.encode()).hexdigest()}"


class PredictionCache:
    def __init__(self, client: redis.Redis | None, ttl_seconds: int):
        self.client = client  # None -> caching disabled
        self.ttl = ttl_seconds

    def get(self, key: str) -> dict | None:
        if self.client is None:
            return None
        try:
            raw = self.client.get(key)
        except redis.RedisError as exc:
            log.warning("cache get failed: %s", exc)
            return None
        return json.loads(raw) if raw else None

    def set(self, key: str, value: dict) -> None:
        if self.client is None:
            return
        try:
            self.client.set(key, json.dumps(value), ex=self.ttl)  # ex = expire after N seconds
        except redis.RedisError as exc:
            log.warning("cache set failed: %s", exc)

    def ping(self) -> bool | None:
        if self.client is None:
            return None
        try:
            return bool(self.client.ping())
        except redis.RedisError:
            return False
