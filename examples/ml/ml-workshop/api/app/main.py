"""Steps 9-21 and 26: the FastAPI serving app.

Run:  fastapi dev app/main.py   (from the api/ folder)
"""
import logging
import time
import uuid
from contextlib import asynccontextmanager
from typing import Annotated

import pandas as pd
from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import Settings
from app.model import LoanModel, load_model
from app.monitoring import Metrics
from app.schemas import ErrorResponse, LoanApplication, LoanDecision

logger = logging.getLogger("loan_api")
settings = Settings()


# ---- Step 11: load the model once, at startup ---------------------------------
@asynccontextmanager
async def lifespan(app: FastAPI):
    cfg = Settings()
    logging.basicConfig(level=cfg.log_level,
                        format="%(asctime)s %(levelname)s %(name)s %(message)s")
    app.state.model = load_model(cfg.model_dir)
    app.state.metrics = Metrics()
    yield
    logger.info("Shutting down")


app = FastAPI(title="Loan Approval API", version="1.0.0", lifespan=lifespan,
              description="Workshop API. Model trained on SYNTHETIC loan applications.")

# ---- Step 20/25: allow the frontend's origin -----------------------------------
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins,
                   allow_methods=["GET", "POST"], allow_headers=["*"])


# ---- Step 21: request id + logging + timing for EVERY request ------------------
@app.middleware("http")
async def log_requests(request: Request, call_next):
    request_id = request.headers.get("X-Request-ID", uuid.uuid4().hex[:12])
    request.state.request_id = request_id
    start = time.perf_counter()
    response = await call_next(request)
    latency_ms = (time.perf_counter() - start) * 1000
    response.headers["X-Request-ID"] = request_id
    if hasattr(request.app.state, "metrics"):
        request.app.state.metrics.record_request(response.status_code, latency_ms)
    logger.info("request_id=%s method=%s path=%s status=%s latency_ms=%.1f",
                request_id, request.method, request.url.path, response.status_code, latency_ms)
    return response


# ---- Step 21: unexpected errors -> clean JSON instead of a stack trace ----------
@app.exception_handler(Exception)
async def unhandled_error(request: Request, exc: Exception) -> JSONResponse:
    request_id = getattr(request.state, "request_id", None)
    logger.exception("Unhandled error request_id=%s", request_id)  # full trace in the LOG only
    return JSONResponse(status_code=500, content={
        "detail": "Internal error while processing the request", "request_id": request_id})


def get_model(request: Request) -> LoanModel:
    return request.app.state.model


ModelDep = Annotated[LoanModel, Depends(get_model)]


@app.get("/health")
def health(model: ModelDep) -> dict:
    return {"status": "ok", "model_version": model.version}


@app.get("/model/info")
def model_info(model: ModelDep) -> dict:
    keys = ["model_name", "model_version", "algorithm", "features", "categories",
            "decision_threshold", "metrics_test", "trained_at"]
    return {k: model.metadata[k] for k in keys}


# ---- Steps 13-17: the prediction endpoint ---------------------------------------
@app.post("/predict", response_model=LoanDecision,
          responses={500: {"model": ErrorResponse}})
def predict(application: LoanApplication, model: ModelDep, request: Request) -> LoanDecision:
    # Step 14: FastAPI + Pydantic already validated the body (422 if invalid).
    # Step 15: one-row DataFrame with the RAW training columns; the saved pipeline
    #          does imputation, feature engineering, scaling and encoding.
    X = pd.DataFrame([application.model_dump()])[model.features]
    # Step 16: generate the prediction
    probability = round(float(model.pipeline.predict_proba(X)[0, 1]), 4)
    approved = probability >= model.threshold
    request.app.state.metrics.record_prediction(approved)
    logger.info("prediction request_id=%s probability=%.4f approved=%s",
                request.state.request_id, probability, approved)
    # Step 17: return JSON (validated by response_model)
    return LoanDecision(approved=approved, approval_probability=probability,
                        threshold=model.threshold, model_version=model.version)


# ---- Step 26: monitoring ---------------------------------------------------------
@app.get("/monitoring/metrics")
def metrics(request: Request, model: ModelDep) -> dict:
    return request.app.state.metrics.snapshot(model.metadata["training_approval_rate"])
