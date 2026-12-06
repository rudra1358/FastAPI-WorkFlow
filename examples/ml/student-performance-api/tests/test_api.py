VALID = {
    "study_hours_per_week": 15,
    "attendance_percent": 90,
    "previous_score": 70,
    "sleep_hours": 7.5,
    "tutoring_sessions_per_month": 2,
    "extracurricular": True,
}


def test_health(client):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok", "model_loaded": True}


def test_model_info_lists_features_in_training_order(client):
    info = client.get("/model/info").json()
    assert info["features"][0] == "study_hours_per_week"
    assert info["model_version"] == "test"
    assert "mae" in info["metrics_test"]


def test_predict_returns_score_in_range(client):
    r = client.post("/predict", json=VALID)
    assert r.status_code == 200
    body = r.json()
    assert 0 <= body["predicted_score"] <= 100
    assert body["model_version"] == "test"


def test_more_study_gives_higher_score(client):
    low = client.post("/predict", json={**VALID, "study_hours_per_week": 2}).json()
    high = client.post("/predict", json={**VALID, "study_hours_per_week": 28}).json()
    assert high["predicted_score"] > low["predicted_score"]


def test_extreme_input_is_clipped(client):
    best = {**VALID, "study_hours_per_week": 60, "previous_score": 100,
            "attendance_percent": 100, "tutoring_sessions_per_month": 30}
    body = client.post("/predict", json=best).json()
    assert body["predicted_score"] == 100
    assert body["was_clipped"] is True


def test_out_of_range_value_is_rejected(client):
    r = client.post("/predict", json={**VALID, "attendance_percent": 120})
    assert r.status_code == 422
    assert r.json()["detail"][0]["loc"] == ["body", "attendance_percent"]


def test_missing_field_is_rejected(client):
    data = {k: v for k, v in VALID.items() if k != "sleep_hours"}
    assert client.post("/predict", json=data).status_code == 422


def test_unknown_field_is_rejected(client):
    assert client.post("/predict", json={**VALID, "age": 20}).status_code == 422
