"""API-key authentication.

We store only a SHA-256 hash of each key. API keys are long random strings (not
human passwords), so a fast hash is fine here; for passwords you would use argon2/bcrypt.
"""
import hashlib
import secrets
from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import APIKeyHeader
from sqlalchemy import select

from app.db import DbSession
from app.models import User

api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False)  # adds an "Authorize" button in /docs


def generate_api_key() -> str:
    return "sk-chat-" + secrets.token_urlsafe(24)


def hash_api_key(api_key: str) -> str:
    return hashlib.sha256(api_key.encode()).hexdigest()


def get_current_user(db: DbSession, api_key: Annotated[str | None, Depends(api_key_header)]) -> User:
    if not api_key:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Missing X-API-Key header.")
    user = db.scalar(select(User).where(User.api_key_hash == hash_api_key(api_key)))
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid API key.")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]
