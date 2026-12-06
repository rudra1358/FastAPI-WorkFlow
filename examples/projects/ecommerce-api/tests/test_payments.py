from decimal import Decimal

from app.services.payments import to_minor_units
from tests.conftest import stock_of


def checkout(client, customer, product, quantity=1):
    client.post("/cart/items", json={"product_id": product["id"], "quantity": quantity}, headers=customer)
    return client.post("/orders", headers=customer).json()


def send(client, payments, event_type, intent_id, tamper=False):
    payload, signature = payments.build_event(event_type, intent_id)
    if tamper:
        signature = "0" * len(signature)
    return client.post("/payments/webhook", content=payload, headers={"X-Signature": signature})


def test_to_minor_units():
    assert to_minor_units(Decimal("148.98")) == 14898
    assert to_minor_units(Decimal("0.10")) == 10


def test_successful_payment_marks_order_paid(client, customer, catalog, payments):
    data = checkout(client, customer, catalog["Keyboard"])
    r = send(client, payments, "payment_intent.succeeded", data["payment"]["id"])
    assert r.status_code == 200
    assert r.json() == {"received": True, "order_id": data["order"]["id"], "status": "paid"}


def test_webhook_is_idempotent(client, customer, catalog, payments):
    data = checkout(client, customer, catalog["Keyboard"])
    intent = data["payment"]["id"]
    send(client, payments, "payment_intent.succeeded", intent)
    # Providers retry webhooks; a late "failed" after "succeeded" must not cancel the order.
    r = send(client, payments, "payment_intent.payment_failed", intent)
    assert r.json()["status"] == "paid"


def test_failed_payment_cancels_and_restocks(client, customer, catalog, payments):
    kb = catalog["Keyboard"]
    data = checkout(client, customer, kb, quantity=3)
    assert stock_of(kb["id"]) == 5
    r = send(client, payments, "payment_intent.payment_failed", data["payment"]["id"])
    assert r.json()["status"] == "cancelled"
    assert stock_of(kb["id"]) == 8


def test_bad_signature_rejected(client, customer, catalog, payments):
    data = checkout(client, customer, catalog["Keyboard"])
    r = send(client, payments, "payment_intent.succeeded", data["payment"]["id"], tamper=True)
    assert r.status_code == 400
    order = client.get(f"/orders/{data['order']['id']}", headers=customer).json()
    assert order["status"] == "pending_payment"


def test_unknown_intent_is_acknowledged(client, payments):
    r = send(client, payments, "payment_intent.succeeded", "pi_does_not_exist")
    assert r.json() == {"received": True, "order_id": None, "status": None}
