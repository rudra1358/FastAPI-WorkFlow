"""Static schemas. (Per-model INPUT schemas are built at runtime: see dynamic_schema.py.)"""
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field, model_validator


class FeatureSpec(BaseModel):
    """How one input feature is declared in a model's metadata.json."""

    name: str = Field(pattern=r"^[a-zA-Z_][a-zA-Z0-9_]*$")
    type: Literal["float", "int", "bool", "category"]
    description: str = ""
    ge: float | None = None  # minimum allowed value (numbers)
    le: float | None = None  # maximum allowed value (numbers)
    allowed: list[str] | None = None  # allowed values (category)
    required: bool = True

    @model_validator(mode="after")
    def category_needs_allowed(self) -> "FeatureSpec":
        if self.type == "category" and not self.allowed:
            raise ValueError(f"category feature {self.name!r} needs an 'allowed' list")
        return self


class ModelMetadata(BaseModel):
    """The contract every artifact ships with (validated on registration)."""

    name: str = Field(pattern=r"^[a-z0-9][a-z0-9-]{1,98}$")
    task: Literal["classification", "regression"]
    framework: str = "scikit-learn"
    description: str = ""
    features: list[FeatureSpec] = Field(min_length=1)
    target: str
    classes: list[str] | None = None
    metrics: dict[str, float] = {}
    training_data: str = ""


class ApiKeyCreate(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    role: Literal["admin", "client"] = "client"


class ApiKeyCreated(BaseModel):
    name: str
    role: str
    api_key: str = Field(description="Shown once - only a hash is stored")


class VersionOut(BaseModel):
    name: str
    version: int
    task: str
    aliases: list[str]
    created_at: datetime
    metadata: dict[str, Any]


class ModelSummary(BaseModel):
    name: str
    versions: list[int]
    production: int | None


class AliasUpdate(BaseModel):
    version: int = Field(ge=1)


class AliasOut(BaseModel):
    name: str
    alias: str
    version: int
    previous_version: int | None


class PredictRequest(BaseModel):
    # Each instance is validated later against the model's own dynamic schema.
    instances: list[dict[str, Any]] = Field(min_length=1)


class PredictionItem(BaseModel):
    prediction_id: int
    prediction: str | float
    probabilities: dict[str, float] | None = None
    cached: bool


class PredictResponse(BaseModel):
    model: str
    version: int
    request_id: str
    latency_ms: float
    predictions: list[PredictionItem]


class FeedbackIn(BaseModel):
    actual: str | float = Field(description="The true label (classification) or value (regression)")


class FeedbackOut(BaseModel):
    prediction_id: int
    prediction: str | float
    actual: str | float
    correct: bool | None


class VersionStats(BaseModel):
    model: str
    version: int
    predictions: int
    errors: int
    error_rate: float
    avg_latency_ms: float | None
    p95_latency_ms: float | None
    cache_hit_rate: float | None
    feedback_count: int
    live_accuracy: float | None = Field(None, description="Classification: share of correct predictions with feedback")
    live_mae: float | None = Field(None, description="Regression: mean absolute error on predictions with feedback")
