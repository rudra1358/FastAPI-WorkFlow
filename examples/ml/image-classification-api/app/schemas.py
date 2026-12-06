"""Response models: they document the API in /docs and guarantee the output shape."""
from pydantic import BaseModel, Field


class ClassScore(BaseModel):
    label: str
    score: float = Field(ge=0, le=1, description="Model probability for this class (0-1)")


class PredictionResponse(BaseModel):
    filename: str | None
    backend: str
    model_version: str
    image_size: tuple[int, int] = Field(description="Original (width, height) of the upload")
    top_k: list[ClassScore]


class ModelInfo(BaseModel):
    backend: str
    model_version: str
    labels: list[str]
    input_description: str
    metrics: dict[str, float | int] = {}
