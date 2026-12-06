"""Turning a churn probability into a business-friendly risk level.

Shared by train.py (to evaluate the bands) and the API (to label predictions).
The thresholds used by the API come from metadata.json, so training and
serving always agree.
"""
from typing import Literal

RiskLevel = Literal["low", "medium", "high"]

# probability < 0.30 -> low, 0.30-0.60 -> medium, >= 0.60 -> high
DEFAULT_THRESHOLDS = {"medium": 0.30, "high": 0.60}

RECOMMENDED_ACTIONS: dict[str, str] = {
    "low": "No action needed",
    "medium": "Send a personalised email offer",
    "high": "Call the customer with a retention offer",
}


def risk_level(probability: float, thresholds: dict[str, float] = DEFAULT_THRESHOLDS) -> RiskLevel:
    if probability >= thresholds["high"]:
        return "high"
    if probability >= thresholds["medium"]:
        return "medium"
    return "low"
