"""Default backend: TF-IDF + LogisticRegression pipeline produced by train.py."""
from pathlib import Path

import joblib


class SklearnSentimentBackend:
    name = "sklearn"

    def __init__(self, model_path: Path):
        if not model_path.exists():
            raise FileNotFoundError(f"{model_path} not found. Run `python train.py` first.")
        bundle = joblib.load(model_path)
        self.pipeline = bundle["pipeline"]  # cleaning + TF-IDF + classifier in ONE object
        self.model_version: str = bundle["version"]
        self.metrics: dict[str, float | int] = bundle["metrics"]
        self.labels: list[str] = [str(c) for c in self.pipeline.classes_]
        self.notes = (
            f"TF-IDF + LogisticRegression trained on {bundle['metrics']['n_samples']} short demo reviews. "
            "Small dataset: expect mistakes on sarcasm, slang and long texts."
        )

    def predict_proba(self, texts: list[str]) -> list[dict[str, float]]:
        # One vectorised call for the whole batch is much faster than a Python loop.
        matrix = self.pipeline.predict_proba(texts)
        return [dict(zip(self.labels, map(float, row))) for row in matrix]
