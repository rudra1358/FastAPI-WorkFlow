"""Step 12 + 14: input/output schemas and input validation."""
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class LoanApplication(BaseModel):
    model_config = ConfigDict(extra="forbid", json_schema_extra={"examples": [{
        "age": 34, "annual_income": 52000, "employment_type": "salaried",
        "employment_years": 6, "credit_score": 710, "loan_amount": 15000,
        "loan_term_months": 36, "loan_purpose": "car", "home_ownership": "rent",
        "monthly_debt": 300, "previous_defaults": 0,
    }]})

    age: int = Field(ge=18, le=100)
    annual_income: float = Field(gt=0, le=10_000_000)
    employment_type: Literal["salaried", "self_employed", "unemployed", "retired"]
    employment_years: float | None = Field(default=None, ge=0, le=60)
    credit_score: int | None = Field(default=None, ge=300, le=850,
                                     description="Leave empty if there is no credit history")
    loan_amount: float = Field(gt=0, le=1_000_000)
    loan_term_months: Literal[12, 24, 36, 48, 60]
    loan_purpose: Literal["car", "home_improvement", "education", "debt_consolidation", "business"]
    home_ownership: Literal["rent", "own", "mortgage"] | None = None
    monthly_debt: float = Field(ge=0, le=100_000)
    previous_defaults: int = Field(ge=0, le=20)

    # Same cleaning as notebook step 3, applied to every new request: " Salaried " -> "salaried"
    @field_validator("employment_type", "loan_purpose", "home_ownership", mode="before")
    @classmethod
    def normalise_text(cls, value):
        return value.strip().lower() if isinstance(value, str) else value


class LoanDecision(BaseModel):
    approved: bool
    approval_probability: float = Field(ge=0, le=1)
    threshold: float
    model_version: str


class ErrorResponse(BaseModel):
    detail: str
    request_id: str | None = None
