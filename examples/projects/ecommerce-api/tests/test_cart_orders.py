from tests.conftest import stock_of


def add(client, headers, product, quantity):
    return client.post("/cart/items", json={"product_id": product["id"], "quantity": quantity}, headers=headers)


def test_cart_requires_login(client):
    assert client.get("/cart").status_code == 401


def test_cart_totals_use_decimal(client, customer, catalog):
    add(client, customer, catalog["Fluent Python"], 3)
    r = add(client, customer, catalog["Data-Intensive Apps"], 1)
    cart = r.json()
    assert cart["item_count"] == 4
    assert cart["items"][0]["line_total"] == "89.97"     # 3 x 29.99 exactly
    assert cart["total"] == "129.47"


def test_adding_same_product_increases_quantity(client, customer, catalog):
    add(client, customer, catalog["Keyboard"], 1)
    cart = add(client, customer, catalog["Keyboard"], 2).json()
    assert len(cart["items"]) == 1 and cart["items"][0]["quantity"] == 3


def test_cannot_add_more_than_stock(client, customer, catalog):
    r = add(client, customer, catalog["Data-Intensive Apps"], 6)
    assert r.status_code == 409
    assert r.json() == {"detail": "Only 5 of 'Data-Intensive Apps' in stock"}


def test_update_and_remove_cart_item(client, customer, catalog):
    p = catalog["Keyboard"]
    add(client, customer, p, 1)
    assert client.patch(f"/cart/items/{p['id']}", json={"quantity": 4}, headers=customer).json()["total"] == "356.00"
    assert client.delete(f"/cart/items/{p['id']}", headers=customer).json()["items"] == []


def test_checkout_empty_cart_400(client, customer):
    r = client.post("/orders", headers=customer)
    assert r.status_code == 400
    assert r.json() == {"detail": "Your cart is empty"}


def test_checkout_creates_order_and_payment_intent(client, customer, catalog):
    book, kb = catalog["Fluent Python"], catalog["Keyboard"]
    add(client, customer, book, 2)
    add(client, customer, kb, 1)

    r = client.post("/orders", headers=customer)
    assert r.status_code == 201
    body = r.json()
    order, payment = body["order"], body["payment"]
    assert order["status"] == "pending_payment"
    assert order["total"] == "148.98"                  # 2 x 29.99 + 89.00
    assert payment["amount"] == 14898                  # cents, like Stripe
    assert payment["id"] == order["payment_intent_id"]

    assert stock_of(book["id"]) == 10 and stock_of(kb["id"]) == 7   # stock reserved
    assert client.get("/cart", headers=customer).json()["items"] == []  # cart emptied


def test_checkout_is_all_or_nothing(client, admin, customer, catalog):
    book, apps = catalog["Fluent Python"], catalog["Data-Intensive Apps"]
    add(client, customer, book, 1)
    add(client, customer, apps, 5)
    # Someone else buys the stock meanwhile: admin lowers stock to 2.
    client.patch(f"/admin/products/{apps['id']}", json={"stock": 2}, headers=admin)

    r = client.post("/orders", headers=customer)
    assert r.status_code == 409
    assert r.json() == {"detail": "Not enough stock for 'Data-Intensive Apps'"}
    # The first line's stock decrement was rolled back, and the cart is intact.
    assert stock_of(book["id"]) == 12
    assert len(client.get("/cart", headers=customer).json()["items"]) == 2
    assert client.get("/orders", headers=customer).json()["total"] == 0


def test_order_history_and_ownership(client, customer, other_customer, catalog):
    add(client, customer, catalog["Keyboard"], 1)
    order_id = client.post("/orders", headers=customer).json()["order"]["id"]

    page = client.get("/orders", headers=customer).json()
    assert page["total"] == 1 and page["items"][0]["items"][0]["product_name"] == "Keyboard"
    assert client.get(f"/orders/{order_id}", headers=customer).status_code == 200
    assert client.get(f"/orders/{order_id}", headers=other_customer).status_code == 403
    assert client.get("/orders/999", headers=customer).status_code == 404


def test_order_keeps_price_snapshot(client, admin, customer, catalog):
    kb = catalog["Keyboard"]
    add(client, customer, kb, 1)
    order_id = client.post("/orders", headers=customer).json()["order"]["id"]
    client.patch(f"/admin/products/{kb['id']}", json={"price": "120.00"}, headers=admin)
    assert client.get(f"/orders/{order_id}", headers=customer).json()["total"] == "89.00"


def test_admin_sees_all_orders(client, admin, customer, other_customer, catalog):
    add(client, customer, catalog["Keyboard"], 1)
    add(client, other_customer, catalog["Keyboard"], 1)
    client.post("/orders", headers=customer)
    client.post("/orders", headers=other_customer)
    assert client.get("/admin/orders", headers=admin).json()["total"] == 2
    assert client.get("/admin/orders", headers=customer).status_code == 403
