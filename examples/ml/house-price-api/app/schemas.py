from datetime import date
from typing import Literal, Self

from pydantic import BaseModel, ConfigDict, Field, model_validator

Neighborhood = Literal["downtown", "suburb", "rural", "waterfront"]


class HouseFeatures(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        json_schema_extra={"examples": [{
            "area_sqft": 1850, "bedrooms": 3, "bathrooms": 2, "lot_size_sqft": 5000,
            "garage_spaces": 1, "condition": 4, "year_built": 1998,
            "year_renovated": 2015, "neighborhood": "suburb",
        }]},
    )

    area_sqft: float = Field(ge=200, le=20_000, description="Living area in square feet")
    bedrooms: int = Field(ge=0, le=12)
    bathrooms: float = Field(ge=0.5, le=10, multiple_of=0.5, description="Half baths allowed: 2.5")
    lot_size_sqft: float = Field(ge=0, le=500_000)
    garage_spaces: int = Field(ge=0, le=6)
    condition: int = Field(ge=1, le=5, description="1 = poor ... 5 = excellent")
    year_built: int = Field(ge=1800)
    year_renovated: int | None = Field(default=None, description="Leave empty if never renovated")
    neighborhood: Neighborhood

    @model_validator(mode="after")
    def check_years(self) -> Self:
        this_year = date.today().year
        if self.year_built > this_year:
            raise ValueError(f"year_built cannot be in the future (> {this_year})")
        if self.year_renovated is not None:
            if not self.year_built <= self.year_renovated <= this_year:
                raise ValueError("year_renovated must be between year_built and this year")
        return self


class PricePrediction(BaseModel):
    predicted_price: float = Field(description="Predicted sale price in USD")
    typical_error: float = Field(description="Mean absolute error on the test set (USD)")
    engineered_features: dict[str, float] = Field(description="Values computed by the pipeline")
    model_version: str


class BatchRequest(BaseModel):
    houses: list[HouseFeatures] = Field(min_length=1)


class BatchResponse(BaseModel):
    predictions: list[float]
    model_version: str
