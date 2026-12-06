from contextlib import asynccontextmanager

from fastapi import FastAPI

from app import models  # noqa: F401  (registers all tables on Base.metadata)
from app.core.config import get_settings
from app.core.database import Base, engine
from app.core.exceptions import DomainError, domain_error_handler
from app.routers import admin, auth, cart, catalog, orders


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)  # use Alembic migrations in production
    yield


app = FastAPI(title=get_settings().app_name, version="1.0.0", lifespan=lifespan)
app.add_exception_handler(DomainError, domain_error_handler)

for module in (auth, catalog, cart, orders, admin):
    app.include_router(module.router)


@app.get("/health", tags=["meta"])
def health():
    return {"status": "ok"}
