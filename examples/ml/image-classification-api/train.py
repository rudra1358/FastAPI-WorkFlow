"""Training script - run once (or whenever you retrain): `python train.py`.

Kept completely separate from the API: the API only LOADS the artifact this writes.
Dataset: scikit-learn's bundled `load_digits` (1,797 8x8 handwritten digits) - no download needed.
"""
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import sklearn
from PIL import Image, ImageOps
from sklearn.datasets import load_digits
from sklearn.metrics import accuracy_score, f1_score
from sklearn.model_selection import train_test_split
from sklearn.calibration import CalibratedClassifierCV
from sklearn.svm import SVC

from app.preprocessing import to_digits_features

ARTIFACTS = Path(__file__).resolve().parent / "artifacts"


def render_as_upload(row: np.ndarray, size: int = 64) -> Image.Image:
    """Turn one dataset row into what a user would upload: a big, dark digit on white."""
    img = Image.fromarray((row.reshape(8, 8) / 16 * 255).astype(np.uint8), mode="L")
    img = img.resize((size, size), Image.Resampling.NEAREST)
    return ImageOps.invert(img)


def train(output_path: Path = ARTIFACTS / "digits_model.joblib") -> dict:
    digits = load_digits()
    # Pass every training image through the SAME preprocessing the API uses (no training-serving skew).
    X = np.vstack([to_digits_features(render_as_upload(row)) for row in digits.data])
    y = digits.target

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, stratify=y, random_state=42)
    # An SVM only outputs a decision, not probabilities. CalibratedClassifierCV learns a mapping
    # from SVM scores to probabilities, so we can return a score for every class (top-k).
    # (Older tutorials use SVC(probability=True) - deprecated since scikit-learn 1.9.)
    model = CalibratedClassifierCV(SVC(C=10, gamma="scale"), ensemble=False, cv=5)
    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)
    metrics = {
        "test_accuracy": round(float(accuracy_score(y_test, y_pred)), 4),
        "test_macro_f1": round(float(f1_score(y_test, y_pred, average="macro")), 4),
        "n_train": len(X_train),
        "n_test": len(X_test),
    }
    version = datetime.now(timezone.utc).strftime("digits-svc-%Y%m%d%H%M%S")
    bundle = {
        "model": model,
        "labels": [str(d) for d in range(10)],
        "version": version,
        "metrics": metrics,
        "sklearn_version": sklearn.__version__,
    }
    output_path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(bundle, output_path)
    # Human-readable metadata next to the binary artifact.
    meta = {k: v for k, v in bundle.items() if k != "model"}
    output_path.with_suffix(".json").write_text(json.dumps(meta, indent=2))
    return meta


if __name__ == "__main__":
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else ARTIFACTS / "digits_model.joblib"
    print(json.dumps(train(out), indent=2))
