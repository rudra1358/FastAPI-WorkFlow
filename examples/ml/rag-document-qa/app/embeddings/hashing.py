"""Default OFFLINE embedder: scikit-learn's HashingVectorizer.

It is a *lexical* embedding: it matches shared words (and word pairs), not meaning,
so "car" and "automobile" look unrelated. But it needs no download, no GPU and no
training (each word is hashed to a column), so new documents never require refitting.
That's why we use it instead of TfidfVectorizer, which must be refit as documents change.
Swap in SentenceTransformerEmbedder for real semantic search.
"""
import numpy as np
from sklearn.feature_extraction.text import HashingVectorizer


class HashingEmbedder:
    name = "hashing-4096"

    def __init__(self, dimension: int = 4096):
        self.dimension = dimension
        self.vectorizer = HashingVectorizer(
            n_features=dimension,
            ngram_range=(1, 2),
            stop_words="english",  # ignore "the", "is", ... so content words decide similarity
            alternate_sign=False,  # keep all values >= 0
            norm="l2",  # unit length -> dot product == cosine similarity
        )

    def embed(self, texts: list[str]) -> np.ndarray:
        return self.vectorizer.transform(texts).toarray().astype(np.float32)
