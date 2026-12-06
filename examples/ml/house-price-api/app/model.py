"""Load the trained pipeline + metadata. Inference only."""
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
    pipeline: Any
    metadata: dict

    @property
    def version(self) -> str:
        return self.metadata["model_version"]


def load_model(model_dir: Path) -> ModelBundle:
    model_path, meta_path = model_dir / "model.joblib", model_dir / "metadata.json"
    if not model_path.exists() or not meta_path.exists():
        raise RuntimeError(f"No model in '{model_dir}'. Run 'python train.py' first.")
    metadata = json.loads(meta_path.read_text())
    if metadata["versions"]["scikit-learn"] != sklearn.__version__:
        logger.warning("Model trained with scikit-learn %s, running %s",
                       metadata["versions"]["scikit-learn"], sklearn.__version__)
    # Unpickling imports features.add_engineered_features -> features.py must be importable.
    return ModelBundle(pipeline=joblib.load(model_path), metadata=metadata)
