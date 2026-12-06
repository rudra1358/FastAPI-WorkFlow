"""Admin command line:  python manage.py create-user alice

Prints the new API key ONCE. Store it safely; it cannot be shown again.
"""
import argparse

from app.auth import create_user
from app.config import Settings
from app.database import make_session_factory


def main() -> None:
    parser = argparse.ArgumentParser()
    sub = parser.add_subparsers(dest="command", required=True)
    create = sub.add_parser("create-user", help="create a user and print an API key")
    create.add_argument("username")
    args = parser.parse_args()

    session_factory = make_session_factory(Settings().database_url)
    with session_factory() as db:
        key = create_user(db, args.username)
    print(f"Created user '{args.username}'. API key (shown once):\n{key}")


if __name__ == "__main__":
    main()
