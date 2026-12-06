"""The interface every classifier backend must follow.

The API code only talks to `ImageClassifier`, so swapping the tiny scikit-learn
model for a PyTorch CNN is a configuration change, not a rewrite.
"""
from typing import Protocol

from PIL import Image


class ImageClassifier(Protocol):
    backend: str
    model_version: str
    labels: list[str]
    input_description: str
    metrics: dict[str, float | int]

    def predict(self, image: Image.Image, top_k: int) -> list[tuple[str, float]]:
        """Return the `top_k` (label, probability) pairs, highest probability first."""
        ...
