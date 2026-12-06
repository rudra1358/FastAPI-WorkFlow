from datetime import UTC, datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ItemCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100, examples=["Blue widget"])
    description: str = Field(default="", max_length=2000, examples=["A very blue widget."])


class ItemRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: str
    created_at: datetime

    @field_validator("created_at")
    @classmethod
    def assume_utc(cls, value: datetime) -> datetime:
        # PostgreSQL returns aware datetimes; SQLite (tests) returns naive ones. Normalize.
        return value if value.tzinfo else value.replace(tzinfo=UTC)


class ItemPage(BaseModel):
    items: list[ItemRead]
    total: int
    limit: int
    offset: int


class ItemStats(BaseModel):
    items_created: int = Field(description="Counted by a background task after each creation")
