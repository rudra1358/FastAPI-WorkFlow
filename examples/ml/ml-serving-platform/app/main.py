"""ML serving platform: app factory and wiring of DB, Redis, model cache and routers."""
import logging
from contextlib import asynccontextmanager

import redis
from fastapi import FastAPI

from app.cache import PredictionCache
from app.config import Settings, get_settings
from app.db import Base, make_session_factory
from app.loader import ModelCache
from app.registry import sync_models_dir
from app.routers import admin, models, monitoring, predict

logging.basicConfig(level=logging.INFO)


def create_app(settings: Settings | None = None, redis_client: redis.Redis | None = None) -> FastAPI:
    settings = settings or get_settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        factory = make_session_factory(settings.database_url)
        Base.metadata.create_all(factory.kw["bind"])  # use Alembic migrations in a real deployment
        with factory() as db:
            sync_models_dir(db, settings.models_dir)  # register models/<name>/<version>/ folders
        client = redis_client
        if client is None and settings.redis_url:
            client = redis.Redis.from_url(settings.redis_url, socket_timeout=0.5, socket_connect_timeout=0.5)
        app.state.session_factory = factory
        app.state.prediction_cache = PredictionCache(client, settings.cache_ttl_seconds)
        app.state.model_cache = ModelCache(settings.max_loaded_models)
        yield
        factory.kw["bind"].dispose()  # close pooled DB connections

    app = FastAPI(title="ML Serving Platform", version="1.0.0", lifespan=lifespan)
    app.dependency_overrides[get_settings] = lambda: settings
    for router in (models.router, predict.router, monitoring.router, admin.router):
        app.include_router(router)
    return app


app = create_app()
