from contextlib import asynccontextmanager
from typing import Literal

import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException, Request
from pydantic import BaseModel, Field
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

FEATURES = ["age", "income", "experience"]


def train_demo_model():
    # TRAINING CODE — in a real project this lives in train.py / a notebook,
    # and the API only loads the saved artifact. Here we train a tiny model
    # on synthetic data so the example is self-contained.
    rng = np.random.default_rng(42)
    X = pd.DataFrame({
        "age": rng.integers(21, 65, 500),
        "income": rng.integers(15_000, 150_000, 500),
        "experience": rng.integers(0, 40, 500),
    })
    y = ((X["income"] / 1000 + X["experience"] * 2 + rng.normal(0, 10, 500)) > 80).astype(int)
    return make_pipeline(StandardScaler(), LogisticRegression()).fit(X[FEATURES], y)


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.model = train_demo_model()   # load ONCE at startup
    app.state.model_version = "1.0"
    yield
    app.state.model = None                 # cleanup on shutdown


app = FastAPI(lifespan=lifespan)


class LoanApplication(BaseModel):
    age: int = Field(ge=18, le=100)
    income: float = Field(gt=0)
    experience: int = Field(ge=0, le=60)


class Prediction(BaseModel):
    prediction: int
    prediction_label: Literal["Approved", "Rejected"]
    probability: float
    model_version: str


@app.post("/predict")
def predict(data: LoanApplication, request: Request) -> Prediction:
    model = request.app.state.model
    if model is None:
        raise HTTPException(status_code=503, detail="Model not loaded")
    row = pd.DataFrame([data.model_dump()], columns=FEATURES)  # same column order as training
    proba = float(model.predict_proba(row)[0, 1])
    pred = int(proba >= 0.5)
    return Prediction(
        prediction=pred,
        prediction_label="Approved" if pred else "Rejected",
        probability=round(proba, 3),
        model_version=request.app.state.model_version,
    )
