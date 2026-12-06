"""API-key authentication with two roles: admin (manage models) and client (predict)."""
import hashlib
import secrets
from dataclasses import dataclass
from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import APIKeyHeader
from sqlalchemy import select

from app.config import Settings, get_settings
from app.db import DbSession
from app.models import ApiKey

api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False)


@dataclass
class Principal:
    name: str
    role: str  # "admin" | "client"


def hash_key(key: str) -> str:
    return hashlib.sha256(key.encode()).hexdigest()


def generate_key(role: str) -> str:
    return f"mlp-{role}-" + secrets.token_urlsafe(24)


def get_principal(
    db: DbSession,
    settings: Annotated[Settings, Depends(get_settings)],
    key: Annotated[str | None, Depends(api_key_header)],
) -> Principal:
    if not key:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Missing X-API-Key header.")
    # The bootstrap admin key comes from the environment, so a fresh install can create other keys.
    if secrets.compare_digest(key, settings.admin_api_key.get_secret_value()):
        return Principal(name="bootstrap-admin", role="admin")
    row = db.scalar(select(ApiKey).where(ApiKey.key_hash == hash_key(key), ApiKey.active))
    if row is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid API key.")
    return Principal(name=row.name, role=row.role)


def require_role(*roles: str):
    """Dependency factory: `Depends(require_role("admin"))`."""

    def checker(principal: Annotated[Principal, Depends(get_principal)]) -> Principal:
        if principal.role not in roles:
            # 401 = who are you?  403 = I know who you are, but you may not do this.
            raise HTTPException(status.HTTP_403_FORBIDDEN, f"Requires role: {' or '.join(roles)}.")
        return principal

    return checker


AdminUser = Annotated[Principal, Depends(require_role("admin"))]
AnyUser = Annotated[Principal, Depends(require_role("admin", "client"))]
