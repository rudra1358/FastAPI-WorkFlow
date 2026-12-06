import json

import fakeredis
import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.core.logging import JsonFormatter
from app.main import create_app
from tests.conftest import make_settings


# --- health ----------------------------------------------------------------------
def test_liveness(client):
    assert client.get("/health/live").json() == {"status": "alive"}


def test_readiness_ok(client):
    r = client.get("/health/ready")
    assert r.status_code == 200
    assert r.json() == {"status": "ready", "checks": {"database": "ok", "redis": "ok"}}


def test_readiness_503_when_redis_down(make_client):
    server = fakeredis.FakeServer()
    server.connected = False  # simulate an unreachable Redis
    client = make_client(redis_client=fakeredis.FakeAsyncRedis(server=server))
    r = client.get("/health/ready")
    assert r.status_code == 503
    assert r.json()["checks"] == {"database": "ok", "redis": "error: ConnectionError"}


# --- rate limiting ---------------------------------------------------------------
def test_rate_limit_returns_429(make_client):
    client = make_client(rate_limit_requests=3)
    statuses = [client.get("/api/v1/items").status_code for _ in range(4)]
    assert statuses == [200, 200, 200, 429]
    r = client.get("/api/v1/items")
    assert r.json() == {"detail": "Rate limit exceeded. Try again later."}
    assert int(r.headers["retry-after"]) > 0
    assert r.headers["x-ratelimit-remaining"] == "0"


def test_rate_limit_headers_on_success(make_client):
    r = make_client(rate_limit_requests=5).get("/api/v1/items")
    assert (r.headers["x-ratelimit-limit"], r.headers["x-ratelimit-remaining"]) == ("5", "4")


def test_health_is_not_rate_limited(make_client):
    client = make_client(rate_limit_requests=1)
    assert all(client.get("/health/live").status_code == 200 for _ in range(5))


def test_rate_limiter_fails_open_when_redis_down(make_client):
    server = fakeredis.FakeServer()
    server.connected = False
    client = make_client(redis_client=fakeredis.FakeAsyncRedis(server=server))
    assert client.get("/api/v1/items").status_code == 200


# --- request id + structured logging --------------------------------------------
def test_request_id_generated_and_echoed(client):
    generated = client.get("/health/live").headers["x-request-id"]
    assert len(generated) == 32
    assert (
        client.get("/health/live", headers={"X-Request-ID": "abc-123"}).headers["x-request-id"] == "abc-123"
    )


def test_malicious_request_id_is_replaced(client):
    r = client.get("/health/live", headers={"X-Request-ID": "bad id with spaces"})
    assert r.headers["x-request-id"] != "bad id with spaces"


def test_access_log_is_json_with_request_id(client, caplog):
    client.post("/api/v1/items", json={"name": "Logged"}, headers={"X-Request-ID": "req-42"})
    # Format the captured records exactly like production does: one JSON object per line.
    lines = [json.loads(JsonFormatter().format(r)) for r in caplog.records]
    mine = [entry for entry in lines if entry["request_id"] == "req-42"]
    access = next(e for e in mine if e["message"] == "request completed")
    assert access["status_code"] == 201 and access["method"] == "POST" and "duration_ms" in access
    # The background task's log line carries the same request id.
    assert any(e["message"] == "item created event processed" for e in mine)


def test_unhandled_error_returns_json_500(client):
    @client.app.get("/boom")
    async def boom():
        raise RuntimeError("kaboom")

    r = client.get("/boom", headers={"X-Request-ID": "err-1"})
    assert r.status_code == 500
    assert r.json() == {"detail": "Internal Server Error", "request_id": "err-1"}


# --- configuration + docs --------------------------------------------------------
def test_production_rejects_unsafe_settings():
    with pytest.raises(ValidationError, match="SECRET_KEY must be set"):
        make_settings(app_env="production", database_url="postgresql+psycopg://u:p@db/app")
    with pytest.raises(ValidationError, match="Use PostgreSQL in production"):
        make_settings(app_env="production", secret_key="x" * 40)


def test_docs_and_openapi_metadata(client):
    schema = client.get("/openapi.json").json()
    assert [t["name"] for t in schema["tags"]] == ["items", "health"]
    assert schema["info"]["license"]["name"] == "MIT"
    assert client.get("/docs").status_code == 200


def test_docs_hidden_in_production():
    settings = make_settings(
        app_env="production", secret_key="x" * 40, database_url="postgresql+psycopg://u:p@localhost:1/app"
    )
    app = create_app(settings, redis=fakeredis.FakeAsyncRedis())
    client = TestClient(app)  # not entered as a context manager -> no lifespan, no DB connection
    assert client.get("/docs").status_code == 404
    assert client.get("/openapi.json").status_code == 404
