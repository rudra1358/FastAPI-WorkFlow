import pytest

from app.dynamic_schema import build_input_model
from app.schemas import FeatureSpec
from tests.conftest import SETOSA, VIRGINICA

IRIS = "/models/iris-classifier/versions/production/predict"


def test_classification_prediction_with_probabilities(client, client_headers):
    r = client.post(IRIS, json={"instances": [SETOSA, VIRGINICA]}, headers=client_headers)
    assert r.status_code == 200
    body = r.json()
    assert body["model"] == "iris-classifier" and body["version"] == 1
    assert [p["prediction"] for p in body["predictions"]] == ["setosa", "virginica"]
    assert sum(body["predictions"][0]["probabilities"].values()) == pytest.approx(1, abs=1e-3)


def test_regression_prediction(client, client_headers):
    patient = {"age": 50, "sex": 1, "bmi": 32.1, "bp": 101, "s1": 157, "s2": 93.2, "s3": 38, "s4": 4, "s5": 4.86, "s6": 87}
    r = client.post("/models/diabetes-regressor/versions/1/predict", json={"instances": [patient]}, headers=client_headers)
    pred = r.json()["predictions"][0]
    assert isinstance(pred["prediction"], float) and pred["probabilities"] is None


@pytest.mark.parametrize(
    ("instance", "error_type", "loc"),
    [
        ({k: v for k, v in SETOSA.items() if k != "petal_width"}, "missing", "petal_width"),
        ({**SETOSA, "petal_width": -1}, "greater_than_equal", "petal_width"),
        ({**SETOSA, "petal_width": "wide"}, "float_parsing", "petal_width"),
        ({**SETOSA, "colour": "blue"}, "extra_forbidden", "colour"),
    ],
)
def test_inputs_are_validated_against_the_models_schema(client, client_headers, instance, error_type, loc):
    r = client.post(IRIS, json={"instances": [SETOSA, instance]}, headers=client_headers)
    assert r.status_code == 422
    error = r.json()["detail"][0]
    assert error["type"] == error_type
    assert error["loc"] == ["body", "instances", 1, loc]  # tells the client WHICH instance is wrong


def test_batch_limit_and_unknown_model(client, client_headers):
    assert client.post(IRIS, json={"instances": [SETOSA] * 11}, headers=client_headers).status_code == 413
    r = client.post("/models/nope/versions/production/predict", json={"instances": [SETOSA]}, headers=client_headers)
    assert r.status_code == 404


def test_second_identical_request_is_served_from_redis(client, client_headers, redis_client):
    first = client.post(IRIS, json={"instances": [SETOSA]}, headers=client_headers).json()
    second = client.post(IRIS, json={"instances": [SETOSA]}, headers=client_headers).json()
    assert first["predictions"][0]["cached"] is False
    assert second["predictions"][0]["cached"] is True
    assert second["predictions"][0]["prediction"] == first["predictions"][0]["prediction"]
    assert any(k.startswith(b"pred:iris-classifier:1:") for k in redis_client.keys())


def test_feedback_and_live_stats(client, client_headers):
    preds = client.post(IRIS, json={"instances": [SETOSA, VIRGINICA]}, headers=client_headers).json()["predictions"]
    ok = client.post(f"/predictions/{preds[0]['prediction_id']}/feedback", json={"actual": "setosa"}, headers=client_headers)
    assert ok.json()["correct"] is True
    wrong = client.post(f"/predictions/{preds[1]['prediction_id']}/feedback", json={"actual": "versicolor"}, headers=client_headers)
    assert wrong.json()["correct"] is False
    bad = client.post(f"/predictions/{preds[1]['prediction_id']}/feedback", json={"actual": "rose"}, headers=client_headers)
    assert bad.status_code == 422

    stats = client.get("/models/iris-classifier/versions/1/stats", headers=client_headers).json()
    assert stats["predictions"] == 2 and stats["errors"] == 0 and stats["error_rate"] == 0
    assert stats["feedback_count"] == 2 and stats["live_accuracy"] == 0.5
    assert stats["avg_latency_ms"] > 0


def test_model_failure_is_logged_as_error(client, client_headers):
    class Broken:
        def predict_proba(self, X):
            raise RuntimeError("boom")

        def predict(self, X):
            raise RuntimeError("boom")

    client.post(IRIS, json={"instances": [VIRGINICA]}, headers=client_headers)  # loads the model into the cache
    loaded = next(iter(client.app.state.model_cache._items.values()))
    loaded.estimator = Broken()
    r = client.post(IRIS, json={"instances": [SETOSA]}, headers=client_headers)
    assert r.status_code == 500
    assert r.json() == {"detail": "The model failed to produce a prediction."}
    stats = client.get("/models/iris-classifier/versions/1/stats", headers=client_headers).json()
    assert stats["errors"] == 1 and stats["error_rate"] == 0.5


def test_metrics_endpoint_exposes_prometheus_text(client, client_headers):
    client.post(IRIS, json={"instances": [SETOSA]}, headers=client_headers)
    r = client.get("/metrics")
    assert r.headers["content-type"].startswith("text/plain")
    assert 'ml_predictions_total{model="iris-classifier",status="ok",version="1"}' in r.text
    assert "ml_prediction_latency_seconds_bucket" in r.text


def test_health_and_ready(client):
    assert client.get("/health").json() == {"status": "ok"}
    body = client.get("/ready").json()
    assert body["ready"] is True and body["checks"] == {"database": True, "redis": True}


def test_dynamic_schema_supports_categories_and_optional_fields():
    Model = build_input_model("loan-model", 1, [
        FeatureSpec(name="income", type="float", ge=0),
        FeatureSpec(name="purpose", type="category", allowed=["car", "home"]),
        FeatureSpec(name="has_guarantor", type="bool", required=False),
    ])
    assert Model.__name__ == "LoanModelV1Input"
    assert Model.model_validate({"income": 100, "purpose": "car"}).has_guarantor is None
    schema = Model.model_json_schema()
    assert schema["properties"]["purpose"]["enum"] == ["car", "home"]
    assert schema["additionalProperties"] is False


def test_schema_endpoint_publishes_the_dynamic_input_schema(client, client_headers):
    schema = client.get("/models/iris-classifier/versions/1/schema", headers=client_headers).json()
    assert schema["title"] == "IrisClassifierV1Input"
    assert schema["required"] == ["sepal_length", "sepal_width", "petal_length", "petal_width"]
    assert schema["properties"]["petal_width"]["maximum"] == 10
