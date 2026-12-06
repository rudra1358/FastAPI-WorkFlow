"""Step 22: tests train their own model by running the real notebook script."""
import os
import runpy
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

NOTEBOOK = Path(__file__).resolve().parents[2] / "notebook" / "workshop.py"


@pytest.fixture(scope="session")
def model_dir(tmp_path_factory):
    tmp = tmp_path_factory.mktemp("workshop")
    os.environ["WORKSHOP_MODEL_ROOT"] = str(tmp / "models")
    os.environ["WORKSHOP_DATA_PATH"] = str(tmp / "loan_applications.csv")
    runpy.run_path(str(NOTEBOOK), run_name="__main__")  # steps 1-8 (~10 s)
    return tmp / "models" / "loan_approval" / "1.0.0"


@pytest.fixture
def client(model_dir, monkeypatch):
    monkeypatch.setenv("MODEL_DIR", str(model_dir))
    from app.main import app

    with TestClient(app) as c:
        yield c
