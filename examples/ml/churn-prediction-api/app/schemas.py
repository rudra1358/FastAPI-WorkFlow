from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from risk import RiskLevel

Contract = Literal["month_to_month", "one_year", "two_year"]
PaymentMethod = Literal["electronic_check", "credit_card", "bank_transfer", "mailed_check"]
InternetService = Literal["dsl", "fiber_optic", "none"]


class Customer(BaseModel):
    model_config = ConfigDict(extra="forbid", json_schema_extra={"examples": [{
        "customer_id": "C-1001", "tenure_months": 3, "monthly_charges": 95.5,
        "num_support_tickets": 4, "senior_citizen": False, "tech_support": False,
        "paperless_billing": True, "contract": "month_to_month",
        "payment_method": "electronic_check", "internet_service": "fiber_optic",
    }]})

    customer_id: str = Field(min_length=1, max_length=64)
    tenure_months: int = Field(ge=0, le=600, description="Months as a customer")
    monthly_charges: float = Field(ge=0, le=1_000)
    num_support_tickets: int = Field(ge=0, le=100, description="Tickets in the last 6 months")
    senior_citizen: bool
    tech_support: bool
    paperless_billing: bool
    contract: Contract
    payment_method: PaymentMethod
    internet_service: InternetService


class ChurnResult(BaseModel):
    customer_id: str
    churn_probability: float = Field(ge=0, le=1)
    risk_level: RiskLevel
    recommended_action: str
    model_version: str


class BatchRequest(BaseModel):
    customers: list[Customer] = Field(min_length=1)


class PredictionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    customer_id: str
    churn_probability: float
    risk_level: RiskLevel
    model_version: str


class DashboardSummary(BaseModel):
    total_predictions: int
    customers: int
    by_risk_level: dict[str, int]
    avg_churn_probability: float
    top_risk_customers: list[PredictionOut]
