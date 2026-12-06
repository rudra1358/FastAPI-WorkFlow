"""Sentiment analysis API - serving code only (training lives in train.py)."""
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated

from fastapi import Depends, FastAPI, Request
from fastapi.responses import FileResponse

from app.backends.base import SentimentBackend
from app.config import Settings, get_settings
from app.schemas import (
    BatchPredictRequest,
    BatchPredictResponse,
    ModelInfo,
    PredictRequest,
    PredictResponse,
    SentimentResult,
)

FRONTEND = Path(__file__).resolve().parent.parent / "frontend" / "index.html"


def load_backend(settings: Settings) -> SentimentBackend:
    if settings.sentiment_backend == "transformers":
        from app.backends.transformers_backend import TransformersSentimentBackend  # heavy import, only if used

        return TransformersSentimentBackend(settings.transformers_model)
    from app.backends.sklearn_backend import SklearnSentimentBackend

    return SklearnSentimentBackend(settings.model_path)


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.backend = load_backend(get_settings())  # load once at startup
    yield


app = FastAPI(title="Sentiment Analysis API", version="1.0.0", lifespan=lifespan)


def get_backend(request: Request) -> SentimentBackend:
    return request.app.state.backend


BackendDep = Annotated[SentimentBackend, Depends(get_backend)]


def to_result(text: str, probabilities: dict[str, float]) -> SentimentResult:
    label = max(probabilities, key=probabilities.get)  # the label with the highest probability
    return SentimentResult(
        text=text,
        label=label,
        confidence=round(probabilities[label], 4),
        probabilities={k: round(v, 4) for k, v in probabilities.items()},
    )


@app.get("/", include_in_schema=False)
def frontend() -> FileResponse:
    return FileResponse(FRONTEND)


@app.get("/health")
def health(backend: BackendDep) -> dict[str, str]:
    return {"status": "ok", "backend": backend.name}


@app.get("/model-info")
def model_info(backend: BackendDep) -> ModelInfo:
    return ModelInfo(
        backend=backend.name,
        model_version=backend.model_version,
        labels=backend.labels,
        metrics=backend.metrics,
        notes=backend.notes,
    )


# Plain `def` (not async): prediction is CPU work, so FastAPI runs it in a thread pool.
@app.post("/predict")
def predict(body: PredictRequest, backend: BackendDep) -> PredictResponse:
    probabilities = backend.predict_proba([body.text])[0]
    result = to_result(body.text, probabilities)
    return PredictResponse(**result.model_dump(), backend=backend.name, model_version=backend.model_version)


@app.post("/predict/batch")
def predict_batch(body: BatchPredictRequest, backend: BackendDep) -> BatchPredictResponse:
    all_probabilities = backend.predict_proba(body.texts)  # ONE call for the whole batch
    results = [to_result(t, p) for t, p in zip(body.texts, all_probabilities)]
    return BatchPredictResponse(
        backend=backend.name, model_version=backend.model_version, count=len(results), results=results
    )
