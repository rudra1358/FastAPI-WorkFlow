def test_register_returns_key_once_and_me_works(client):
    r = client.post("/auth/register", json={"username": "bob"})
    assert r.status_code == 201
    key = r.json()["api_key"]
    assert key.startswith("sk-chat-")
    me = client.get("/auth/me", headers={"X-API-Key": key})
    assert me.json()["username"] == "bob"


def test_duplicate_username_conflicts(client):
    client.post("/auth/register", json={"username": "bob"})
    assert client.post("/auth/register", json={"username": "bob"}).status_code == 409


def test_missing_and_wrong_keys_are_401(client):
    assert client.get("/conversations").status_code == 401
    r = client.get("/conversations", headers={"X-API-Key": "sk-chat-wrong"})
    assert r.status_code == 401
    assert r.json() == {"detail": "Invalid API key."}


def test_users_cannot_see_each_others_conversations(client, auth_headers, conversation_id):
    other = {"X-API-Key": client.post("/auth/register", json={"username": "mallory"}).json()["api_key"]}
    assert client.get(f"/conversations/{conversation_id}", headers=other).status_code == 404
    assert client.get("/conversations", headers=other).json() == []
