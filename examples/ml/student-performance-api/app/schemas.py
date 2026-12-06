from pydantic import BaseModel, ConfigDict, Field


class StudentFeatures(BaseModel):
    """What the client must send. Ranges match what the model saw in training."""

    model_config = ConfigDict(
        extra="forbid",  # unknown fields -> 422 instead of being silently ignored
        json_schema_extra={
            "examples": [
                {
                    "study_hours_per_week": 15,
                    "attendance_percent": 90,
                    "previous_score": 70,
                    "sleep_hours": 7.5,
                    "tutoring_sessions_per_month": 2,
                    "extracurricular": True,
                }
            ]
        },
    )

    study_hours_per_week: float = Field(ge=0, le=60, description="Self-study hours per week")
    attendance_percent: float = Field(ge=0, le=100)
    previous_score: float = Field(ge=0, le=100, description="Score in the previous exam")
    sleep_hours: float = Field(ge=0, le=16, description="Average sleep per night")
    tutoring_sessions_per_month: int = Field(ge=0, le=30)
    extracurricular: bool


class ScorePrediction(BaseModel):
    predicted_score: float = Field(description="Predicted final exam score, clipped to 0-100")
    raw_prediction: float = Field(description="Model output before clipping")
    was_clipped: bool
    model_version: str


class ModelInfo(BaseModel):
    model_name: str
    model_version: str
    algorithm: str
    features: list[str]
    metrics_test: dict[str, float]
    trained_at: str
