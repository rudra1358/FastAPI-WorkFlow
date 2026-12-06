import pytest
from fastapi.testclient import TestClient

from train import train


@pytest.fixture(scope="session")
def model_dir(tmp_path_factory):
    # One smaller model for the whole test session (takes ~2 s)
    return train(out_root=tmp_path_factory.mktemp("models"), version="test",
                 n_rows=15_000, verbose=False)


@pytest.fixture
def make_client(model_dir, tmp_path, monkeypatch):
    """Factory so a test can choose settings (e.g. a threshold) before startup."""
    monkeypatch.setenv("MODEL_DIR", str(model_dir))
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{tmp_path / 'test.db'}")  # fresh DB per test
    monkeypatch.delenv("FRAUD_THRESHOLD", raising=False)

    def _make(**env):
        for key, value in env.items():
            monkeypatch.setenv(key, str(value))
        from app.main import app
        return TestClient(app)

    return _make


@pytest.fixture
def client(make_client):
    with make_client() as c:
        yield c
