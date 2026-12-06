import os

os.environ["DATABASE_URL"] = "sqlite://"
os.environ["SECRET_KEY"] = "test-secret-key-that-is-long-enough-for-hs256"
os.environ["PAYMENT_WEBHOOK_SECRET"] = "whsec_test"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.core.database import Base, SessionLocal, engine  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Product, User  # noqa: E402
from app.services.payments import FakePaymentProvider  # noqa: E402


@pytest.fixture
def client():
    Base.metadata.create_all(bind=engine)
    with TestClient(app) as c:
        yield c
    Base.metadata.drop_all(bind=engine)


def _token(client, email, password):
    r = client.post("/auth/token", data={"username": email, "password": password})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


@pytest.fixture
def admin(client):
    with SessionLocal() as db:
        db.add(User(email="admin@shop.dev", full_name="Admin",
                    hashed_password=hash_password("admin-pass-123"), is_admin=True))
        db.commit()
    return _token(client, "admin@shop.dev", "admin-pass-123")


@pytest.fixture
def customer(client):
    r = client.post("/auth/register", json={"email": "ann@example.com", "full_name": "Ann", "password": "ann-pass-123"})
    assert r.status_code == 201
    return _token(client, "ann@example.com", "ann-pass-123")


@pytest.fixture
def other_customer(client):
    client.post("/auth/register", json={"email": "bob@example.com", "full_name": "Bob", "password": "bob-pass-123"})
    return _token(client, "bob@example.com", "bob-pass-123")


@pytest.fixture
def catalog(client, admin):
    """Two categories and four products, created through the admin API."""
    books = client.post("/admin/categories", json={"name": "Books"}, headers=admin).json()
    tech = client.post("/admin/categories", json={"name": "Electronics"}, headers=admin).json()
    specs = [
        ("Fluent Python", "29.99", 12, books["id"], ["python", "bestseller"]),
        ("Data-Intensive Apps", "39.50", 5, books["id"], ["databases"]),
        ("Keyboard", "89.00", 8, tech["id"], ["bestseller"]),
        ("USB-C Hub", "24.99", 0, tech["id"], []),
    ]
    products = {}
    for name, price, stock, cat, tags in specs:
        r = client.post("/admin/products", headers=admin, json={
            "name": name, "price": price, "stock": stock, "category_id": cat, "tags": tags})
        assert r.status_code == 201, r.text
        products[name] = r.json()
    return products


@pytest.fixture
def payments():
    return FakePaymentProvider("whsec_test")


def stock_of(product_id: int) -> int:
    with SessionLocal() as db:
        return db.get(Product, product_id).stock
