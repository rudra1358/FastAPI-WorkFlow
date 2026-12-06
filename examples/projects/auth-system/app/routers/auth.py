from typing import Annotated

import jwt
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import or_, select

from app.dependencies import DbSession, credentials_exception
from app.models import User
from app.schemas import RefreshRequest, Token, UserCreate, UserRead
from app.security import DUMMY_HASH, create_token_pair, decode_token, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def register(data: UserCreate, db: DbSession):
    exists = db.scalar(
        select(User).where(or_(User.username == data.username, User.email == data.email))
    )
    if exists:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Username or email already registered")
    user = User(username=data.username, email=data.email, hashed_password=hash_password(data.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.post("/token", response_model=Token)
def login(form: Annotated[OAuth2PasswordRequestForm, Depends()], db: DbSession):
    """OAuth2 "password flow": the client sends username + password as FORM data."""
    user = db.scalar(select(User).where(User.username == form.username))
    # Always run a hash check, even for unknown users (constant-ish timing).
    password_ok = verify_password(form.password, user.hashed_password if user else DUMMY_HASH)
    if user is None or not password_ok:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return create_token_pair(user.id)


@router.post("/refresh", response_model=Token)
def refresh(body: RefreshRequest, db: DbSession):
    """Trade a valid refresh token for a brand-new access + refresh token pair."""
    try:
        user_id = decode_token(body.refresh_token, expected_type="refresh")
    except jwt.InvalidTokenError:
        raise credentials_exception
    user = db.get(User, user_id)
    if user is None or not user.is_active:
        raise credentials_exception
    return create_token_pair(user.id)
