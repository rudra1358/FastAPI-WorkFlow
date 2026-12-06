import pytest
from fastapi.testclient import TestClient

from train import train


@pytest.fixture(scope="session")
def model_dir(tmp_path_factory):
    return train(out_root=tmp_path_factory.mktemp("models"), version="test",
                 n_rows=3000, verbose=False)


@pytest.fixture
def client(model_dir, tmp_path, monkeypatch):
    monkeypatch.setenv("MODEL_DIR", str(model_dir))
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{tmp_path / 'test.db'}")
    from app.main import app

    with TestClient(app) as c:
        yield c
