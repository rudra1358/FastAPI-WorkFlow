import json
from collections.abc import AsyncIterator
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import StreamingResponse

from app.config import Settings, get_settings
from app.llm.base import LLMError
from app.rag import RAGPipeline
from app.routers.documents import get_rag
from app.schemas import AskRequest, AskResponse, Source
from app.vectorstore.base import SearchHit

router = APIRouter(tags=["question answering"])
RagDep = Annotated[RAGPipeline, Depends(get_rag)]
SettingsDep = Annotated[Settings, Depends(get_settings)]


def to_sources(hits: list[SearchHit]) -> list[Source]:
    return [
        Source(ref=n, score=round(h.score, 4), **{k: v for k, v in vars(h.chunk).items()})
        for n, h in enumerate(hits, 1)
    ]


@router.get("/search")
def search(
    rag: RagDep, settings: SettingsDep, q: Annotated[str, Query(min_length=1, max_length=1000)], top_k: int = 4
) -> list[Source]:
    """Retrieval only (no LLM) - handy for debugging what the model would see."""
    return to_sources(rag.retrieve(q, min(top_k, 10)))


@router.post("/ask")
async def ask(body: AskRequest, rag: RagDep, settings: SettingsDep) -> AskResponse:
    result = await rag.answer(body.question, body.top_k or settings.top_k)
    return AskResponse(question=body.question, answer=result.answer, mode=result.mode, sources=to_sources(result.hits))


def sse(event: str, data) -> str:
    return f"event: {event}\ndata: {json.dumps(data)}\n\n"


@router.post("/ask/stream")
async def ask_stream(body: AskRequest, rag: RagDep, settings: SettingsDep) -> StreamingResponse:
    hits, mode, tokens = await run_in_threadpool(rag.stream_answer, body.question, body.top_k or settings.top_k)
    # Prime the stream so provider failures before the first token become real 502/504 responses.
    try:
        first = await anext(tokens)
    except StopAsyncIteration:
        first = ""

    async def events() -> AsyncIterator[str]:
        # Sources first: the UI can show citations while the answer is still being written.
        yield sse("sources", [s.model_dump() for s in to_sources(hits)])
        if first:
            yield sse("delta", {"content": first})
        try:
            async for token in tokens:
                yield sse("delta", {"content": token})
        except LLMError as exc:
            yield sse("error", {"detail": str(exc), "status_code": exc.status_code})
            return
        finally:
            await tokens.aclose()
        yield sse("done", {"mode": mode})

    return StreamingResponse(events(), media_type="text/event-stream", headers={"Cache-Control": "no-cache"})
