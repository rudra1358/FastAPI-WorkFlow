"""Every test gets a brand-new app from the factory: in-memory SQLite + fakeredis.

No PostgreSQL or Redis server is needed to run the suite. fakeredis implements the
Redis commands in memory and speaks the same redis-py asyncio API as the real client.
"""

import fakeredis
import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app


def make_settings(**overrides) -> Settings:
    values = {
        "app_env": "test",
        "database_url": "sqlite+aiosqlite://",
        "redis_url": "redis://unused",
        "log_json": True,
        "rate_limit_requests": 100,
        "rate_limit_window_seconds": 60,
        "_env_file": None,  # ignore any .env files on the developer's machine
    }
    values.update(overrides)
    return Settings(**values)


@pytest.fixture
def redis():
    return fakeredis.FakeAsyncRedis(decode_responses=True)


@pytest.fixture
def make_client(redis):
    """Factory fixture: make_client(rate_limit_requests=3) builds a client with custom settings."""
    clients = []

    def _make(redis_client=None, **overrides) -> TestClient:
        app = create_app(make_settings(**overrides), redis=redis_client or redis)
        client = TestClient(app)
        client.__enter__()  # runs the lifespan (engine, tables, redis)
        clients.append(client)
        return client

    yield _make
    for c in clients:
        c.__exit__(None, None, None)


@pytest.fixture
def client(make_client):
    return make_client()
