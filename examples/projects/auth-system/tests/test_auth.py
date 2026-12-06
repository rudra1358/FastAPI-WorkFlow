from datetime import timedelta

from app.security import create_token, hash_password, verify_password
from tests.conftest import auth_header


def test_password_hashing():
    hashed = hash_password("s3cret-pass")
    assert hashed.startswith("$argon2id$")
    assert hashed != "s3cret-pass"
    assert verify_password("s3cret-pass", hashed)
    assert not verify_password("wrong", hashed)


def test_register(register):
    user = register()
    assert user["username"] == "alice"
    assert user["role"] == "user"
    assert "password" not in user and "hashed_password" not in user


def test_register_duplicate_returns_409(client, register):
    register()
    r = client.post("/auth/register", json={"username": "alice", "email": "other@example.com", "password": "s3cret-pass"})
    assert r.status_code == 409


def test_register_validation(client):
    r = client.post("/auth/register", json={"username": "al", "email": "not-an-email", "password": "short"})
    assert r.status_code == 422
    fields = {err["loc"][-1] for err in r.json()["detail"]}
    assert fields == {"username", "email", "password"}


def test_login_returns_tokens(register, login):
    register()
    tokens = login()
    assert tokens["token_type"] == "bearer"
    assert tokens["access_token"] and tokens["refresh_token"]


def test_login_wrong_password_401(client, register):
    register()
    r = client.post("/auth/token", data={"username": "alice", "password": "nope-nope"})
    assert r.status_code == 401
    assert r.headers["www-authenticate"] == "Bearer"


def test_login_unknown_user_401(client):
    r = client.post("/auth/token", data={"username": "ghost", "password": "whatever1"})
    assert r.status_code == 401


def test_me_requires_token(client):
    r = client.get("/users/me")
    assert r.status_code == 401
    assert r.json() == {"detail": "Not authenticated"}


def test_me_with_token(client, register, login):
    register()
    token = login()["access_token"]
    r = client.get("/users/me", headers=auth_header(token))
    assert r.status_code == 200
    assert r.json()["username"] == "alice"


def test_garbage_token_401(client):
    r = client.get("/users/me", headers=auth_header("not.a.jwt"))
    assert r.status_code == 401
    assert r.json() == {"detail": "Could not validate credentials"}


def test_expired_token_401(client, register):
    user = register()
    expired = create_token(str(user["id"]), "access", timedelta(minutes=-1))
    assert client.get("/users/me", headers=auth_header(expired)).status_code == 401


def test_refresh_token_cannot_be_used_as_access_token(client, register, login):
    register()
    refresh = login()["refresh_token"]
    assert client.get("/users/me", headers=auth_header(refresh)).status_code == 401


def test_refresh_flow(client, register, login):
    register()
    tokens = login()
    r = client.post("/auth/refresh", json={"refresh_token": tokens["refresh_token"]})
    assert r.status_code == 200
    new_access = r.json()["access_token"]
    assert client.get("/users/me", headers=auth_header(new_access)).status_code == 200


def test_refresh_with_access_token_rejected(client, register, login):
    register()
    access = login()["access_token"]
    r = client.post("/auth/refresh", json={"refresh_token": access})
    assert r.status_code == 401


def test_normal_user_forbidden_from_admin_endpoint(client, register, login):
    register()
    token = login()["access_token"]
    r = client.get("/admin/users", headers=auth_header(token))
    assert r.status_code == 403
    assert r.json() == {"detail": "Admin privileges required"}


def test_admin_can_list_and_promote(client, register, admin_token):
    alice = register()
    r = client.get("/admin/users", headers=auth_header(admin_token))
    assert r.status_code == 200
    assert [u["username"] for u in r.json()] == ["root", "alice"]

    r = client.patch(f"/admin/users/{alice['id']}/role", json={"role": "admin"}, headers=auth_header(admin_token))
    assert r.status_code == 200
    assert r.json()["role"] == "admin"
