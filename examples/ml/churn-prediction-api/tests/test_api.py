import pytest

from risk import risk_level

LOYAL = {
    "customer_id": "C-1", "tenure_months": 60, "monthly_charges": 45.0,
    "num_support_tickets": 0, "senior_citizen": False, "tech_support": True,
    "paperless_billing": False, "contract": "two_year",
    "payment_method": "bank_transfer", "internet_service": "dsl",
}
AT_RISK = {
    "customer_id": "C-2", "tenure_months": 2, "monthly_charges": 99.0,
    "num_support_tickets": 5, "senior_citizen": True, "tech_support": False,
    "paperless_billing": True, "contract": "month_to_month",
    "payment_method": "electronic_check", "internet_service": "fiber_optic",
}


@pytest.mark.parametrize("p, expected", [(0.0, "low"), (0.2999, "low"), (0.30, "medium"),
                                         (0.5999, "medium"), (0.60, "high"), (1.0, "high")])
def test_risk_level_boundaries(p, expected):
    assert risk_level(p) == expected


def test_loyal_vs_at_risk(client):
    loyal = client.post("/predict", json=LOYAL).json()
    risky = client.post("/predict", json=AT_RISK).json()
    assert loyal["risk_level"] == "low"
    assert risky["risk_level"] == "high"
    assert risky["recommended_action"] == "Call the customer with a retention offer"


def test_unknown_category_is_422(client):
    r = client.post("/predict", json={**LOYAL, "contract": "lifetime"})
    assert r.status_code == 422
    assert r.json()["detail"][0]["loc"] == ["body", "contract"]


def test_batch_and_history(client):
    r = client.post("/predict/batch", json={"customers": [LOYAL, AT_RISK]})
    assert [x["customer_id"] for x in r.json()] == ["C-1", "C-2"]
    client.post("/predict", json={**AT_RISK, "tech_support": True})  # second prediction for C-2
    history = client.get("/customers/C-2/predictions").json()
    assert len(history) == 2
    assert client.get("/customers/NOPE/predictions").status_code == 404
    high = client.get("/predictions", params={"risk": "high"}).json()
    assert all(p["risk_level"] == "high" for p in high)


def test_dashboard_counts_latest_prediction_per_customer(client):
    client.post("/predict", json=LOYAL)
    client.post("/predict", json=AT_RISK)
    client.post("/predict", json=AT_RISK)            # same customer again
    summary = client.get("/dashboard/summary").json()
    assert summary["total_predictions"] == 3
    assert summary["customers"] == 2
    assert summary["by_risk_level"] == {"low": 1, "medium": 0, "high": 1}
    assert summary["top_risk_customers"][0]["customer_id"] == "C-2"


def test_encoded_features_in_model_info(client):
    info = client.get("/model/info").json()
    assert "cat__contract_month_to_month" in info["encoded_features"]
    assert info["risk_thresholds"] == {"medium": 0.3, "high": 0.6}
