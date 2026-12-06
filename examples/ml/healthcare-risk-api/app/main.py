"""SERVING code:  fastapi dev app/main.py
Decision-support demo - NOT a medical device. See DISCLAIMER in risk.py."""
from contextlib import asynccontextmanager
from typing import Annotated

import pandas as pd
from fastapi import Depends, FastAPI, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import CurrentUser
from app.config import Settings
from app.database import RiskPrediction, get_db, make_session_factory
from app.model import RiskModel, load_model
from app.schemas import History, PatientData, RiskResult
from risk import DISCLAIMER, risk_category

settings = Settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    cfg = Settings()
    app.state.model = load_model(cfg.model_dir)
    app.state.session_factory = make_session_factory(cfg.database_url)
    yield


app = FastAPI(
    title="Heart Risk Decision-Support API",
    version="1.0.0",
    lifespan=lifespan,
    description=f"**{DISCLAIMER}**",
)
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins,
                   allow_methods=["GET", "POST"], allow_headers=["X-API-Key", "Content-Type"])


def get_model(request: Request) -> RiskModel:
    return request.app.state.model


ModelDep = Annotated[RiskModel, Depends(get_model)]
DbDep = Annotated[Session, Depends(get_db)]


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


@app.get("/model/info")
def model_info(model: ModelDep) -> dict:
    keys = ["model_version", "algorithm", "intended_use", "features", "risk_thresholds",
            "metrics_test", "risk_categories_test", "data"]
    return {**{k: model.metadata[k] for k in keys}, "disclaimer": DISCLAIMER}


@app.get("/me")
def me(user: CurrentUser) -> dict:
    return {"username": user.username, "member_since": user.created_at}


@app.post("/predict", response_model=RiskResult)
def predict(patient: PatientData, user: CurrentUser, model: ModelDep, db: DbDep) -> RiskResult:
    inputs = patient.model_dump(exclude={"patient_ref"})
    X = pd.DataFrame([inputs])[model.features]
    probability = round(float(model.pipeline.predict_proba(X)[0, 1]), 4)
    category = risk_category(probability, model.metadata["risk_thresholds"])

    record = RiskPrediction(user_id=user.id, patient_ref=patient.patient_ref, inputs=inputs,
                            risk_probability=probability, risk_category=category,
                            model_version=model.version)
    db.add(record)
    db.commit()
    return RiskResult(prediction_id=record.id, patient_ref=patient.patient_ref,
                      risk_probability=probability, risk_category=category,
                      model_version=model.version)


@app.get("/me/predictions", response_model=History)
def my_predictions(
    user: CurrentUser,
    db: DbDep,
    limit: Annotated[int, Query(ge=1, le=200)] = 20,
) -> History:
    # The WHERE clause is the security boundary: users only ever see their own rows
    rows = list(db.scalars(select(RiskPrediction)
                           .where(RiskPrediction.user_id == user.id)
                           .order_by(RiskPrediction.id.desc()).limit(limit)))
    return History(username=user.username, count=len(rows), items=rows)
