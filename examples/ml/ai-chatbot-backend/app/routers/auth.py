from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select

from app.config import Settings, get_settings
from app.db import DbSession
from app.models import User
from app.schemas import RegisterRequest, RegisterResponse, UserOut
from app.security import CurrentUser, generate_api_key, hash_api_key

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(body: RegisterRequest, db: DbSession, settings: Settings = Depends(get_settings)) -> RegisterResponse:
    if not settings.allow_registration:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Registration is disabled.")
    if db.scalar(select(User).where(User.username == body.username)):
        raise HTTPException(status.HTTP_409_CONFLICT, "Username already taken.")
    api_key = generate_api_key()
    db.add(User(username=body.username, api_key_hash=hash_api_key(api_key)))
    db.commit()
    return RegisterResponse(username=body.username, api_key=api_key)  # the only time the key is shown


@router.get("/me")
def me(user: CurrentUser) -> UserOut:
    return UserOut.model_validate(user)
