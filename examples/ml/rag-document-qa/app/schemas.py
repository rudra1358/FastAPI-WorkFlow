from typing import Annotated

from pydantic import AfterValidator, BaseModel, Field


def _not_blank(value: str) -> str:
    if not value.strip():
        raise ValueError("must not be empty")
    return value.strip()


class DocumentOut(BaseModel):
    doc_id: str
    filename: str
    chunks: int
    characters: int
    uploaded_at: str


class AskRequest(BaseModel):
    question: Annotated[str, Field(min_length=1, max_length=1000), AfterValidator(_not_blank)]
    top_k: Annotated[int | None, Field(ge=1, le=10)] = None


class Source(BaseModel):
    ref: int = Field(description="The [n] number used in the answer")
    doc_id: str
    filename: str
    chunk_index: int
    page: int | None
    score: float
    text: str


class AskResponse(BaseModel):
    question: str
    answer: str
    mode: str
    sources: list[Source]
