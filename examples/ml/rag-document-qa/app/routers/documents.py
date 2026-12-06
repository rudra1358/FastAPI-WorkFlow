import uuid
from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, File, HTTPException, Request, Response, UploadFile, status
from fastapi.concurrency import run_in_threadpool

from app.config import Settings, get_settings
from app.ingestion.chunking import chunk_text
from app.ingestion.parsers import ParsingError, parse_document
from app.rag import RAGPipeline
from app.schemas import DocumentOut
from app.vectorstore.base import Chunk, DocumentInfo

router = APIRouter(prefix="/documents", tags=["documents"])


def get_rag(request: Request) -> RAGPipeline:
    return request.app.state.rag


RagDep = Annotated[RAGPipeline, Depends(get_rag)]
SettingsDep = Annotated[Settings, Depends(get_settings)]


def ingest(rag: RAGPipeline, settings: Settings, filename: str, data: bytes) -> DocumentInfo:
    """parse -> chunk -> embed -> store. CPU-bound, so it runs in a worker thread."""
    pages = parse_document(filename, data)
    doc_id = uuid.uuid4().hex[:12]
    chunks: list[Chunk] = []
    for page in pages:
        for text in chunk_text(page.text, settings.chunk_size_words, settings.chunk_overlap_words):
            chunks.append(Chunk(doc_id=doc_id, filename=filename, chunk_index=len(chunks), page=page.page, text=text))
    vectors = rag.embedder.embed([c.text for c in chunks])  # one batched call
    info = DocumentInfo(
        doc_id=doc_id,
        filename=filename,
        chunks=len(chunks),
        characters=sum(len(p.text) for p in pages),
        uploaded_at=datetime.now(UTC).isoformat(timespec="seconds"),
    )
    rag.store.add(info, chunks, vectors)
    return info


@router.post("", status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: Annotated[UploadFile, File(description=".txt, .md or .pdf")], rag: RagDep, settings: SettingsDep
) -> DocumentOut:
    data = await file.read(settings.max_upload_bytes + 1)
    if len(data) > settings.max_upload_bytes:
        raise HTTPException(status.HTTP_413_CONTENT_TOO_LARGE, "File too large.")
    try:
        info = await run_in_threadpool(ingest, rag, settings, file.filename or "upload.txt", data)
    except ParsingError as exc:
        raise HTTPException(exc.status_code, exc.detail) from None
    return DocumentOut(**vars(info))


@router.get("")
def list_documents(rag: RagDep) -> list[DocumentOut]:
    return [DocumentOut(**vars(d)) for d in rag.store.documents()]


@router.delete("/{doc_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(doc_id: str, rag: RagDep) -> Response:
    if not rag.store.delete(doc_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Document not found.")
    return Response(status_code=status.HTTP_204_NO_CONTENT)
