"""Step 11: load the trained pipeline ONCE (called from the lifespan)."""
import json
import logging
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import joblib
import sklearn

logger = logging.getLogger("loan_api")


@dataclass
class LoanModel:
    pipeline: Any
    metadata: dict

    @property
    def version(self) -> str:
        return self.metadata["model_version"]

    @property
    def features(self) -> list[str]:
        return self.metadata["features"]

    @property
    def threshold(self) -> float:
        return self.metadata["decision_threshold"]


def load_model(model_dir: Path) -> LoanModel:
    model_path, meta_path = model_dir / "model.joblib", model_dir / "metadata.json"
    if not model_path.exists() or not meta_path.exists():
        raise RuntimeError(
            f"Model not found in '{model_dir}'. Run notebook/workshop.py (steps 1-8) first.")
    metadata = json.loads(meta_path.read_text())
    if metadata["versions"]["scikit-learn"] != sklearn.__version__:
        logger.warning("Model trained with scikit-learn %s, running %s",
                       metadata["versions"]["scikit-learn"], sklearn.__version__)
    pipeline = joblib.load(model_path)  # needs app.features to be importable
    logger.info("Loaded model %s (%s)", metadata["model_version"], metadata["algorithm"])
    return LoanModel(pipeline=pipeline, metadata=metadata)
