"""An *embedding* turns text into a vector (a list of numbers) so that texts with
similar meaning get similar vectors. Similar = small angle = high cosine similarity."""
from typing import Protocol

import numpy as np


class Embedder(Protocol):
    name: str
    dimension: int

    def embed(self, texts: list[str]) -> np.ndarray:
        """Return an array of shape (len(texts), dimension), each row L2-normalised."""
        ...
