"""Aggregate statistics over stored predictions (computed by the database)."""
from sqlalchemy import case, func, select
from sqlalchemy.orm import Session

from app.database import PredictionRecord
from app.model import FraudModel
from app.schemas import MonitoringStats

BUCKETS = [(0.0, 0.2), (0.2, 0.4), (0.4, 0.6), (0.6, 0.8), (0.8, 1.01)]


def compute_stats(db: Session, model: FraudModel) -> MonitoringStats:
    P = PredictionRecord
    total, frauds, avg_p, avg_ms, last = db.execute(
        select(
            func.count(P.id),
            func.sum(case((P.is_fraud, 1), else_=0)),
            func.avg(P.fraud_probability),
            func.avg(P.latency_ms),
            func.max(P.created_at),
        )
    ).one()
    buckets = {}
    for low, high in BUCKETS:
        n = db.scalar(select(func.count(P.id)).where(
            P.fraud_probability >= low, P.fraud_probability < high))
        buckets[f"{low:.1f}-{min(high, 1.0):.1f}"] = n

    fraud_rate = (frauds or 0) / total if total else 0.0
    expected = model.metadata["training_fraud_rate"]
    alerts = []
    # Simple drift alarm: flagged rate far above what we saw in training
    if total >= 50 and fraud_rate > 3 * expected:
        alerts.append(f"Fraud rate {fraud_rate:.1%} is more than 3x the training rate {expected:.1%}")
    return MonitoringStats(
        total_predictions=total,
        fraud_predictions=frauds or 0,
        fraud_rate=round(fraud_rate, 4),
        training_fraud_rate=expected,
        avg_fraud_probability=round(avg_p or 0.0, 4),
        avg_latency_ms=round(avg_ms or 0.0, 2),
        probability_buckets=buckets,
        last_prediction_at=last,
        model_version=model.version,
        threshold=model.threshold,
        alerts=alerts,
    )
