import pytest
from fastapi.testclient import TestClient

from app.auth import create_user
from train import train


@pytest.fixture(scope="session")
def model_dir(tmp_path_factory):
    return train(out_root=tmp_path_factory.mktemp("models"), version="test",
                 n_rows=4000, verbose=False)


@pytest.fixture
def client(model_dir, tmp_path, monkeypatch):
    monkeypatch.setenv("MODEL_DIR", str(model_dir))
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{tmp_path / 'test.db'}")
    from app.main import app

    with TestClient(app) as c:
        yield c


@pytest.fixture
def make_user(client):
    """Create a user directly in the test database and return auth headers."""
    def _make(username: str) -> dict:
        with client.app.state.session_factory() as db:
            key = create_user(db, username)
        return {"X-API-Key": key}
    return _make
