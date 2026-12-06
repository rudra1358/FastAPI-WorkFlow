"""SERVING code for the fraud model:  fastapi dev app/main.py"""
import logging
import time
from contextlib import asynccontextmanager
from typing import Annotated

import pandas as pd
from fastapi import Depends, FastAPI, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import Settings
from app.database import PredictionRecord, get_db, make_session_factory
from app.logging_config import setup_logging
from app.model import FraudModel, load_model
from app.monitoring import compute_stats
from app.schemas import FraudPrediction, MonitoringStats, PredictionOut, Transaction

logger = logging.getLogger("fraud_api")
settings = Settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    setup_logging()
    cfg = Settings()
    app.state.model = load_model(cfg.model_dir, cfg.fraud_threshold)
    app.state.session_factory = make_session_factory(cfg.database_url)
    logger.info("startup", extra={"fields": {
        "model_version": app.state.model.version, "threshold": app.state.model.threshold}})
    yield
    logger.info("shutdown")


app = FastAPI(title="Fraud Detection API", version="1.0.0", lifespan=lifespan,
              description="Real-time fraud scoring. Model trained on SYNTHETIC transactions.")
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins,
                   allow_methods=["GET", "POST"], allow_headers=["*"])


def get_model(request: Request) -> FraudModel:
    return request.app.state.model


ModelDep = Annotated[FraudModel, Depends(get_model)]
DbDep = Annotated[Session, Depends(get_db)]


@app.get("/health")
def health(model: ModelDep) -> dict:
    return {"status": "ok", "model_version": model.version, "threshold": model.threshold}


@app.get("/model/info")
def model_info(model: ModelDep) -> dict:
    keys = ["model_name", "model_version", "algorithm", "features", "decision_threshold",
            "threshold_rule", "training_fraud_rate", "baseline_accuracy_test", "metrics_test"]
    return {**{k: model.metadata[k] for k in keys}, "active_threshold": model.threshold}


@app.post("/predict", response_model=FraudPrediction)
def predict(tx: Transaction, model: ModelDep, db: DbDep) -> FraudPrediction:
    start = time.perf_counter()
    X = pd.DataFrame([tx.model_dump(exclude={"transaction_id"})])[model.features]
    probability = round(float(model.pipeline.predict_proba(X)[0, 1]), 4)  # column 1 = "fraud"
    is_fraud = probability >= model.threshold                     # the DECISION
    latency_ms = (time.perf_counter() - start) * 1000

    record = PredictionRecord(
        transaction_id=tx.transaction_id, amount=tx.amount,
        merchant_category=tx.merchant_category, features=tx.model_dump(),
        fraud_probability=probability, is_fraud=is_fraud, threshold=model.threshold,
        model_version=model.version, latency_ms=round(latency_ms, 2),
    )
    db.add(record)
    db.commit()

    # Structured log line. We log ids and scores, NOT full card/customer data.
    logger.info("prediction", extra={"fields": {
        "prediction_id": record.id, "transaction_id": tx.transaction_id,
        "fraud_probability": probability, "is_fraud": is_fraud,
        "threshold": model.threshold, "model_version": model.version,
        "latency_ms": round(latency_ms, 2)}})

    return FraudPrediction(
        prediction_id=record.id, transaction_id=tx.transaction_id,
        fraud_probability=probability, is_fraud=is_fraud,
        threshold=model.threshold, model_version=model.version,
    )


@app.get("/predictions", response_model=list[PredictionOut])
def list_predictions(
    db: DbDep,
    limit: Annotated[int, Query(ge=1, le=500)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
    only_fraud: bool = False,
) -> list[PredictionRecord]:
    stmt = select(PredictionRecord).order_by(PredictionRecord.id.desc())
    if only_fraud:
        stmt = stmt.where(PredictionRecord.is_fraud)
    return list(db.scalars(stmt.offset(offset).limit(limit)))


@app.get("/monitoring/stats", response_model=MonitoringStats)
def monitoring_stats(db: DbDep, model: ModelDep) -> MonitoringStats:
    return compute_stats(db, model)
