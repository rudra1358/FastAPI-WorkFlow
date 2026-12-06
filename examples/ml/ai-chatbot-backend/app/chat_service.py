"""Conversation logic shared by the normal and the streaming endpoint."""
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.llm.base import ChatMessage, Usage
from app.models import Conversation, Message, User


def get_owned_conversation(db: Session, user: User, conversation_id: int) -> Conversation:
    conversation = db.scalar(
        select(Conversation).where(Conversation.id == conversation_id, Conversation.user_id == user.id)
    )
    if conversation is None:
        # 404 (not 403) for other users' conversations: don't reveal that the id exists.
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Conversation not found.")
    return conversation


def build_context(
    conversation: Conversation, new_message: str, system_prompt: str, max_history: int
) -> list[ChatMessage]:
    """LLM APIs are stateless: we must resend the conversation every time.

    Only the last `max_history` messages are sent, so long chats don't exceed the
    model's context window (and don't cost more and more tokens per request).
    """
    history = conversation.messages[-max_history:] if max_history > 0 else []
    return [
        {"role": "system", "content": system_prompt},
        *({"role": m.role, "content": m.content} for m in history),
        {"role": "user", "content": new_message},
    ]


def save_turn(
    db: Session,
    conversation_id: int,
    user_text: str,
    assistant_text: str,
    model: str,
    usage: Usage,
    latency_ms: int,
) -> tuple[Message, Message]:
    """Persist the user message and the assistant reply together (one transaction)."""
    conversation = db.get(Conversation, conversation_id)
    if conversation is None:  # deleted while the answer was being generated
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Conversation not found.")
    if conversation.title is None:
        conversation.title = user_text[:60]  # first message becomes the title
    user_msg = Message(conversation_id=conversation_id, role="user", content=user_text)
    assistant_msg = Message(
        conversation_id=conversation_id,
        role="assistant",
        content=assistant_text,
        model=model,
        prompt_tokens=usage.prompt_tokens,
        completion_tokens=usage.completion_tokens,
        total_tokens=usage.total_tokens,
        usage_estimated=usage.estimated,
        latency_ms=latency_ms,
    )
    db.add_all([user_msg, assistant_msg])
    db.commit()
    return user_msg, assistant_msg
