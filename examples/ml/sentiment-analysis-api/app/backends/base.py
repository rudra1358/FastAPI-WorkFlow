"""Interface shared by every sentiment backend (scikit-learn, Hugging Face, ...)."""
from typing import Protocol


class SentimentBackend(Protocol):
    name: str
    model_version: str
    labels: list[str]
    metrics: dict[str, float | int]
    notes: str

    def predict_proba(self, texts: list[str]) -> list[dict[str, float]]:
        """One {label: probability} dict per input text, probabilities summing to ~1."""
        ...
