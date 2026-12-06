import secrets
from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import APIKeyHeader

from app.config import Settings, get_settings

api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False)


def require_api_key(
    settings: Annotated[Settings, Depends(get_settings)],
    api_key: Annotated[str | None, Depends(api_key_header)],
) -> str:
    # compare_digest takes the same time whether the first or the last character differs,
    # so attackers can't guess a key one character at a time by measuring response times.
    if api_key and any(secrets.compare_digest(api_key, valid) for valid in settings.api_keys):
        return api_key
    raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Missing or invalid X-API-Key header.")
