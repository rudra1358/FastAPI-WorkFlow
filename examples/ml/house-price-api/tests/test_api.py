import pytest

HOUSE = {
    "area_sqft": 1850, "bedrooms": 3, "bathrooms": 2, "lot_size_sqft": 5000,
    "garage_spaces": 1, "condition": 4, "year_built": 1998,
    "year_renovated": 2015, "neighborhood": "suburb",
}


def test_predict_ok(client):
    r = client.post("/predict", json=HOUSE)
    assert r.status_code == 200
    body = r.json()
    assert body["predicted_price"] > 0
    assert body["model_version"] == "test"
    # house_age = REFERENCE_YEAR (2025) - 1998
    assert body["engineered_features"]["house_age"] == 27
    assert body["engineered_features"]["years_since_renovation"] == 10
    assert body["engineered_features"]["area_per_room"] == 370


def test_missing_renovation_year_is_allowed(client):
    house = {k: v for k, v in HOUSE.items() if k != "year_renovated"}
    body = client.post("/predict", json=house).json()
    assert body["engineered_features"]["years_since_renovation"] == 27


def test_bigger_house_and_better_area_cost_more(client):
    base = client.post("/predict", json=HOUSE).json()["predicted_price"]
    bigger = client.post("/predict", json={**HOUSE, "area_sqft": 3500}).json()["predicted_price"]
    waterfront = client.post("/predict", json={**HOUSE, "neighborhood": "waterfront"}).json()
    assert bigger > base
    assert waterfront["predicted_price"] > base


@pytest.mark.parametrize("change", [
    {"neighborhood": "moon"},          # not one of the Literal values
    {"bathrooms": 2.3},                # not a multiple of 0.5
    {"area_sqft": 50},                 # below minimum
    {"year_built": 2999},              # future
    {"year_renovated": 1990},          # before year_built (1998)
])
def test_invalid_input_returns_422(client, change):
    assert client.post("/predict", json={**HOUSE, **change}).status_code == 422


def test_batch(client):
    r = client.post("/predict/batch", json={"houses": [HOUSE, {**HOUSE, "area_sqft": 3000}]})
    assert r.status_code == 200
    preds = r.json()["predictions"]
    assert len(preds) == 2 and preds[1] > preds[0]


def test_batch_too_large(client):
    r = client.post("/predict/batch", json={"houses": [HOUSE] * 101})
    assert r.status_code == 413


def test_model_info(client):
    info = client.get("/model/info").json()
    assert "house_age" in info["engineered_features"]
    assert info["categories"]["neighborhood"] == ["downtown", "suburb", "rural", "waterfront"]
