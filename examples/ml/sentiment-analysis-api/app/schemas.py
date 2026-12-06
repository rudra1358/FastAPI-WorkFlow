"""Request/response models. Validation happens here, before any model code runs."""
from typing import Annotated

from pydantic import AfterValidator, BaseModel, Field

MAX_TEXT_CHARS = 1000
MAX_BATCH_SIZE = 64


def _validate_text(value: str) -> str:
    value = value.strip()
    if not value:
        raise ValueError("text must not be empty or only whitespace")
    if not any(ch.isalpha() for ch in value):
        raise ValueError("text must contain at least one letter")
    return value


# A reusable, validated string type: length limits + our custom checks.
ReviewText = Annotated[
    str,
    Field(min_length=1, max_length=MAX_TEXT_CHARS, examples=["The battery dies before lunch."]),
    AfterValidator(_validate_text),
]


class PredictRequest(BaseModel):
    text: ReviewText


class BatchPredictRequest(BaseModel):
    texts: Annotated[list[ReviewText], Field(min_length=1, max_length=MAX_BATCH_SIZE)]


class SentimentResult(BaseModel):
    text: str
    label: str
    confidence: float = Field(description="Probability of the predicted label")
    probabilities: dict[str, float]


class PredictResponse(SentimentResult):
    backend: str
    model_version: str


class BatchPredictResponse(BaseModel):
    backend: str
    model_version: str
    count: int
    results: list[SentimentResult]


class ModelInfo(BaseModel):
    backend: str
    model_version: str
    labels: list[str]
    metrics: dict[str, float | int]
    notes: str
