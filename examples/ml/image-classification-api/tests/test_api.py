import numpy as np
from PIL import Image
from sklearn.datasets import load_digits

from tests.conftest import png_bytes
from train import render_as_upload


def upload(client, data: bytes, content_type: str = "image/png", name: str = "digit.png", **params):
    return client.post("/predict", files={"file": (name, data, content_type)}, params=params)


def test_health_and_model_info(client):
    assert client.get("/health").json() == {"status": "ok", "backend": "sklearn"}
    info = client.get("/model-info").json()
    assert info["labels"] == [str(d) for d in range(10)]
    assert info["metrics"]["test_accuracy"] > 0.95



def test_accuracy_on_uploaded_pngs(client):
    digits = load_digits()
    rng = np.random.default_rng(0)
    idx = rng.choice(len(digits.data), size=40, replace=False)
    correct = 0
    for i in idx:
        r = upload(client, png_bytes(render_as_upload(digits.data[i], size=96)))
        assert r.status_code == 200
        correct += r.json()["top_k"][0]["label"] == str(digits.target[i])
    assert correct / len(idx) >= 0.9


def test_top_k_shape_and_order(client):
    img = render_as_upload(load_digits().data[0])
    body = upload(client, png_bytes(img), top_k=5).json()
    scores = [c["score"] for c in body["top_k"]]
    assert len(scores) == 5
    assert scores == sorted(scores, reverse=True)
    assert body["image_size"] == [64, 64]


def test_jpeg_and_rgb_images_are_accepted(client):
    img = render_as_upload(load_digits().data[3]).convert("RGB")
    r = upload(client, png_bytes(img, "JPEG"), content_type="image/jpeg", name="d.jpg")
    assert r.status_code == 200


def test_rejects_unsupported_content_type(client):
    r = upload(client, b"hello", content_type="text/plain", name="notes.txt")
    assert r.status_code == 415


def test_rejects_non_image_bytes_with_image_content_type(client):
    r = upload(client, b"definitely not a png", content_type="image/png")
    assert r.status_code == 400
    assert r.json()["detail"] == "Could not decode the file as an image."


def test_rejects_lying_content_type(client):
    # A real GIF uploaded with an image/png header: decodable, but not an allowed format.
    gif = png_bytes(Image.new("L", (8, 8)), "GIF")
    assert upload(client, gif, content_type="image/png").status_code == 415


def test_rejects_too_large_file(client):
    noise = np.random.default_rng(1).integers(0, 255, (300, 300), dtype=np.uint8)
    big = png_bytes(Image.fromarray(noise, "L"))  # random noise compresses badly -> ~90 KB
    r = upload(client, big)
    assert r.status_code == 413


def test_rejects_empty_file(client):
    assert upload(client, b"").status_code == 400


def test_top_k_validation(client):
    img = png_bytes(render_as_upload(load_digits().data[0]))
    assert upload(client, img, top_k=0).status_code == 422
    assert upload(client, img, top_k=11).status_code == 422
