import os

# Configure the app for tests BEFORE it is imported: in-memory SQLite + a test secret.
os.environ["DATABASE_URL"] = "sqlite://"
os.environ["SECRET_KEY"] = "test-secret-key-that-is-long-enough-for-hs256"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.database import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Role, User  # noqa: E402
from app.security import hash_password  # noqa: E402


@pytest.fixture
def client():
    Base.metadata.create_all(bind=engine)
    with TestClient(app) as c:
        yield c
    Base.metadata.drop_all(bind=engine)  # every test starts with an empty database


@pytest.fixture
def register(client):
    def _register(username="alice", email="alice@example.com", password="s3cret-pass"):
        r = client.post("/auth/register", json={"username": username, "email": email, "password": password})
        assert r.status_code == 201, r.text
        return r.json()

    return _register


@pytest.fixture
def login(client):
    def _login(username="alice", password="s3cret-pass"):
        # OAuth2PasswordRequestForm expects FORM data, not JSON -> data=, not json=
        r = client.post("/auth/token", data={"username": username, "password": password})
        assert r.status_code == 200, r.text
        return r.json()

    return _login


def auth_header(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def admin_token(client, login):
    with SessionLocal() as db:
        db.add(User(username="root", email="root@example.com",
                    hashed_password=hash_password("admin-pass-123"), role=Role.admin))
        db.commit()
    return login("root", "admin-pass-123")["access_token"]
