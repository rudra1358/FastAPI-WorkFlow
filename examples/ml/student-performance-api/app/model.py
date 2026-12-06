"""Loading the trained artifact. Inference code only - no training here."""
import json
import logging
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import joblib
import sklearn

logger = logging.getLogger(__name__)


@dataclass
class ModelBundle:
    pipeline: Any          # the fitted sklearn Pipeline / estimator
    metadata: dict          # contents of metadata.json

    @property
    def features(self) -> list[str]:
        return self.metadata["features"]

    @property
    def version(self) -> str:
        return self.metadata["model_version"]


def load_model(model_dir: Path) -> ModelBundle:
    model_path = model_dir / "model.joblib"
    meta_path = model_dir / "metadata.json"
    if not model_path.exists() or not meta_path.exists():
        # Fail fast: an ML API without a model is useless.
        raise RuntimeError(
            f"Model files not found in '{model_dir}'. Run 'python train.py' first."
        )
    metadata = json.loads(meta_path.read_text())
    trained_with = metadata["versions"]["scikit-learn"]
    if trained_with != sklearn.__version__:
        logger.warning(
            "Model trained with scikit-learn %s but running %s - predictions may differ",
            trained_with, sklearn.__version__,
        )
    # Only load joblib/pickle files YOU created: unpickling can run arbitrary code.
    pipeline = joblib.load(model_path)
    return ModelBundle(pipeline=pipeline, metadata=metadata)
