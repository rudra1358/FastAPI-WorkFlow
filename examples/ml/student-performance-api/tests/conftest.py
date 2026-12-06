"""Tests are self-contained: they train a fresh model into a temporary folder."""
import pytest
from fastapi.testclient import TestClient

from train import train


@pytest.fixture(scope="session")
def model_dir(tmp_path_factory):
    out_root = tmp_path_factory.mktemp("models")
    return train(out_root=out_root, version="test", n_rows=400, verbose=False)


@pytest.fixture
def client(model_dir, monkeypatch):
    monkeypatch.setenv("MODEL_DIR", str(model_dir))  # read by Settings() in lifespan
    from app.main import app

    with TestClient(app) as c:  # "with" runs the lifespan (loads the model)
        yield c
