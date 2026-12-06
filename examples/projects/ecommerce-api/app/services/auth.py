from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError
from app.core.security import DUMMY_HASH, create_access_token, hash_password, verify_password
from app.models import User
from app.repositories.users import UserRepository
from app.schemas.user import UserCreate


class AuthService:
    def __init__(self, db: Session):
        self.db = db
        self.users = UserRepository(db)

    def register(self, data: UserCreate) -> User:
        if self.users.get_by_email(data.email):
            raise ConflictError("Email already registered")
        user = self.users.add(
            User(email=data.email, full_name=data.full_name, hashed_password=hash_password(data.password))
        )
        self.db.commit()
        return user

    def login(self, email: str, password: str) -> str | None:
        user = self.users.get_by_email(email)
        ok = verify_password(password, user.hashed_password if user else DUMMY_HASH)
        if user is None or not ok:
            return None
        return create_access_token(user.id)
