import io
import json

import joblib

from tests.conftest import ADMIN, SETOSA


def test_auth_is_required(client):
    assert client.get("/models").status_code == 401
    assert client.get("/models", headers={"X-API-Key": "nope"}).status_code == 401


def test_clients_cannot_use_admin_endpoints(client, client_headers):
    r = client.post("/admin/api-keys", json={"name": "x"}, headers=client_headers)
    assert r.status_code == 403
    assert r.json() == {"detail": "Requires role: admin."}
    assert client.post("/admin/models/iris-classifier/rollback", headers=client_headers).status_code == 403


def test_models_are_registered_from_directory_at_startup(client, client_headers):
    models = client.get("/models", headers=client_headers).json()
    assert models == [
        {"name": "diabetes-regressor", "versions": [1], "production": 1},
        {"name": "iris-classifier", "versions": [1, 2], "production": 1},  # first version = production
    ]


def test_version_metadata_and_aliases(client, client_headers):
    body = client.get("/models/iris-classifier/versions/production", headers=client_headers).json()
    assert body["version"] == 1 and body["aliases"] == ["production"]
    assert [f["name"] for f in body["metadata"]["features"]][:2] == ["sepal_length", "sepal_width"]
    assert client.get("/models/iris-classifier/versions/9", headers=client_headers).status_code == 404
    assert client.get("/models/iris-classifier/versions/latest", headers=client_headers).status_code == 422


def test_promote_and_rollback(client, client_headers):
    url = "/models/iris-classifier/versions/production/predict"
    r = client.put("/admin/models/iris-classifier/aliases/production", json={"version": 2}, headers=ADMIN)
    assert r.json() == {"name": "iris-classifier", "alias": "production", "version": 2, "previous_version": 1}
    assert client.post(url, json={"instances": [SETOSA]}, headers=client_headers).json()["version"] == 2

    r = client.post("/admin/models/iris-classifier/rollback", headers=ADMIN)
    assert r.json() == {"name": "iris-classifier", "alias": "production", "version": 1, "previous_version": 2}
    assert client.post(url, json={"instances": [SETOSA]}, headers=client_headers).json()["version"] == 1
    history = client.get("/admin/models/iris-classifier/alias-history", headers=ADMIN).json()
    assert [h["version"] for h in history] == [1, 2, 1]


def test_promoting_unknown_version_is_404(client):
    r = client.put("/admin/models/iris-classifier/aliases/production", json={"version": 7}, headers=ADMIN)
    assert r.status_code == 404


def test_upload_new_version(client, client_headers, models_dir):
    artifact = (models_dir / "iris-classifier" / "2" / "model.joblib").read_bytes()
    metadata = json.loads((models_dir / "iris-classifier" / "2" / "metadata.json").read_text())
    r = client.post(
        "/admin/models",
        files={"artifact": ("model.joblib", artifact)},
        data={"metadata": json.dumps(metadata)},
        headers=ADMIN,
    )
    assert r.status_code == 201
    assert r.json()["version"] == 3 and r.json()["aliases"] == []  # not production until promoted
    assert (models_dir / "iris-classifier" / "3" / "model.joblib").exists()
    r = client.post("/models/iris-classifier/versions/3/predict", json={"instances": [SETOSA]}, headers=client_headers)
    assert r.json()["predictions"][0]["prediction"] == "setosa"


def test_upload_rejects_bad_metadata_and_bad_artifact(client, models_dir):
    metadata = json.loads((models_dir / "iris-classifier" / "1" / "metadata.json").read_text())
    r = client.post("/admin/models", files={"artifact": ("m.joblib", b"x")}, data={"metadata": "{not json"}, headers=ADMIN)
    assert r.status_code == 422
    buffer = io.BytesIO()
    joblib.dump({"not": "a model"}, buffer)
    r = client.post(
        "/admin/models", files={"artifact": ("m.joblib", buffer.getvalue())}, data={"metadata": json.dumps(metadata)}, headers=ADMIN
    )
    assert r.status_code == 400
    assert "no predict()" in r.json()["detail"]
