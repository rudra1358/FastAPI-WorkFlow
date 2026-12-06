"""A *vector store* keeps (vector, text, metadata) records and finds the vectors
closest to a query vector. Default: NumpyVectorStore. Production swaps: Qdrant,
Chroma, pgvector (PostgreSQL), Pinecone, ... - all behind this same interface."""
from dataclasses import dataclass
from typing import Protocol

import numpy as np


@dataclass
class Chunk:
    doc_id: str
    filename: str
    chunk_index: int
    page: int | None
    text: str


@dataclass
class SearchHit:
    chunk: Chunk
    score: float  # cosine similarity, -1..1 (higher = more similar)


@dataclass
class DocumentInfo:
    doc_id: str
    filename: str
    chunks: int
    characters: int
    uploaded_at: str


class VectorStore(Protocol):
    def add(self, document: DocumentInfo, chunks: list[Chunk], vectors: np.ndarray) -> None: ...

    def search(self, query_vector: np.ndarray, top_k: int) -> list[SearchHit]: ...

    def delete(self, doc_id: str) -> bool: ...

    def documents(self) -> list[DocumentInfo]: ...
