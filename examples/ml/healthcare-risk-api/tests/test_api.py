import pytest

from risk import DISCLAIMER

HIGH = {
    "patient_ref": "P-1", "age": 72, "sex": "male", "systolic_bp": 165, "diastolic_bp": 95,
    "total_cholesterol": 260, "hdl_cholesterol": 35, "resting_heart_rate": 85, "bmi": 32.0,
    "fasting_glucose": 160, "smoker": True, "diabetes": True, "physically_active": False,
}
LOW = {
    "patient_ref": "P-2", "age": 30, "sex": "female", "systolic_bp": 112, "diastolic_bp": 72,
    "total_cholesterol": 170, "hdl_cholesterol": 65, "resting_heart_rate": 62, "bmi": 22.0,
    "fasting_glucose": 85, "smoker": False, "diabetes": False, "physically_active": True,
}


def test_predict_requires_api_key(client):
    r = client.post("/predict", json=LOW)
    assert r.status_code == 401
    assert r.json() == {"detail": "Missing X-API-Key header"}


def test_wrong_api_key(client):
    r = client.post("/predict", json=LOW, headers={"X-API-Key": "hr_wrong"})
    assert r.status_code == 401
    assert r.json()["detail"] == "Invalid API key"


def test_prediction_with_disclaimer(client, make_user):
    headers = make_user("alice")
    high = client.post("/predict", json=HIGH, headers=headers).json()
    low = client.post("/predict", json=LOW, headers=headers).json()
    assert high["risk_category"] == "high"
    assert low["risk_category"] == "low"
    assert high["risk_probability"] > low["risk_probability"]
    assert high["disclaimer"] == DISCLAIMER
    assert "NOT a medical diagnosis" in high["disclaimer"]


@pytest.mark.parametrize("change, message", [
    ({"diastolic_bp": 170}, "less than or equal to 160"),
    ({"systolic_bp": 120, "diastolic_bp": 125}, "diastolic_bp must be lower than systolic_bp"),
    ({"total_cholesterol": 5.2}, "greater than or equal to 70"),   # mmol/L instead of mg/dL
    ({"age": 12}, "greater than or equal to 18"),
    ({"sex": "unknown"}, "Input should be 'female' or 'male'"),
])
def test_physiological_validation(client, make_user, change, message):
    r = client.post("/predict", json={**LOW, **change}, headers=make_user("bob"))
    assert r.status_code == 422
    assert message in r.json()["detail"][0]["msg"]


def test_history_is_private_per_user(client, make_user):
    alice, bob = make_user("alice"), make_user("bob")
    client.post("/predict", json=HIGH, headers=alice)
    client.post("/predict", json=LOW, headers=alice)
    client.post("/predict", json=LOW, headers=bob)

    alice_history = client.get("/me/predictions", headers=alice).json()
    bob_history = client.get("/me/predictions", headers=bob).json()
    assert alice_history["count"] == 2
    assert [i["patient_ref"] for i in alice_history["items"]] == ["P-2", "P-1"]
    assert bob_history["count"] == 1
    assert bob_history["disclaimer"] == DISCLAIMER


def test_key_is_stored_hashed(client, make_user):
    from sqlalchemy import select

    from app.database import User
    headers = make_user("carol")
    with client.app.state.session_factory() as db:
        user = db.scalar(select(User).where(User.username == "carol"))
    assert user.api_key_hash != headers["X-API-Key"]
    assert len(user.api_key_hash) == 64


def test_public_model_info(client):
    info = client.get("/model/info").json()
    assert info["disclaimer"] == DISCLAIMER
    assert info["data"].startswith("synthetic")
