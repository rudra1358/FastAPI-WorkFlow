"""Cache-aside helpers: look in Redis first, otherwise compute and store with a TTL."""

import json
import logging
from typing import Any

from redis.asyncio import Redis
from redis.exceptions import RedisError

logger = logging.getLogger(__name__)


async def cache_get(redis: Redis, key: str) -> Any | None:
    try:
        raw = await redis.get(key)
    except RedisError:
        # A cache must never take the API down: treat errors as a miss.
        logger.warning("cache read failed", extra={"cache_key": key})
        return None
    return json.loads(raw) if raw is not None else None


async def cache_set(redis: Redis, key: str, value: Any, ttl_seconds: int) -> None:
    try:
        await redis.set(key, json.dumps(value, default=str), ex=ttl_seconds)
    except RedisError:
        logger.warning("cache write failed", extra={"cache_key": key})


async def cache_delete(redis: Redis, *keys: str) -> None:
    try:
        await redis.delete(*keys)
    except RedisError:
        logger.warning("cache delete failed", extra={"cache_keys": keys})
