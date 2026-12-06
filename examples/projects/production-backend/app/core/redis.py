"""Redis client (redis-py asyncio). One connection pool per process, created in the lifespan."""

from typing import Annotated

from fastapi import Depends, Request
from redis.asyncio import Redis


def create_redis(url: str) -> Redis:
    # decode_responses=True -> we get str instead of bytes back.
    return Redis.from_url(url, decode_responses=True, socket_connect_timeout=2, socket_timeout=2)


def get_redis(request: Request) -> Redis:
    return request.app.state.redis


RedisDep = Annotated[Redis, Depends(get_redis)]
