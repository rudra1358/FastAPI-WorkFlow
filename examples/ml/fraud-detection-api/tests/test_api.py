import json

from app.logging_config import JsonFormatter

SAFE = {
    "transaction_id": "tx-safe", "amount": 25.5, "hour": 13,
    "distance_from_home_km": 3.2, "txn_count_last_24h": 2, "account_age_days": 1500,
    "is_foreign": False, "card_present": True, "merchant_category": "grocery",
}
RISKY = {
    "transaction_id": "tx-risky", "amount": 899.0, "hour": 3,
    "distance_from_home_km": 2400.0, "txn_count_last_24h": 7, "account_age_days": 20,
    "is_foreign": True, "card_present": False, "merchant_category": "electronics",
}


def test_safe_vs_risky(client):
    safe = client.post("/predict", json=SAFE).json()
    risky = client.post("/predict", json=RISKY).json()
    assert safe["is_fraud"] is False
    assert risky["is_fraud"] is True
    assert risky["fraud_probability"] > safe["fraud_probability"]
    assert 0 <= safe["fraud_probability"] <= 1


def test_threshold_comes_from_metadata(client, model_dir):
    meta = json.loads((model_dir / "metadata.json").read_text())
    assert client.get("/health").json()["threshold"] == meta["decision_threshold"]


def test_threshold_is_configurable(make_client):
    # Threshold 0 -> every transaction is flagged
    with make_client(FRAUD_THRESHOLD=0.0) as c:
        body = c.post("/predict", json=SAFE).json()
        assert body["threshold"] == 0.0
        assert body["is_fraud"] is True


def test_invalid_transaction(client):
    r = client.post("/predict", json={**SAFE, "hour": 24, "merchant_category": "casino"})
    assert r.status_code == 422
    fields = {e["loc"][-1] for e in r.json()["detail"]}
    assert fields == {"hour", "merchant_category"}


def test_predictions_are_stored_and_listed(client):
    client.post("/predict", json=SAFE)
    client.post("/predict", json=RISKY)
    history = client.get("/predictions").json()
    assert [p["transaction_id"] for p in history] == ["tx-risky", "tx-safe"]  # newest first
    only_fraud = client.get("/predictions", params={"only_fraud": True}).json()
    assert [p["transaction_id"] for p in only_fraud] == ["tx-risky"]


def test_monitoring_stats(client):
    for _ in range(3):
        client.post("/predict", json=SAFE)
    client.post("/predict", json=RISKY)
    stats = client.get("/monitoring/stats").json()
    assert stats["total_predictions"] == 4
    assert stats["fraud_predictions"] == 1
    assert stats["fraud_rate"] == 0.25
    assert sum(stats["probability_buckets"].values()) == 4
    assert stats["alerts"] == []  # fewer than 50 predictions -> no alert yet


def test_empty_stats(client):
    stats = client.get("/monitoring/stats").json()
    assert stats["total_predictions"] == 0
    assert stats["last_prediction_at"] is None


def test_prediction_is_logged_as_structured_json(client, caplog):
    client.post("/predict", json=RISKY)
    record = next(r for r in caplog.records if r.getMessage() == "prediction")
    # The same formatter the app uses turns the record into one JSON line
    line = json.loads(JsonFormatter().format(record))
    assert line["level"] == "INFO"
    assert line["transaction_id"] == "tx-risky"
    assert line["is_fraud"] is True
    assert "amount" not in line  # raw transaction details are not logged
