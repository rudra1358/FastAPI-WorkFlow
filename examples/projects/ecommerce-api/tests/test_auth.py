def test_register_login_me(client, customer):
    r = client.get("/users/me", headers=customer)
    assert r.status_code == 200
    assert r.json() == {"id": 1, "email": "ann@example.com", "full_name": "Ann", "is_admin": False}


def test_duplicate_email_409(client, customer):
    r = client.post("/auth/register", json={"email": "ann@example.com", "full_name": "Ann 2", "password": "another-pass"})
    assert r.status_code == 409
    assert r.json() == {"detail": "Email already registered"}


def test_wrong_password_401(client, customer):
    r = client.post("/auth/token", data={"username": "ann@example.com", "password": "wrong-pass"})
    assert r.status_code == 401
