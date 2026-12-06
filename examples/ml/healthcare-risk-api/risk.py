"""Shared by training and serving: risk categories and the disclaimer."""
from typing import Literal

RiskCategory = Literal["low", "moderate", "high"]
DEFAULT_THRESHOLDS = {"moderate": 0.10, "high": 0.20}

DISCLAIMER = (
    "This is a decision-support estimate from a model trained on SYNTHETIC data. "
    "It is NOT a medical diagnosis and must not replace assessment by a qualified clinician."
)


def risk_category(probability: float, thresholds: dict[str, float] = DEFAULT_THRESHOLDS) -> RiskCategory:
    if probability >= thresholds["high"]:
        return "high"
    if probability >= thresholds["moderate"]:
        return "moderate"
    return "low"
