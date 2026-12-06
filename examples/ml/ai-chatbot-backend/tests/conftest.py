import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"  # async tests run on asyncio (not trio)


@pytest.fixture
def settings(tmp_path) -> Settings:
    # Every test gets its own SQLite file and the offline Echo provider: no network, no keys.
    return Settings(
        database_url=f"sqlite:///{tmp_path / 'test.db'}",
        llm_provider="echo",
        rate_limit_requests=5,
        rate_limit_window_seconds=60,
        max_history_messages=4,
    )


@pytest.fixture
def client(settings):
    with TestClient(create_app(settings)) as c:
        yield c


@pytest.fixture
def auth_headers(client) -> dict[str, str]:
    key = client.post("/auth/register", json={"username": "alice"}).json()["api_key"]
    return {"X-API-Key": key}


@pytest.fixture
def conversation_id(client, auth_headers) -> int:
    return client.post("/conversations", json={}, headers=auth_headers).json()["id"]


def parse_sse(text: str) -> list[tuple[str, str]]:
    """Split a Server-Sent Events body into (event, data) pairs."""
    events = []
    for block in text.strip().split("\n\n"):
        fields = dict(line.split(": ", 1) for line in block.splitlines())
        events.append((fields["event"], fields["data"]))
    return events
