"""Default vector store: a NumPy matrix in memory, saved to disk after every change.

Search = one matrix multiplication (vectors are unit length, so dot product = cosine).
Brute force is perfectly fast up to ~100k chunks; beyond that use a vector database
with an approximate index (HNSW), e.g. Qdrant or pgvector.
"""
import json
import threading
from dataclasses import asdict
from pathlib import Path

import numpy as np

from app.vectorstore.base import Chunk, DocumentInfo, SearchHit


class NumpyVectorStore:
    def __init__(self, directory: Path, dimension: int):
        self.directory = directory
        self.dimension = dimension
        self.vectors = np.zeros((0, dimension), dtype=np.float32)
        self.chunks: list[Chunk] = []
        self.docs: dict[str, DocumentInfo] = {}
        self.lock = threading.Lock()  # uploads and searches can run in parallel threads
        self._load()

    # ---- persistence -------------------------------------------------------------
    @property
    def _vectors_path(self) -> Path:
        return self.directory / "vectors.npy"

    @property
    def _meta_path(self) -> Path:
        return self.directory / "chunks.json"

    def _load(self) -> None:
        if not self._meta_path.exists():
            return
        meta = json.loads(self._meta_path.read_text())
        if meta["dimension"] != self.dimension:
            raise RuntimeError("Stored vectors come from a different embedder. Delete the data folder and re-upload.")
        self.vectors = np.load(self._vectors_path)
        self.chunks = [Chunk(**c) for c in meta["chunks"]]
        self.docs = {d["doc_id"]: DocumentInfo(**d) for d in meta["documents"]}

    def _save(self) -> None:
        self.directory.mkdir(parents=True, exist_ok=True)
        # Write to temporary files, then rename: a crash mid-write can't corrupt the store.
        tmp_vectors = self.directory / "vectors.tmp.npy"
        np.save(tmp_vectors, self.vectors)
        tmp_meta = self._meta_path.with_suffix(".tmp")
        tmp_meta.write_text(
            json.dumps(
                {
                    "dimension": self.dimension,
                    "chunks": [asdict(c) for c in self.chunks],
                    "documents": [asdict(d) for d in self.docs.values()],
                }
            )
        )
        tmp_vectors.replace(self._vectors_path)
        tmp_meta.replace(self._meta_path)

    # ---- VectorStore interface ---------------------------------------------------
    def add(self, document: DocumentInfo, chunks: list[Chunk], vectors: np.ndarray) -> None:
        with self.lock:
            self.vectors = np.vstack([self.vectors, vectors.astype(np.float32)])
            self.chunks.extend(chunks)
            self.docs[document.doc_id] = document
            self._save()

    def search(self, query_vector: np.ndarray, top_k: int) -> list[SearchHit]:
        with self.lock:
            if not self.chunks:
                return []
            scores = self.vectors @ query_vector.astype(np.float32)  # cosine similarity per chunk
            best = np.argsort(scores)[::-1][:top_k]
            return [SearchHit(chunk=self.chunks[i], score=float(scores[i])) for i in best]

    def delete(self, doc_id: str) -> bool:
        with self.lock:
            if doc_id not in self.docs:
                return False
            keep = [i for i, c in enumerate(self.chunks) if c.doc_id != doc_id]
            self.vectors = self.vectors[keep]
            self.chunks = [self.chunks[i] for i in keep]
            del self.docs[doc_id]
            self._save()
            return True

    def documents(self) -> list[DocumentInfo]:
        with self.lock:
            return list(self.docs.values())
