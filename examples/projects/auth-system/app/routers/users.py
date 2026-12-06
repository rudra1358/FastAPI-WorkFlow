from fastapi import APIRouter, HTTPException
from sqlalchemy import select

from app.dependencies import AdminUser, CurrentUser, DbSession
from app.models import User
from app.schemas import RoleUpdate, UserRead

router = APIRouter(tags=["users"])


@router.get("/users/me", response_model=UserRead)
def read_me(user: CurrentUser):
    """Any logged-in user can see their own profile."""
    return user


@router.get("/admin/users", response_model=list[UserRead])
def list_users(_: AdminUser, db: DbSession):
    """Admin only: list every account."""
    return db.scalars(select(User).order_by(User.id)).all()


@router.patch("/admin/users/{user_id}/role", response_model=UserRead)
def change_role(user_id: int, body: RoleUpdate, _: AdminUser, db: DbSession):
    """Admin only: promote or demote a user."""
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    user.role = body.role
    db.commit()
    db.refresh(user)
    return user
