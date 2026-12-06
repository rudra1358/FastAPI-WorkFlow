import pytest

from app.schemas import MAX_BATCH_SIZE, MAX_TEXT_CHARS


def test_health(client):
    assert client.get("/health").json() == {"status": "ok", "backend": "sklearn"}


def test_model_info_reports_real_metrics(client):
    info = client.get("/model-info").json()
    assert info["labels"] == ["negative", "neutral", "positive"]
    assert info["metrics"]["n_samples"] >= 300
    assert 0 < info["metrics"]["test_accuracy"] <= 1


def test_predict_returns_label_and_probabilities(client):
    r = client.post("/predict", json={"text": "Absolutely love it, works perfectly!"})
    assert r.status_code == 200
    body = r.json()
    assert body["label"] in {"negative", "neutral", "positive"}
    assert set(body["probabilities"]) == {"negative", "neutral", "positive"}
    assert sum(body["probabilities"].values()) == pytest.approx(1, abs=1e-3)
    assert body["confidence"] == max(body["probabilities"].values())


@pytest.mark.parametrize(
    ("text", "expected"),
    [
        ("Best purchase I've made this year, highly recommend it.", "positive"),  # in training data
        ("Terrible customer service, nobody answered my emails.", "negative"),
        ("The restaurant opens at noon on weekdays.", "neutral"),
    ],
)
def test_learns_its_training_examples(client, text, expected):
    # Sanity check only: the model must at least fit the data it was trained on.
    assert client.post("/predict", json={"text": text}).json()["label"] == expected


def test_text_is_stripped(client):
    assert client.post("/predict", json={"text": "   great value   "}).json()["text"] == "great value"


@pytest.mark.parametrize("bad", ["", "    ", "\n\t", "!!! ???", "12345"])
def test_rejects_empty_whitespace_or_letterless_text(client, bad):
    r = client.post("/predict", json={"text": bad})
    assert r.status_code == 422


def test_rejects_too_long_text(client):
    r = client.post("/predict", json={"text": "a" * (MAX_TEXT_CHARS + 1)})
    assert r.status_code == 422
    assert r.json()["detail"][0]["type"] == "string_too_long"


def test_rejects_wrong_type(client):
    assert client.post("/predict", json={"text": 42}).status_code == 422


def test_batch_prediction_keeps_order(client):
    texts = ["I love it", "I hate it", "It is blue"]
    body = client.post("/predict/batch", json={"texts": texts}).json()
    assert body["count"] == 3
    assert [r["text"] for r in body["results"]] == texts


def test_batch_limits(client):
    assert client.post("/predict/batch", json={"texts": []}).status_code == 422
    too_many = ["fine"] * (MAX_BATCH_SIZE + 1)
    assert client.post("/predict/batch", json={"texts": too_many}).status_code == 422


def test_batch_reports_which_item_is_invalid(client):
    r = client.post("/predict/batch", json={"texts": ["good", "   "]})
    assert r.status_code == 422
    assert r.json()["detail"][0]["loc"] == ["body", "texts", 1]
