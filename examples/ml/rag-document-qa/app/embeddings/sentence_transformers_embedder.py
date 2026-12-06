"""OPTIONAL semantic embedder (not used by default, not run in tests).

    pip install sentence-transformers         # also installs PyTorch
    EMBEDDER=sentence-transformers fastapi dev app/main.py

all-MiniLM-L6-v2: 22M parameters, 384-dimensional vectors, ~90 MB download.
Runs at hundreds of sentences/second on a laptop CPU; a 6 GB GPU is plenty.
It understands meaning: "How many vacation days?" matches "annual leave allowance".
IMPORTANT: vectors from different embedders are NOT compatible - after switching,
delete the data/ folder and re-upload your documents.
"""
import numpy as np
from sentence_transformers import SentenceTransformer


class SentenceTransformerEmbedder:
    def __init__(self, model_name: str = "sentence-transformers/all-MiniLM-L6-v2"):
        self.model = SentenceTransformer(model_name)  # downloads once into the HF cache
        self.name = model_name
        self.dimension = self.model.get_sentence_embedding_dimension()

    def embed(self, texts: list[str]) -> np.ndarray:
        return self.model.encode(texts, normalize_embeddings=True, convert_to_numpy=True).astype(np.float32)
