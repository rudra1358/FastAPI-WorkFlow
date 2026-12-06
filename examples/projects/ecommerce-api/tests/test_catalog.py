def test_admin_creates_product_with_tags_and_category(catalog):
    p = catalog["Fluent Python"]
    assert p["price"] == "29.99"          # Decimal is serialized as a string: no float rounding
    assert p["category"]["slug"] == "books"
    assert p["tags"] == ["bestseller", "python"]


def test_customer_cannot_create_products(client, customer):
    r = client.post("/admin/products", json={"name": "Hack", "price": "1.00"}, headers=customer)
    assert r.status_code == 403


def test_anonymous_cannot_create_products(client):
    assert client.post("/admin/products", json={"name": "Hack", "price": "1.00"}).status_code == 401


def test_price_validation(client, admin):
    for bad in ("0", "-5", "10.999"):
        r = client.post("/admin/products", json={"name": "X", "price": bad}, headers=admin)
        assert r.status_code == 422, bad


def test_duplicate_category_409(client, admin, catalog):
    assert client.post("/admin/categories", json={"name": "books"}, headers=admin).status_code == 409


def test_pagination_returns_total(client, catalog):
    page = client.get("/products", params={"limit": 2, "offset": 0, "sort": "name"}).json()
    assert page["total"] == 4
    assert [p["name"] for p in page["items"]] == ["Data-Intensive Apps", "Fluent Python"]
    page2 = client.get("/products", params={"limit": 2, "offset": 2, "sort": "name"}).json()
    assert [p["name"] for p in page2["items"]] == ["Keyboard", "USB-C Hub"]


def test_filters_and_sorting(client, catalog):
    def names(**params):
        return [p["name"] for p in client.get("/products", params=params).json()["items"]]

    assert names(category="books", sort="price") == ["Fluent Python", "Data-Intensive Apps"]
    assert names(tag="bestseller", sort="-price") == ["Keyboard", "Fluent Python"]
    assert names(min_price="25", max_price="40", sort="price") == ["Fluent Python", "Data-Intensive Apps"]
    assert names(in_stock=True, sort="name") == ["Data-Intensive Apps", "Fluent Python", "Keyboard"]
    assert names(q="python") == ["Fluent Python"]


def test_invalid_sort_is_422(client):
    assert client.get("/products", params={"sort": "cheapest"}).status_code == 422


def test_deactivated_product_is_hidden(client, admin, catalog):
    pid = catalog["Keyboard"]["id"]
    r = client.patch(f"/admin/products/{pid}", json={"is_active": False}, headers=admin)
    assert r.status_code == 200
    assert client.get(f"/products/{pid}").status_code == 404
    assert client.get("/products").json()["total"] == 3
    assert client.get("/admin/products", headers=admin).json()["total"] == 4


def test_update_product_price_and_tags(client, admin, catalog):
    pid = catalog["USB-C Hub"]["id"]
    r = client.patch(f"/admin/products/{pid}", json={"price": "19.90", "stock": 10, "tags": ["Sale"]}, headers=admin)
    body = r.json()
    assert (body["price"], body["stock"], body["tags"]) == ("19.90", 10, ["sale"])


def test_datetimes_are_always_utc(client, catalog):
    created = catalog["Keyboard"]["created_at"]
    fetched = client.get(f"/products/{catalog['Keyboard']['id']}").json()["created_at"]
    assert created.endswith("Z") and fetched == created
