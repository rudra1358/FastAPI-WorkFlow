from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

MerchantCategory = Literal["grocery", "restaurants", "fuel", "fashion",
                           "electronics", "travel", "online_gaming"]


class Transaction(BaseModel):
    model_config = ConfigDict(extra="forbid", json_schema_extra={"examples": [{
        "transaction_id": "tx-1001", "amount": 899.0, "hour": 3,
        "distance_from_home_km": 2400.0, "txn_count_last_24h": 7, "account_age_days": 20,
        "is_foreign": True, "card_present": False, "merchant_category": "electronics",
    }]})

    transaction_id: str | None = Field(default=None, max_length=64)
    amount: float = Field(gt=0, le=100_000, description="Amount in USD")
    hour: int = Field(ge=0, le=23, description="Hour of day (0-23)")
    distance_from_home_km: float = Field(ge=0, le=20_000)
    txn_count_last_24h: int = Field(ge=0, le=1_000)
    account_age_days: int = Field(ge=0, le=36_500)
    is_foreign: bool
    card_present: bool
    merchant_category: MerchantCategory


class FraudPrediction(BaseModel):
    prediction_id: int
    transaction_id: str | None
    fraud_probability: float
    is_fraud: bool
    threshold: float
    model_version: str


class PredictionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)  # build from SQLAlchemy objects

    id: int
    created_at: datetime
    transaction_id: str | None
    amount: float
    merchant_category: str
    fraud_probability: float
    is_fraud: bool
    threshold: float
    model_version: str
    latency_ms: float


class MonitoringStats(BaseModel):
    total_predictions: int
    fraud_predictions: int
    fraud_rate: float
    training_fraud_rate: float
    avg_fraud_probability: float
    avg_latency_ms: float
    probability_buckets: dict[str, int]
    last_prediction_at: datetime | None
    model_version: str
    threshold: float
    alerts: list[str]
