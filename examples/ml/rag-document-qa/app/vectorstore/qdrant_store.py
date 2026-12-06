"""OPTIONAL Qdrant implementation of the VectorStore interface (not run in tests).

    pip install qdrant-client
    docker compose --profile qdrant up -d qdrant
    VECTOR_STORE=qdrant QDRANT_URL=http://localhost:6333 fastapi dev app/main.py

Qdrant is a vector database: it persists vectors, builds an HNSW index for fast
approximate search over millions of chunks, and filters by metadata.
"""
import uuid

import numpy as np
from qdrant_client import QdrantClient
from qdrant_client.models import (
    Distance,
    FieldCondition,
    Filter,
    FilterSelector,
    MatchValue,
    PointStruct,
    VectorParams,
)

from app.vectorstore.base import Chunk, DocumentInfo, SearchHit

COLLECTION = "chunks"


class QdrantVectorStore:
    def __init__(self, url: str, dimension: int):
        self.client = QdrantClient(url=url)
        if not self.client.collection_exists(COLLECTION):
            self.client.create_collection(
                COLLECTION, vectors_config=VectorParams(size=dimension, distance=Distance.COSINE)
            )
        self.docs: dict[str, DocumentInfo] = {}  # keep document metadata in your SQL database in production

    def add(self, document: DocumentInfo, chunks: list[Chunk], vectors: np.ndarray) -> None:
        points = [
            PointStruct(id=str(uuid.uuid4()), vector=vector.tolist(), payload=vars(chunk))
            for chunk, vector in zip(chunks, vectors)
        ]
        self.client.upsert(COLLECTION, points=points)
        self.docs[document.doc_id] = document

    def search(self, query_vector: np.ndarray, top_k: int) -> list[SearchHit]:
        result = self.client.query_points(COLLECTION, query=query_vector.tolist(), limit=top_k, with_payload=True)
        return [SearchHit(chunk=Chunk(**p.payload), score=p.score) for p in result.points]

    def delete(self, doc_id: str) -> bool:
        only_this_doc = Filter(must=[FieldCondition(key="doc_id", match=MatchValue(value=doc_id))])
        self.client.delete(COLLECTION, points_selector=FilterSelector(filter=only_this_doc))
        return self.docs.pop(doc_id, None) is not None

    def documents(self) -> list[DocumentInfo]:
        return list(self.docs.values())
