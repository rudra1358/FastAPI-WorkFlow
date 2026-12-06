"""Default backend: a scikit-learn SVM trained on 8x8 handwritten digits (see train.py)."""
from pathlib import Path

import joblib
import numpy as np
from PIL import Image

from app.preprocessing import to_digits_features


class SklearnDigitsClassifier:
    backend = "sklearn"
    input_description = "Any image of ONE handwritten digit (0-9); converted to 8x8 grayscale, values 0-16."

    def __init__(self, model_path: Path):
        if not model_path.exists():
            # Fail fast with a helpful message instead of a confusing error on the first request.
            raise FileNotFoundError(f"Model file {model_path} not found. Run `python train.py` first.")
        bundle = joblib.load(model_path)  # only load artifacts YOU created: joblib can run code
        self.model = bundle["model"]
        self.labels: list[str] = bundle["labels"]
        self.model_version: str = bundle["version"]
        self.metrics: dict[str, float | int] = bundle["metrics"]

    def predict(self, image: Image.Image, top_k: int) -> list[tuple[str, float]]:
        features = to_digits_features(image)
        probabilities = self.model.predict_proba(features)[0]
        best = np.argsort(probabilities)[::-1][:top_k]  # indices of the highest scores
        # model.classes_ maps column index -> class id (0..9)
        return [(self.labels[int(self.model.classes_[i])], float(probabilities[i])) for i in best]
