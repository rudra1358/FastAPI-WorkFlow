"""SERVING code for the churn model:  fastapi dev app/main.py"""
from contextlib import asynccontextmanager
from typing import Annotated

import pandas as pd
from fastapi import Depends, FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.config import Settings
from app.database import ChurnPrediction, get_db, make_session_factory
from app.model import ChurnModel, load_model
from app.schemas import (BatchRequest, ChurnResult, Customer, DashboardSummary,
                         PredictionOut)
from risk import RECOMMENDED_ACTIONS, RiskLevel, risk_level

settings = Settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    cfg = Settings()
    app.state.model = load_model(cfg.model_dir)
    app.state.session_factory = make_session_factory(cfg.database_url)
    yield


app = FastAPI(title="Customer Churn API", version="1.0.0", lifespan=lifespan,
              description="Churn probability + risk level. Model trained on SYNTHETIC data.")
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins,
                   allow_methods=["GET", "POST"], allow_headers=["*"])


def get_model(request: Request) -> ChurnModel:
    return request.app.state.model


ModelDep = Annotated[ChurnModel, Depends(get_model)]
DbDep = Annotated[Session, Depends(get_db)]


def score(customers: list[Customer], model: ChurnModel, db: Session) -> list[ChurnResult]:
    """Predict for one or many customers in ONE predict_proba call, then store results."""
    X = pd.DataFrame([c.model_dump(exclude={"customer_id"}) for c in customers])[model.features]
    probabilities = model.pipeline.predict_proba(X)[:, 1]
    results = []
    for customer, p in zip(customers, probabilities):
        p = round(float(p), 4)
        level = risk_level(p, model.risk_thresholds)
        db.add(ChurnPrediction(customer_id=customer.customer_id, churn_probability=p,
                               risk_level=level, model_version=model.version,
                               features=customer.model_dump(exclude={"customer_id"})))
        results.append(ChurnResult(customer_id=customer.customer_id, churn_probability=p,
                                   risk_level=level,
                                   recommended_action=RECOMMENDED_ACTIONS[level],
                                   model_version=model.version))
    db.commit()
    return results


@app.get("/health")
def health(model: ModelDep) -> dict:
    return {"status": "ok", "model_version": model.version}


@app.get("/model/info")
def model_info(model: ModelDep) -> dict:
    keys = ["model_version", "algorithm", "features", "categories", "encoded_features",
            "risk_thresholds", "risk_band_test", "metrics_test"]
    return {k: model.metadata[k] for k in keys}


@app.post("/predict", response_model=ChurnResult)
def predict(customer: Customer, model: ModelDep, db: DbDep) -> ChurnResult:
    return score([customer], model, db)[0]


@app.post("/predict/batch", response_model=list[ChurnResult])
def predict_batch(body: BatchRequest, model: ModelDep, db: DbDep) -> list[ChurnResult]:
    if len(body.customers) > settings.max_batch_size:
        raise HTTPException(413, f"At most {settings.max_batch_size} customers per request")
    return score(body.customers, model, db)


@app.get("/predictions", response_model=list[PredictionOut])
def list_predictions(
    db: DbDep,
    risk: RiskLevel | None = None,
    limit: Annotated[int, Query(ge=1, le=500)] = 50,
) -> list[ChurnPrediction]:
    stmt = select(ChurnPrediction).order_by(ChurnPrediction.id.desc()).limit(limit)
    if risk:
        stmt = stmt.where(ChurnPrediction.risk_level == risk)
    return list(db.scalars(stmt))


@app.get("/customers/{customer_id}/predictions", response_model=list[PredictionOut])
def customer_history(customer_id: str, db: DbDep) -> list[ChurnPrediction]:
    rows = list(db.scalars(select(ChurnPrediction)
                           .where(ChurnPrediction.customer_id == customer_id)
                           .order_by(ChurnPrediction.id.desc())))
    if not rows:
        raise HTTPException(404, f"No predictions for customer '{customer_id}'")
    return rows


@app.get("/dashboard/summary", response_model=DashboardSummary)
def dashboard_summary(db: DbDep) -> DashboardSummary:
    # Only the LATEST prediction per customer counts for the dashboard
    latest_ids = select(func.max(ChurnPrediction.id)).group_by(ChurnPrediction.customer_id)
    latest = select(ChurnPrediction).where(ChurnPrediction.id.in_(latest_ids))

    rows = list(db.scalars(latest))
    counts = {"low": 0, "medium": 0, "high": 0}
    for r in rows:
        counts[r.risk_level] += 1
    top = sorted(rows, key=lambda r: r.churn_probability, reverse=True)[:10]
    return DashboardSummary(
        total_predictions=db.scalar(select(func.count(ChurnPrediction.id))),
        customers=len(rows),
        by_risk_level=counts,
        avg_churn_probability=round(sum(r.churn_probability for r in rows) / len(rows), 4) if rows else 0.0,
        top_risk_customers=top,
    )
