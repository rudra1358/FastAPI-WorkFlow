"""Application factory.

`create_app()` builds a fully configured FastAPI instance from a Settings object.
Tests call it with test settings and a fake Redis; production uses the module-level
`app` below (what `fastapi run app/main.py` and uvicorn import).
"""

import logging
from contextlib import asynccontextmanager

from fastapi import APIRouter, Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from redis.asyncio import Redis

from app import models
from app.core.config import Settings, get_settings
from app.core.database import create_engine_for, create_sessionmaker
from app.core.logging import configure_logging
from app.core.rate_limit import RateLimiter
from app.core.redis import create_redis
from app.middleware.request_context import RequestContextMiddleware
from app.modules.health.router import router as health_router
from app.modules.items.router import router as items_router

logger = logging.getLogger(__name__)

DESCRIPTION = """
A production-style FastAPI skeleton.

* **Items** - example CRUD module (PostgreSQL + Redis cache-aside + background task)
* **Health** - liveness / readiness probes for Docker and Kubernetes

Every response carries an `X-Request-ID` header; quote it when reporting a problem.
API routes are rate limited per client IP (`X-RateLimit-*` headers, `429` when exceeded).
"""

TAGS_METADATA = [
    {"name": "items", "description": "Example resource. Copy this module to add new features."},
    {"name": "health", "description": "Probes used by orchestrators. Not rate limited."},
]


def create_app(settings: Settings | None = None, *, redis: Redis | None = None) -> FastAPI:
    settings = settings or get_settings()
    configure_logging(settings.log_level, settings.log_json)

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        engine = create_engine_for(settings.database_url)
        app.state.engine = engine
        app.state.sessionmaker = create_sessionmaker(engine)
        app.state.redis = redis or create_redis(settings.redis_url)
        if settings.database_url.startswith("sqlite") and settings.app_env != "production":
            # Convenience for local SQLite/tests only. PostgreSQL schemas come from Alembic.
            async with engine.begin() as conn:
                await conn.run_sync(models.Base.metadata.create_all)
        logger.info("application startup", extra={"env": settings.app_env, "version": settings.version})
        yield
        logger.info("application shutdown")
        if redis is None:  # only close what we created
            await app.state.redis.aclose()
        await engine.dispose()

    app = FastAPI(
        title=settings.app_name,
        version=settings.version,
        summary="Production-ready FastAPI backend skeleton",
        description=DESCRIPTION,
        openapi_tags=TAGS_METADATA,
        contact={"name": "Platform team", "email": "platform@example.com"},
        license_info={"name": "MIT", "identifier": "MIT"},
        # Hide interactive docs in production (less attack surface, no schema leaks).
        docs_url="/docs" if settings.docs_enabled else None,
        redoc_url="/redoc" if settings.docs_enabled else None,
        openapi_url="/openapi.json" if settings.docs_enabled else None,
        swagger_ui_parameters={"defaultModelsExpandDepth": -1, "displayRequestDuration": True},
        lifespan=lifespan,
    )
    app.state.settings = settings

    if settings.cors_origins:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=settings.cors_origins,
            allow_methods=["*"],
            allow_headers=["*"],
            expose_headers=["X-Request-ID"],
        )
    # Added last = outermost: it sees every request first and every response last.
    app.add_middleware(RequestContextMiddleware)

    app.include_router(health_router)
    api_v1 = APIRouter(prefix="/api/v1", dependencies=[Depends(RateLimiter(scope="api"))])
    api_v1.include_router(items_router)
    app.include_router(api_v1)
    return app


app = create_app()
