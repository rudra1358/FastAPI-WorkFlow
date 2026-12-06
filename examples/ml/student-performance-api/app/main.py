"""INFERENCE / SERVING code. Start with:  fastapi dev app/main.py"""
from contextlib import asynccontextmanager
from typing import Annotated

import pandas as pd
from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.config import Settings
from app.model import ModelBundle, load_model
from app.schemas import ModelInfo, ScorePrediction, StudentFeatures

settings = Settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Runs ONCE at startup: load the model into memory, not on every request.
    app.state.model = load_model(Settings().model_dir)
    yield
    # Runs once at shutdown.
    app.state.model = None


app = FastAPI(
    title="Student Performance API",
    description="Predicts a student's final exam score (0-100). Model trained on synthetic data.",
    version="1.0.0",
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


def get_model(request: Request) -> ModelBundle:
    return request.app.state.model


ModelDep = Annotated[ModelBundle, Depends(get_model)]


@app.get("/health")
def health(model: ModelDep) -> dict:
    return {"status": "ok", "model_loaded": model is not None}


@app.get("/model/info", response_model=ModelInfo)
def model_info(model: ModelDep) -> dict:
    return model.metadata


@app.post("/predict", response_model=ScorePrediction)
def predict(student: StudentFeatures, model: ModelDep) -> ScorePrediction:
    # 1. Pydantic already validated the input (FastAPI returns 422 otherwise).
    # 2. Build a one-row DataFrame with columns in the SAME order as training.
    row = pd.DataFrame([student.model_dump()])[model.features].astype(float)
    # 3. Predict. The pipeline applies the same scaling that was used in training.
    raw = float(model.pipeline.predict(row)[0])
    # 4. A linear model can go below 0 or above 100 -> clip to the valid range.
    low, high = model.metadata["target_range"]
    clipped = min(max(raw, low), high)
    return ScorePrediction(
        predicted_score=round(clipped, 1),
        raw_prediction=round(raw, 2),
        was_clipped=clipped != raw,
        model_version=model.version,
    )
