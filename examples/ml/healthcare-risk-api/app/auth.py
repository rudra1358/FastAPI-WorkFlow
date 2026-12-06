"""Simple API-key authentication.

Each user gets a long random key (shown ONCE). The database keeps only its
SHA-256 hash, so a leaked database does not leak usable keys. A fast hash is
fine here because the keys are long random strings (not human passwords, which
need slow hashes like argon2).
"""
import hashlib
import secrets
from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import APIKeyHeader
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import User, get_db

# auto_error=False -> we raise our own 401 with a clear message
api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False,
                              description="Your personal API key")


def hash_key(raw_key: str) -> str:
    return hashlib.sha256(raw_key.encode()).hexdigest()


def create_user(db: Session, username: str) -> str:
    """Create a user and return the RAW key (the only time it is visible)."""
    raw_key = "hr_" + secrets.token_urlsafe(32)
    db.add(User(username=username, api_key_hash=hash_key(raw_key)))
    db.commit()
    return raw_key


def get_current_user(
    api_key: Annotated[str | None, Depends(api_key_header)],
    db: Annotated[Session, Depends(get_db)],
) -> User:
    if not api_key:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Missing X-API-Key header",
                            headers={"WWW-Authenticate": "APIKey"})
    user = db.scalar(select(User).where(User.api_key_hash == hash_key(api_key)))
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid API key",
                            headers={"WWW-Authenticate": "APIKey"})
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]
