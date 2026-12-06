# Authentication System (intermediate project)

Registration, login and role-based access control for a FastAPI API:

- `POST /auth/register` — create an account (password hashed with **Argon2** via `pwdlib`)
- `POST /auth/token` — OAuth2 password flow (form data) → **JWT access + refresh tokens** (PyJWT)
- `POST /auth/refresh` — trade a refresh token for a new pair
- `GET /users/me` — protected: needs `Authorization: Bearer <access token>`
- `GET /admin/users`, `PATCH /admin/users/{id}/role` — admin only (403 for normal users)
- Settings from environment variables with **pydantic-settings**
- **PostgreSQL** via `DATABASE_URL`; defaults to SQLite so it runs (and tests run) with zero setup

## Run locally (SQLite)
```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env               # then edit SECRET_KEY
fastapi dev app/main.py            # http://127.0.0.1:8000/docs
python -m app.create_admin root root@example.com admin-pass-123
```

## Run with PostgreSQL (Docker)
```bash
export SECRET_KEY=$(python -c "import secrets; print(secrets.token_hex(32))")
docker compose up --build          # API on :8000, Postgres on :5432
docker compose exec api python -m app.create_admin root root@example.com admin-pass-123
```

`DATABASE_URL=postgresql+psycopg://user:password@host:5432/db` — the `+psycopg` part tells
SQLAlchemy to use the **psycopg 3** driver (`pip install "psycopg[binary]"`). Without it,
SQLAlchemy 2.0 assumes the older `psycopg2` driver (2.1+ defaults to psycopg 3) — being explicit
works on every version.

## Tests
```bash
pytest -q        # 16 tests, in-memory SQLite, no Postgres needed
```
