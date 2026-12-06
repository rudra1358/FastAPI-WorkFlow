import io

import pytest
from fastapi.testclient import TestClient
from PIL import Image

import train
from app.config import get_settings


@pytest.fixture(scope="session")
def model_path(tmp_path_factory):
    # Train a fresh model into a temp folder so tests never depend on a committed binary.
    path = tmp_path_factory.mktemp("artifacts") / "digits_model.joblib"
    train.train(path)
    return path


@pytest.fixture
def client(model_path, monkeypatch):
    monkeypatch.setenv("MODEL_PATH", str(model_path))
    monkeypatch.setenv("MAX_UPLOAD_BYTES", "50000")
    get_settings.cache_clear()  # settings are cached; re-read the env vars set above
    from app.main import app

    with TestClient(app) as c:  # `with` runs the lifespan -> model is loaded
        yield c
    get_settings.cache_clear()


def png_bytes(image: Image.Image, fmt: str = "PNG") -> bytes:
    buffer = io.BytesIO()
    image.save(buffer, format=fmt)
    return buffer.getvalue()
