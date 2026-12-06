import json
import time
from collections.abc import AsyncGenerator, AsyncIterator
from typing import Annotated

from fastapi import APIRouter, Depends, Request, Response, status
from fastapi.responses import StreamingResponse
from sqlalchemy import func, select

from app.chat_service import build_context, get_owned_conversation, save_turn
from app.config import Settings, get_settings
from app.db import DbSession
from app.llm.base import LLMError, LLMProvider, StreamChunk, estimate_usage
from app.models import Conversation, Message
from app.rate_limit import enforce_rate_limit
from app.schemas import (
    ChatTurnOut,
    ConversationCreate,
    ConversationDetail,
    ConversationOut,
    MessageCreate,
    MessageOut,
    UsageOut,
)
from app.security import CurrentUser

router = APIRouter(tags=["chat"])
SettingsDep = Annotated[Settings, Depends(get_settings)]


def get_llm(request: Request) -> LLMProvider:
    return request.app.state.llm


LLMDep = Annotated[LLMProvider, Depends(get_llm)]
RateLimited = Depends(enforce_rate_limit)


@router.post("/conversations", status_code=status.HTTP_201_CREATED)
def create_conversation(body: ConversationCreate, user: CurrentUser, db: DbSession) -> ConversationOut:
    conversation = Conversation(user_id=user.id, title=body.title)
    db.add(conversation)
    db.commit()
    return ConversationOut.model_validate(conversation)


@router.get("/conversations")
def list_conversations(user: CurrentUser, db: DbSession) -> list[ConversationOut]:
    rows = db.scalars(select(Conversation).where(Conversation.user_id == user.id).order_by(Conversation.id.desc()))
    return [ConversationOut.model_validate(c) for c in rows]


@router.get("/conversations/{conversation_id}")
def get_conversation(conversation_id: int, user: CurrentUser, db: DbSession) -> ConversationDetail:
    return ConversationDetail.model_validate(get_owned_conversation(db, user, conversation_id))


@router.delete("/conversations/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_conversation(conversation_id: int, user: CurrentUser, db: DbSession) -> Response:
    db.delete(get_owned_conversation(db, user, conversation_id))
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/conversations/{conversation_id}/messages", dependencies=[RateLimited])
async def send_message(
    conversation_id: int, body: MessageCreate, user: CurrentUser, db: DbSession, llm: LLMDep, settings: SettingsDep
) -> ChatTurnOut:
    conversation = get_owned_conversation(db, user, conversation_id)
    context = build_context(conversation, body.content, settings.system_prompt, settings.max_history_messages)

    started = time.perf_counter()
    completion = await llm.complete(context)  # LLMError -> 502/504 via the handler in main.py
    latency_ms = round((time.perf_counter() - started) * 1000)

    user_msg, assistant_msg = save_turn(
        db, conversation.id, body.content, completion.content, completion.model, completion.usage, latency_ms
    )
    return ChatTurnOut(user_message=MessageOut.model_validate(user_msg), assistant_message=MessageOut.model_validate(assistant_msg))


async def prepend(first: StreamChunk | None, rest: AsyncIterator[StreamChunk]) -> AsyncIterator[StreamChunk]:
    """Yield `first` (already received while priming), then everything else."""
    if first is not None:
        yield first
    async for chunk in rest:
        yield chunk


def sse(event: str, data: dict) -> str:
    """Format one Server-Sent Event: an `event:` line, a `data:` line, then a blank line."""
    return f"event: {event}\ndata: {json.dumps(data)}\n\n"


@router.post("/conversations/{conversation_id}/messages/stream", dependencies=[RateLimited])
async def stream_message(
    conversation_id: int,
    body: MessageCreate,
    user: CurrentUser,
    db: DbSession,
    llm: LLMDep,
    settings: SettingsDep,
    request: Request,
) -> StreamingResponse:
    conversation = get_owned_conversation(db, user, conversation_id)
    context = build_context(conversation, body.content, settings.system_prompt, settings.max_history_messages)
    session_factory = request.app.state.session_factory

    started = time.perf_counter()
    chunks: AsyncGenerator[StreamChunk] = llm.stream(context)
    # "Prime" the stream: wait for the FIRST chunk before sending any bytes. If the provider
    # is down or times out we can still answer with a proper 502/504 status code.
    # (Once streaming has started, the status code is already sent and can't change.)
    try:
        first: StreamChunk | None = await anext(chunks)
    except StopAsyncIteration:
        first = None

    async def event_stream() -> AsyncIterator[str]:
        parts: list[str] = []
        usage = None
        model = llm.model
        try:
            async for chunk in prepend(first, chunks):
                model = chunk.model or model
                usage = chunk.usage or usage
                if chunk.delta:
                    parts.append(chunk.delta)
                    yield sse("delta", {"content": chunk.delta})
        except LLMError as exc:
            # Headers are already sent (status 200), so report the failure INSIDE the stream.
            yield sse("error", {"detail": str(exc), "status_code": exc.status_code})
            return
        finally:
            await chunks.aclose()  # also runs if the client disconnects mid-stream

        text = "".join(parts)
        usage = usage or estimate_usage(context, text)
        latency_ms = round((time.perf_counter() - started) * 1000)
        # The request's DB session may already be closed: open a fresh one for the generator.
        with session_factory() as session:
            _, assistant_msg = save_turn(session, conversation_id, body.content, text, model, usage, latency_ms)
            done = MessageOut.model_validate(assistant_msg).model_dump(mode="json")
        yield sse("done", done)

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},  # stop proxies from buffering
    )


@router.get("/usage")
def usage(user: CurrentUser, db: DbSession) -> UsageOut:
    row = db.execute(
        select(
            func.count(Message.id),
            func.coalesce(func.sum(Message.prompt_tokens), 0),
            func.coalesce(func.sum(Message.completion_tokens), 0),
            func.coalesce(func.sum(Message.total_tokens), 0),
        )
        .join(Conversation)
        .where(Conversation.user_id == user.id, Message.role == "assistant")
    ).one()
    return UsageOut(assistant_messages=row[0], prompt_tokens=row[1], completion_tokens=row[2], total_tokens=row[3])
