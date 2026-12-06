import pytest
from fastapi.testclient import TestClient

import train
from app.config import get_settings


@pytest.fixture(scope="session")
def model_path(tmp_path_factory):
    path = tmp_path_factory.mktemp("artifacts") / "sentiment_model.joblib"
    train.train(path, verbose=False)  # tests train their own model: no committed binaries
    return path


@pytest.fixture
def client(model_path, monkeypatch):
    monkeypatch.setenv("MODEL_PATH", str(model_path))
    get_settings.cache_clear()
    from app.main import app

    with TestClient(app) as c:
        yield c
    get_settings.cache_clear()
