"""Application entry point: create the app, create tables, plug in routers."""
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.database import Base, engine
from app.routers import tasks


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Runs once at startup: create the tables if they don't exist yet.
    # (Real projects use Alembic migrations instead — see the production-backend project.)
    Base.metadata.create_all(bind=engine)
    yield  # the app serves requests while we are "paused" here


app = FastAPI(
    title="Task Management API",
    description="A beginner-friendly CRUD API for to-do tasks.",
    version="1.0.0",
    lifespan=lifespan,
)

app.include_router(tasks.router)


@app.get("/", tags=["meta"])
def root():
    return {"message": "Task API is running. Open /docs for the interactive documentation."}
