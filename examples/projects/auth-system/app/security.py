"""Password hashing and JWT creation/verification. No FastAPI code in here."""
from datetime import datetime, timedelta, timezone
from typing import Literal
from uuid import uuid4

import jwt
from pwdlib import PasswordHash

from app.config import get_settings

settings = get_settings()

# Argon2id with recommended parameters: slow on purpose, so stolen hashes are hard to crack.
password_hash = PasswordHash.recommended()

# Used when a username does not exist, so a failed login takes the same time either way
# (otherwise attackers could discover valid usernames by measuring response times).
DUMMY_HASH = password_hash.hash("dummy-password-for-timing")

TokenType = Literal["access", "refresh"]


def hash_password(password: str) -> str:
    return password_hash.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    return password_hash.verify(plain, hashed)


def create_token(subject: str, token_type: TokenType, expires_delta: timedelta) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": subject,       # who the token is about (the user id, as a string)
        "type": token_type,   # stops a refresh token being used as an access token
        "iat": now,           # issued at
        "exp": now + expires_delta,  # expiry - PyJWT checks this automatically on decode
        "jti": uuid4().hex,   # unique token id: lets you build a revocation (deny) list later
    }
    return jwt.encode(payload, settings.secret_key, algorithm=settings.algorithm)


def create_token_pair(user_id: int) -> dict[str, str]:
    return {
        "access_token": create_token(
            str(user_id), "access", timedelta(minutes=settings.access_token_expire_minutes)
        ),
        "refresh_token": create_token(
            str(user_id), "refresh", timedelta(days=settings.refresh_token_expire_days)
        ),
        "token_type": "bearer",
    }


def decode_token(token: str, expected_type: TokenType) -> int:
    """Return the user id inside a valid token, or raise jwt.InvalidTokenError."""
    # algorithms=[...] is mandatory: never let the token choose its own algorithm.
    payload = jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
    if payload.get("type") != expected_type:
        raise jwt.InvalidTokenError(f"Expected a {expected_type} token")
    return int(payload["sub"])
