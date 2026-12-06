# Task Management REST API (beginner project)

A small, complete CRUD API for to-do tasks built with **FastAPI**, **Pydantic v2** and
**SQLAlchemy 2.0** on **SQLite**.

## Features
- Create / read / update (partial, PATCH) / delete tasks
- Validation with Pydantic (`title` must be 1–200 characters, etc.)
- Filter by `?completed=true|false`, paginate with `?skip=&limit=`
- 404 for missing tasks, 422 for invalid input
- 8 pytest tests using an in-memory database

## Run it
```bash
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
fastapi dev app/main.py             # http://127.0.0.1:8000/docs
```

## Test it
```bash
pytest -q
```

## Docker
```bash
docker build -t task-api .
docker run -p 8000:8000 task-api
```

## Structure
```
app/main.py         FastAPI app + lifespan (creates tables)
app/database.py     engine, SessionLocal, Base, get_db dependency
app/models.py       Task ORM model
app/schemas.py      TaskCreate / TaskUpdate / TaskRead
app/crud.py         database functions
app/routers/tasks.py  HTTP routes
tests/              pytest suite
```
