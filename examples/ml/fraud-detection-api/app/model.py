import json
import logging
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import joblib
import sklearn

logger = logging.getLogger("fraud_api")


@dataclass
class FraudModel:
    pipeline: Any
    metadata: dict
    threshold: float

    @property
    def version(self) -> str:
        return self.metadata["model_version"]

    @property
    def features(self) -> list[str]:
        return self.metadata["features"]


def load_model(model_dir: Path, threshold_override: float | None = None) -> FraudModel:
    model_path, meta_path = model_dir / "model.joblib", model_dir / "metadata.json"
    if not model_path.exists() or not meta_path.exists():
        raise RuntimeError(f"No model in '{model_dir}'. Run 'python train.py' first.")
    metadata = json.loads(meta_path.read_text())
    if metadata["versions"]["scikit-learn"] != sklearn.__version__:
        logger.warning("scikit-learn version mismatch",
                       extra={"fields": {"trained_with": metadata["versions"]["scikit-learn"],
                                         "running": sklearn.__version__}})
    threshold = threshold_override if threshold_override is not None else metadata["decision_threshold"]
    pipeline = joblib.load(model_path)
    # RandomForest was trained with n_jobs=-1 (all CPU cores). For ONE row at a time,
    # starting threads costs more than it saves -> use a single thread when serving.
    if "n_jobs" in pipeline.named_steps["model"].get_params():
        pipeline.set_params(model__n_jobs=1)
    return FraudModel(pipeline=pipeline, metadata=metadata, threshold=threshold)
