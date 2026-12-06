import fakeredis
import pytest
from fastapi.testclient import TestClient

import train_models
from app.config import Settings
from app.main import create_app

ADMIN = {"X-API-Key": "test-admin-key"}
SETOSA = {"sepal_length": 5.1, "sepal_width": 3.5, "petal_length": 1.4, "petal_width": 0.2}
VIRGINICA = {"sepal_length": 6.9, "sepal_width": 3.1, "petal_length": 5.4, "petal_width": 2.1}


@pytest.fixture(scope="session")
def trained_models(tmp_path_factory):
    models_dir = tmp_path_factory.mktemp("trained")
    train_models.main(models_dir)  # train once per test session (takes ~1 s)
    return models_dir


@pytest.fixture
def models_dir(trained_models, tmp_path):
    # Each test gets its own copy, so uploads in one test don't leak into another.
    import shutil

    target = tmp_path / "models"
    shutil.copytree(trained_models, target)
    return target


@pytest.fixture
def redis_client():
    return fakeredis.FakeRedis()  # behaves like Redis, lives in memory


@pytest.fixture
def client(models_dir, tmp_path, redis_client):
    settings = Settings(
        admin_api_key="test-admin-key",
        database_url=f"sqlite:///{tmp_path / 'platform.db'}",  # PostgreSQL in production
        models_dir=models_dir,
        max_batch_size=10,
    )
    with TestClient(create_app(settings, redis_client=redis_client)) as c:
        yield c


@pytest.fixture
def client_headers(client) -> dict[str, str]:
    key = client.post("/admin/api-keys", json={"name": "web-app", "role": "client"}, headers=ADMIN).json()["api_key"]
    return {"X-API-Key": key}
