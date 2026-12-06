"""The generic prediction endpoint - one route serves every registered model."""
import time
import uuid
from typing import Annotated, Any

import pandas as pd
from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from pydantic import ValidationError

from app.auth import AnyUser
from app.cache import cache_key
from app.config import Settings, get_settings
from app.db import DbSession
from app.loader import LoadedModel
from app.metrics import CACHE_HITS, LATENCY, PREDICTIONS
from app.models import PredictionLog
from app.registry import resolve
from app.routers.models import VersionRef
from app.schemas import PredictionItem, PredictRequest, PredictResponse

router = APIRouter(tags=["predictions"])


def validate_instances(loaded: LoadedModel, instances: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Validate every instance against the model's dynamic schema; collect ALL errors."""
    clean, errors = [], []
    for i, instance in enumerate(instances):
        try:
            clean.append(loaded.input_model.model_validate(instance).model_dump())
        except ValidationError as exc:
            for err in exc.errors(include_url=False):
                errors.append({**err, "loc": ("body", "instances", i, *err["loc"])})
    if errors:
        raise RequestValidationError(errors)  # FastAPI turns this into its normal 422 response
    return clean


def run_model(loaded: LoadedModel, rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
    # A DataFrame with the declared column order = exactly what the model saw in training.
    frame = pd.DataFrame(rows, columns=loaded.feature_names)
    estimator = loaded.estimator
    if loaded.metadata.task == "classification" and hasattr(estimator, "predict_proba"):
        probabilities = estimator.predict_proba(frame)
        classes = [str(c) for c in estimator.classes_]
        return [
            {
                "prediction": classes[int(p.argmax())],
                "probabilities": {c: round(float(v), 4) for c, v in zip(classes, p)},
            }
            for p in probabilities
        ]
    return [{"prediction": round(float(v), 4) if loaded.metadata.task == "regression" else str(v)} for v in estimator.predict(frame)]


@router.post("/models/{name}/versions/{version}/predict")
def predict(
    name: str,
    version: VersionRef,
    body: PredictRequest,
    user: AnyUser,
    db: DbSession,
    request: Request,
    settings: Annotated[Settings, Depends(get_settings)],
) -> PredictResponse:
    started = time.perf_counter()
    if len(body.instances) > settings.max_batch_size:
        raise HTTPException(status.HTTP_413_CONTENT_TOO_LARGE, f"At most {settings.max_batch_size} instances per request.")
    mv = resolve(db, name, version)  # "production" -> concrete version number
    labels = {"model": mv.name, "version": str(mv.version)}
    loaded = request.app.state.model_cache.get(mv)

    try:
        rows = validate_instances(loaded, body.instances)
    except RequestValidationError:
        PREDICTIONS.labels(**labels, status="invalid").inc(len(body.instances))
        raise

    # 1) Cache lookup per instance.
    cache = request.app.state.prediction_cache
    keys = [cache_key(mv.name, mv.version, row) for row in rows]
    outputs: list[dict | None] = [cache.get(k) for k in keys]
    misses = [i for i, out in enumerate(outputs) if out is None]

    # 2) Run the model once for all cache misses (batched = fast).
    request_id = str(uuid.uuid4())
    if misses:
        t0 = time.perf_counter()
        try:
            fresh = run_model(loaded, [rows[i] for i in misses])
        except Exception as exc:  # a broken model must not crash the server or leak a stack trace
            elapsed = (time.perf_counter() - started) * 1000
            db.add_all(
                PredictionLog(request_id=request_id, model_version_id=mv.id, model_name=mv.name, model_version=mv.version,
                              client=user.name, input=row, output=None, status="error", error=repr(exc)[:500], latency_ms=elapsed)
                for row in rows
            )
            db.commit()
            PREDICTIONS.labels(**labels, status="error").inc(len(rows))
            raise HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, "The model failed to produce a prediction.") from None
        LATENCY.labels(**labels).observe(time.perf_counter() - t0)
        for i, out in zip(misses, fresh):
            outputs[i] = out
            cache.set(keys[i], out)

    # 3) Log every prediction (needed for monitoring, audits and feedback).
    latency_ms = round((time.perf_counter() - started) * 1000, 2)
    logs = [
        PredictionLog(request_id=request_id, model_version_id=mv.id, model_name=mv.name, model_version=mv.version,
                      client=user.name, input=row, output=out, status="ok", latency_ms=latency_ms, cached=i not in misses)
        for i, (row, out) in enumerate(zip(rows, outputs))
    ]
    db.add_all(logs)
    db.commit()
    PREDICTIONS.labels(**labels, status="ok").inc(len(rows))
    if hits := len(rows) - len(misses):
        CACHE_HITS.labels(**labels).inc(hits)

    return PredictResponse(
        model=mv.name,
        version=mv.version,
        request_id=request_id,
        latency_ms=latency_ms,
        predictions=[PredictionItem(prediction_id=log.id, cached=log.cached, **log.output) for log in logs],
    )
