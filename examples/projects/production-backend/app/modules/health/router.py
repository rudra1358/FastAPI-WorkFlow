"""Liveness vs readiness - two different questions asked by orchestrators (Docker, Kubernetes).

/health/live  : "Is the process alive?"  If not -> restart the container.
                Must NOT check dependencies, or a database outage would restart every pod.
/health/ready : "Can this instance serve traffic right now?"  If not -> stop sending
                requests to it (but don't kill it). Checks the database and Redis.
"""

import logging

from fastapi import APIRouter, Response, status
from sqlalchemy import text

from app.core.database import SessionDep
from app.core.redis import RedisDep

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/health", tags=["health"])


@router.get("/live", summary="Liveness probe")
async def live() -> dict[str, str]:
    return {"status": "alive"}


@router.get("/ready", summary="Readiness probe", responses={503: {"description": "A dependency is down"}})
async def ready(session: SessionDep, redis: RedisDep, response: Response) -> dict:
    checks: dict[str, str] = {}
    try:
        await session.execute(text("SELECT 1"))
        checks["database"] = "ok"
    except Exception as exc:  # report any failure, never crash the probe
        checks["database"] = f"error: {type(exc).__name__}"
    try:
        await redis.ping()
        checks["redis"] = "ok"
    except Exception as exc:
        checks["redis"] = f"error: {type(exc).__name__}"

    healthy = all(v == "ok" for v in checks.values())
    if not healthy:
        logger.warning("readiness check failed", extra={"checks": checks})
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return {"status": "ready" if healthy else "unavailable", "checks": checks}
