"""AI chatbot backend: app factory, lifespan and error handling."""
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import FileResponse, JSONResponse

from app.config import Settings, get_settings
from app.db import Base, make_session_factory
from app.llm.base import LLMError
from app.llm.factory import build_provider
from app.rate_limit import SlidingWindowRateLimiter
from app.routers import auth, conversations

FRONTEND = Path(__file__).resolve().parent.parent / "frontend" / "index.html"


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        app.state.session_factory = make_session_factory(settings.database_url)
        Base.metadata.create_all(app.state.session_factory.kw["bind"])  # use Alembic in a real project
        llm = build_provider(settings)
        app.state.llm = llm
        app.state.rate_limiter = SlidingWindowRateLimiter(
            settings.rate_limit_requests, settings.rate_limit_window_seconds
        )
        yield
        await llm.aclose()  # close pooled HTTP connections cleanly

    app = FastAPI(title="AI Chatbot Backend", version="1.0.0", lifespan=lifespan)
    app.dependency_overrides[get_settings] = lambda: settings
    app.include_router(auth.router)
    app.include_router(conversations.router)

    @app.exception_handler(LLMError)
    async def llm_error_handler(request: Request, exc: LLMError) -> JSONResponse:
        # One place that turns provider failures into clean 502/504 JSON (no stack traces leak).
        return JSONResponse(status_code=exc.status_code, content={"detail": str(exc)})

    @app.get("/health", tags=["ops"])
    def health() -> dict[str, str]:
        return {"status": "ok", "llm_provider": settings.llm_provider, "model": app.state.llm.model}

    @app.get("/", include_in_schema=False)
    def frontend() -> FileResponse:
        return FileResponse(FRONTEND)

    return app


app = create_app()
