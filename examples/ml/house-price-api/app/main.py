"""SERVING code:  fastapi dev app/main.py"""
from contextlib import asynccontextmanager
from typing import Annotated

import pandas as pd
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware

from app.config import Settings
from app.model import ModelBundle, load_model
from app.schemas import BatchRequest, BatchResponse, HouseFeatures, PricePrediction
from features import ENGINEERED, add_engineered_features

settings = Settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.model = load_model(Settings().model_dir)
    yield
    app.state.model = None


app = FastAPI(title="House Price API", version="1.0.0", lifespan=lifespan,
              description="Predicts house prices. Model trained on SYNTHETIC data.")
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins,
                   allow_methods=["GET", "POST"], allow_headers=["*"])


def get_model(request: Request) -> ModelBundle:
    return request.app.state.model


ModelDep = Annotated[ModelBundle, Depends(get_model)]


def to_frame(houses: list[HouseFeatures], model: ModelBundle) -> pd.DataFrame:
    # Raw columns only, in training order. The PIPELINE does feature engineering,
    # scaling and one-hot encoding exactly as it did during training.
    df = pd.DataFrame([h.model_dump() for h in houses])
    return df[model.metadata["raw_features"]]


@app.get("/health")
def health(model: ModelDep) -> dict:
    return {"status": "ok", "model_version": model.version}


@app.get("/model/info")
def model_info(model: ModelDep) -> dict:
    keys = ["model_name", "model_version", "algorithm", "raw_features",
            "engineered_features", "categories", "metrics_test", "trained_at"]
    return {k: model.metadata[k] for k in keys}


@app.post("/predict", response_model=PricePrediction)
def predict(house: HouseFeatures, model: ModelDep) -> PricePrediction:
    X = to_frame([house], model)
    price = float(model.pipeline.predict(X)[0])
    # Only for display: show the learner what the pipeline computed internally
    engineered = add_engineered_features(X)[ENGINEERED].iloc[0]
    return PricePrediction(
        predicted_price=round(max(price, 0), -2),  # prices can't be negative
        typical_error=model.metadata["metrics_test"]["mae"],
        engineered_features={k: round(float(v), 3) for k, v in engineered.items()},
        model_version=model.version,
    )


@app.post("/predict/batch", response_model=BatchResponse)
def predict_batch(body: BatchRequest, model: ModelDep) -> BatchResponse:
    if len(body.houses) > settings.max_batch_size:
        raise HTTPException(413, f"At most {settings.max_batch_size} houses per request")
    prices = model.pipeline.predict(to_frame(body.houses, model))
    return BatchResponse(predictions=[round(max(float(p), 0), -2) for p in prices],
                         model_version=model.version)
