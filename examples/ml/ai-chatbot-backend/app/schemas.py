from datetime import UTC, datetime
from typing import Annotated

from pydantic import AfterValidator, BaseModel, ConfigDict, Field

MAX_MESSAGE_CHARS = 4000


def _not_blank(value: str) -> str:
    value = value.strip()
    if not value:
        raise ValueError("must not be empty or only whitespace")
    return value


def _as_utc(value: datetime) -> datetime:
    # SQLite forgets time zones; we always store UTC, so label naive values as UTC.
    return value if value.tzinfo else value.replace(tzinfo=UTC)


UTCDatetime = Annotated[datetime, AfterValidator(_as_utc)]


class RegisterRequest(BaseModel):
    username: Annotated[str, Field(min_length=3, max_length=50, pattern=r"^[a-zA-Z0-9_.-]+$")]


class RegisterResponse(BaseModel):
    username: str
    api_key: str = Field(description="Shown ONCE. Store it safely; only its hash is saved.")


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    username: str
    created_at: UTCDatetime


class ConversationCreate(BaseModel):
    title: Annotated[str | None, Field(max_length=120)] = None


class MessageCreate(BaseModel):
    content: Annotated[str, Field(min_length=1, max_length=MAX_MESSAGE_CHARS), AfterValidator(_not_blank)]


class MessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)  # build directly from ORM objects
    id: int
    role: str
    content: str
    created_at: UTCDatetime
    model: str | None = None
    prompt_tokens: int | None = None
    completion_tokens: int | None = None
    total_tokens: int | None = None
    usage_estimated: bool = False
    latency_ms: int | None = None


class ConversationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str | None
    created_at: UTCDatetime


class ConversationDetail(ConversationOut):
    messages: list[MessageOut]


class ChatTurnOut(BaseModel):
    user_message: MessageOut
    assistant_message: MessageOut


class UsageOut(BaseModel):
    assistant_messages: int
    prompt_tokens: int
    completion_tokens: int
    total_tokens: int
