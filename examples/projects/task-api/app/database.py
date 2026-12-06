"""Database setup: one engine for the whole app, one session per request."""
from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

# SQLite stores the whole database in a single file next to where you run the app.
DATABASE_URL = "sqlite:///./tasks.db"

# check_same_thread=False: FastAPI may run a request in a different thread than the
# one that opened the connection. SQLite forbids that by default, so we turn it off.
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})

# A factory that creates new Session objects bound to our engine.
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


class Base(DeclarativeBase):
    """Every ORM model inherits from this class."""


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency: open a session for one request, always close it afterwards."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
