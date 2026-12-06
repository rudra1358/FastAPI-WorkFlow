"""Feedback (ground truth), per-version performance stats, health and Prometheus metrics."""
import statistics
from datetime import UTC, datetime

from fastapi import APIRouter, HTTPException, Request, Response, status
from prometheus_client import CONTENT_TYPE_LATEST, generate_latest
from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.auth import AnyUser
from app.db import DbSession
from app.metrics import LIVE_ACCURACY
from app.models import ModelVersion, PredictionLog
from app.registry import resolve
from app.routers.models import VersionRef
from app.schemas import FeedbackIn, FeedbackOut, VersionStats

router = APIRouter(tags=["monitoring"])


def compute_stats(db: Session, mv: ModelVersion) -> VersionStats:
    rows = db.scalars(select(PredictionLog).where(PredictionLog.model_version_id == mv.id)).all()
    ok = [r for r in rows if r.status == "ok"]
    latencies = sorted(r.latency_ms for r in ok)
    labelled = [r for r in ok if r.actual is not None]
    accuracy = mae = None
    if labelled and mv.task == "classification":
        accuracy = round(sum(str(r.output["prediction"]) == str(r.actual) for r in labelled) / len(labelled), 4)
    if labelled and mv.task == "regression":
        mae = round(statistics.fmean(abs(float(r.output["prediction"]) - float(r.actual)) for r in labelled), 4)
    return VersionStats(
        model=mv.name,
        version=mv.version,
        predictions=len(rows),
        errors=len(rows) - len(ok),
        error_rate=round((len(rows) - len(ok)) / len(rows), 4) if rows else 0.0,
        avg_latency_ms=round(statistics.fmean(latencies), 2) if latencies else None,
        # p95: 95% of requests were faster than this. Averages hide slow outliers; percentiles don't.
        p95_latency_ms=latencies[min(len(latencies) - 1, int(0.95 * len(latencies)))] if latencies else None,
        cache_hit_rate=round(sum(r.cached for r in ok) / len(ok), 4) if ok else None,
        feedback_count=len(labelled),
        live_accuracy=accuracy,
        live_mae=mae,
    )


@router.get("/models/{name}/versions/{version}/stats")
def version_stats(name: str, version: VersionRef, user: AnyUser, db: DbSession) -> VersionStats:
    return compute_stats(db, resolve(db, name, version))


@router.post("/predictions/{prediction_id}/feedback")
def feedback(prediction_id: int, body: FeedbackIn, user: AnyUser, db: DbSession) -> FeedbackOut:
    log = db.get(PredictionLog, prediction_id)
    if log is None or log.status != "ok":
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Prediction not found.")
    mv = db.get(ModelVersion, log.model_version_id)
    if mv.task == "classification":
        classes = mv.metadata_json.get("classes") or []
        if classes and str(body.actual) not in classes:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, f"actual must be one of {classes}")
        correct = str(log.output["prediction"]) == str(body.actual)
    else:
        if not isinstance(body.actual, float | int):
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "actual must be a number for regression models")
        correct = None
    log.actual = body.actual
    log.feedback_at = datetime.now(UTC)
    db.commit()
    stats = compute_stats(db, mv)
    if stats.live_accuracy is not None:
        LIVE_ACCURACY.labels(model=mv.name, version=str(mv.version)).set(stats.live_accuracy)
    return FeedbackOut(prediction_id=log.id, prediction=log.output["prediction"], actual=body.actual, correct=correct)


@router.get("/health", tags=["ops"])
def health() -> dict[str, str]:
    """Liveness: the process is up."""
    return {"status": "ok"}


@router.get("/ready", tags=["ops"])
def ready(request: Request, db: DbSession, response: Response) -> dict:
    """Readiness: can we reach our dependencies? Load balancers stop sending traffic if not."""
    checks: dict[str, bool | None] = {}
    try:
        db.execute(text("SELECT 1"))
        checks["database"] = True
    except Exception:
        checks["database"] = False
    checks["redis"] = request.app.state.prediction_cache.ping()  # None = cache disabled
    is_ready = checks["database"] is True and checks["redis"] is not False
    if not is_ready:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return {"ready": is_ready, "checks": checks, "models_in_memory": len(request.app.state.model_cache.loaded_ids())}


@router.get("/metrics", tags=["ops"], include_in_schema=False)
def metrics() -> Response:
    # Text format Prometheus understands. In production expose it only on the internal network.
    return Response(generate_latest(), media_type=CONTENT_TYPE_LATEST)
