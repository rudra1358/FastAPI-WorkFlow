"""Create (or promote) an admin account from the command line.

Usage:  python -m app.create_admin <username> <email> <password>
There is deliberately no public endpoint that creates admins.
"""
import sys

from sqlalchemy import select

from app.database import Base, SessionLocal, engine
from app.models import Role, User
from app.security import hash_password


def main(username: str, email: str, password: str) -> None:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        user = db.scalar(select(User).where(User.username == username))
        if user is None:
            user = User(username=username, email=email, hashed_password=hash_password(password))
            db.add(user)
        user.role = Role.admin
        db.commit()
        print(f"{username} is now an admin")


if __name__ == "__main__":
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    main(*sys.argv[1:])
