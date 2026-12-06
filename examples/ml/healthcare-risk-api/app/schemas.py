from datetime import datetime
from typing import Literal, Self

from pydantic import BaseModel, ConfigDict, Field, model_validator

from risk import DISCLAIMER, RiskCategory


class PatientData(BaseModel):
    """Ranges are wide 'physiologically plausible' limits, not normal ranges.
    They catch typos and unit mistakes (e.g. cholesterol in mmol/L instead of mg/dL)."""

    model_config = ConfigDict(extra="forbid", json_schema_extra={"examples": [{
        "patient_ref": "P-0001", "age": 58, "sex": "male", "systolic_bp": 148,
        "diastolic_bp": 92, "total_cholesterol": 240, "hdl_cholesterol": 38,
        "resting_heart_rate": 78, "bmi": 31.2, "fasting_glucose": 105,
        "smoker": True, "diabetes": False, "physically_active": False,
    }]})

    patient_ref: str | None = Field(default=None, max_length=64,
                                    description="Pseudonymous id - never a name")
    age: int = Field(ge=18, le=110, description="Years (model is for adults)")
    sex: Literal["female", "male"]
    systolic_bp: int = Field(ge=60, le=260, description="mmHg")
    diastolic_bp: int = Field(ge=30, le=160, description="mmHg")
    total_cholesterol: float = Field(ge=70, le=500, description="mg/dL")
    hdl_cholesterol: float = Field(ge=10, le=150, description="mg/dL")
    resting_heart_rate: int = Field(ge=25, le=220, description="beats per minute")
    bmi: float = Field(ge=10, le=80, description="kg/m^2")
    fasting_glucose: float = Field(ge=30, le=600, description="mg/dL")
    smoker: bool
    diabetes: bool
    physically_active: bool

    @model_validator(mode="after")
    def check_consistency(self) -> Self:
        if self.diastolic_bp >= self.systolic_bp:
            raise ValueError("diastolic_bp must be lower than systolic_bp")
        if self.hdl_cholesterol >= self.total_cholesterol:
            raise ValueError("hdl_cholesterol must be lower than total_cholesterol")
        return self


class RiskResult(BaseModel):
    prediction_id: int
    patient_ref: str | None
    risk_probability: float = Field(description="Estimated 10-year probability (0-1)")
    risk_category: RiskCategory
    model_version: str
    disclaimer: str = DISCLAIMER


class HistoryItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    patient_ref: str | None
    risk_probability: float
    risk_category: RiskCategory
    model_version: str


class History(BaseModel):
    username: str
    count: int
    items: list[HistoryItem]
    disclaimer: str = DISCLAIMER
