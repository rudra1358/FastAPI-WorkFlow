def create(client, name="Widget", description="A test widget"):
    r = client.post("/api/v1/items", json={"name": name, "description": description})
    assert r.status_code == 201, r.text
    return r.json()


def test_create_and_get_item(client):
    item = create(client)
    assert item["id"] == 1
    assert item["created_at"].endswith("Z")
    r = client.get(f"/api/v1/items/{item['id']}")
    assert r.status_code == 200
    assert r.json() == item


def test_duplicate_name_409(client):
    create(client)
    assert client.post("/api/v1/items", json={"name": "Widget"}).status_code == 409


def test_validation_422(client):
    assert client.post("/api/v1/items", json={"name": ""}).status_code == 422


def test_list_pagination(client):
    for i in range(3):
        create(client, name=f"Item {i}")
    page = client.get("/api/v1/items", params={"limit": 2, "offset": 1}).json()
    assert page["total"] == 3
    assert [i["name"] for i in page["items"]] == ["Item 1", "Item 2"]


def test_get_is_cached_in_redis(client, redis):
    item = create(client)
    first = client.get(f"/api/v1/items/{item['id']}")
    second = client.get(f"/api/v1/items/{item['id']}")
    assert first.headers["x-cache"] == "MISS"
    assert second.headers["x-cache"] == "HIT"
    assert second.json() == first.json()
    assert client.portal.call(redis.ttl, f"items:{item['id']}") > 0  # stored with a TTL


def test_delete_invalidates_cache(client, redis):
    item = create(client)
    client.get(f"/api/v1/items/{item['id']}")  # warm the cache
    assert client.delete(f"/api/v1/items/{item['id']}").status_code == 204
    assert client.portal.call(redis.exists, f"items:{item['id']}") == 0
    assert client.get(f"/api/v1/items/{item['id']}").status_code == 404


def test_background_task_updates_stats(client):
    create(client, name="A")
    create(client, name="B")
    # TestClient waits for background tasks to finish before returning the response.
    assert client.get("/api/v1/items/stats").json() == {"items_created": 2}
