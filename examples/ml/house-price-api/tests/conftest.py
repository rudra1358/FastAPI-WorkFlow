import pytest
from fastapi.testclient import TestClient

from train import train


@pytest.fixture(scope="session")
def model_dir(tmp_path_factory):
    # Train a small model once per test session, in a temp folder.
    return train(out_root=tmp_path_factory.mktemp("models"), version="test",
                 n_rows=600, verbose=False)


@pytest.fixture
def client(model_dir, monkeypatch):
    monkeypatch.setenv("MODEL_DIR", str(model_dir))
    from app.main import app

    with TestClient(app) as c:
        yield c
