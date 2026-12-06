import pytest
from fastapi.testclient import TestClient

from app.main import app, get_model

GOOD = {
    "age": 45, "annual_income": 95000, "employment_type": "salaried", "employment_years": 15,
    "credit_score": 780, "loan_amount": 10000, "loan_term_months": 36, "loan_purpose": "car",
    "home_ownership": "own", "monthly_debt": 200, "previous_defaults": 0,
}
RISKY = {
    "age": 23, "annual_income": 18000, "employment_type": "unemployed", "employment_years": 0,
    "credit_score": 520, "loan_amount": 40000, "loan_term_months": 12, "loan_purpose": "business",
    "home_ownership": "rent", "monthly_debt": 900, "previous_defaults": 2,
}


def test_health(client):
    assert client.get("/health").json()["status"] == "ok"


def test_good_applicant_approved_risky_rejected(client):
    good = client.post("/predict", json=GOOD).json()
    risky = client.post("/predict", json=RISKY).json()
    assert good["approved"] is True
    assert risky["approved"] is False
    assert good["approval_probability"] > risky["approval_probability"]


def test_missing_optional_values_are_imputed(client):
    body = {**GOOD, "credit_score": None, "employment_years": None, "home_ownership": None}
    r = client.post("/predict", json=body)
    assert r.status_code == 200
    assert 0 <= r.json()["approval_probability"] <= 1


def test_messy_text_is_normalised(client):
    r = client.post("/predict", json={**GOOD, "employment_type": " Salaried "})
    assert r.status_code == 200


@pytest.mark.parametrize("change", [
    {"age": 15}, {"annual_income": -10}, {"credit_score": 900},
    {"loan_term_months": 30}, {"loan_purpose": "holiday"}, {"unknown_field": 1},
])
def test_invalid_input_returns_422(client, change):
    assert client.post("/predict", json={**GOOD, **change}).status_code == 422


def test_request_id_header(client):
    r = client.get("/health", headers={"X-Request-ID": "abc123"})
    assert r.headers["X-Request-ID"] == "abc123"


def test_unexpected_error_returns_clean_500(client):
    class BrokenModel:
        features = list(GOOD)
        threshold = 0.5
        version = "broken"
        metadata = {"training_approval_rate": 0.6}

        class pipeline:
            @staticmethod
            def predict_proba(X):
                raise ValueError("boom")

    app.dependency_overrides[get_model] = lambda: BrokenModel()
    try:
        with TestClient(app, raise_server_exceptions=False) as c:
            r = c.post("/predict", json=GOOD, headers={"X-Request-ID": "req-1"})
    finally:
        app.dependency_overrides.clear()
    assert r.status_code == 500
    assert r.json() == {"detail": "Internal error while processing the request",
                        "request_id": "req-1"}


def test_monitoring_metrics(client):
    client.post("/predict", json=GOOD)
    client.post("/predict", json=RISKY)
    client.post("/predict", json={**GOOD, "age": 5})  # 422, counted as a request only
    m = client.get("/monitoring/metrics").json()
    assert m["predictions"] == 2
    assert m["approval_rate"] == 0.5
    assert m["requests"] == 3  # the metrics call itself is counted after it responds
