import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: 'crud-operations',
    moduleId: 'm09',
    groupId: 'm09-crud',
    title: 'CRUD Operations with SQLAlchemy',
    summary: 'Create, Read, Update and Delete rows with session.add, session.get, select(), attribute changes and session.delete.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 22,
    prerequisites: ['session-management', 'sqlalchemy-models'],
    related: ['fastapi-crud-api', 'database-dependency', 'pagination', 'http-methods'],
    keywords: ['CRUD', 'select', 'session.get', 'add', 'delete', 'update', 'where', 'order_by', 'limit', 'offset', 'scalars', 'func.count'],
    learningObjectives: [
      'Insert rows with add / add_all',
      'Read by primary key with session.get and filter with select().where()',
      'Update by changing attributes or with an update() statement',
      'Delete single objects or many rows at once',
    ],
    what:
      '**CRUD** stands for the four basic data operations: **C**reate, **R**ead, **U**pdate, **D**elete. They map onto SQL (`INSERT`, `SELECT`, `UPDATE`, `DELETE`) and onto HTTP methods (`POST`, `GET`, `PUT/PATCH`, `DELETE`). In SQLAlchemy 2.0 you perform them with a session:\n\n- Create: `session.add(obj)`\n- Read: `session.get(Model, id)` or `session.scalars(select(Model).where(...))`\n- Update: change attributes (`obj.done = True`) then commit\n- Delete: `session.delete(obj)` then commit',
    why:
      'Almost every endpoint you write is one of these four operations. Knowing the idiomatic SQLAlchemy calls — and which return `None`, a list or raise — makes endpoints short, correct and fast.',
    how:
      '1. **Create** — build an object, `add()` it, `commit()`; the database fills the id.\n2. **Read one** — `session.get(Task, 2)` looks in the identity map first, then runs `SELECT ... WHERE id = 2`; returns `None` if missing.\n3. **Read many** — build a statement: `select(Task).where(...).order_by(...).offset(...).limit(...)`; run it with `session.scalars(stmt)` → iterate or call `.all()`, `.first()`, `.one()`.\n4. **Update** — the session tracks attribute changes ("dirty" objects) and issues `UPDATE` on flush/commit. For bulk changes use `session.execute(update(Task).where(...).values(...))`.\n5. **Delete** — `session.delete(obj)` + commit, or `session.execute(delete(Task).where(...))` for many rows.',
    when:
      'In every data-backed endpoint and service function. Use object-style operations for single rows; bulk `update()` / `delete()` statements for many rows at once.',
    whenNot:
      'Do not load thousands of objects just to change one column on all of them — use a bulk `update()` statement instead.',
    where:
      'Usually inside a `crud.py` / repository / service module, called from your FastAPI routes (see the repository pattern later in the course).',
    analogy:
      'A library desk: Create = register a new book, Read = look one up, Update = fix its shelf number, Delete = remove a lost book from the catalogue.',
    explanation: [
      {
        heading: 'scalars vs execute',
        body: '- `session.scalars(select(Task))` → yields `Task` objects directly. Use it when you select one entity or one column.\n- `session.execute(select(Task.id, Task.title))` → yields `Row` tuples. Use it when you select several columns.\n- `session.scalar(stmt)` → just the first value (great for `COUNT`).',
      },
      {
        heading: 'Result helpers',
        body: '- `.all()` — list of all results.\n- `.first()` — first result or `None`.\n- `.one()` — exactly one, otherwise raises (`NoResultFound` / `MultipleResultsFound`).\n- `.one_or_none()` — one or `None`, raises if more than one.',
      },
      {
        heading: 'Filtering cheat sheet',
        body: '- `where(Task.done == False)` / `where(Task.done.is_(False))`\n- `where(Task.title.like("Learn%"))`, `.ilike(...)` for case-insensitive\n- `where(Task.id.in_([1, 2, 3]))`\n- `where(Task.price >= 10, Task.price < 50)` — several conditions = AND\n- `where(or_(A, B))` — OR\n- `.order_by(Task.id.desc())`, `.offset(20).limit(10)` — pagination',
      },
    ],
    examples: [
      {
        id: 'crud-plain-sqlalchemy',
        title: 'All four operations in one script',
        language: 'python',
        filename: 'crud_plain.py',
        code: `from sqlalchemy import String, create_engine, delete, func, select, update
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column


class Base(DeclarativeBase):
    pass


class Task(Base):
    __tablename__ = "tasks"
    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(100))
    done: Mapped[bool] = mapped_column(default=False)


engine = create_engine("sqlite://")
Base.metadata.create_all(engine)

with Session(engine) as s:
    # CREATE
    s.add_all([Task(title="Learn SQL"), Task(title="Learn ORM"), Task(title="Ship API")])
    s.commit()

    # READ one by primary key
    t = s.get(Task, 2)
    print("get(2):", t.id, t.title)
    print("get(99):", s.get(Task, 99))

    # READ many with filters / ordering / limit
    stmt = select(Task).where(Task.title.like("Learn%")).order_by(Task.id.desc()).limit(10)
    print("filtered:", [x.title for x in s.scalars(stmt)])
    print("count:", s.scalar(select(func.count()).select_from(Task)))

    # UPDATE (change attributes, then commit)
    t.done = True
    s.commit()
    print("updated:", s.get(Task, 2).done)

    # DELETE one object
    s.delete(s.get(Task, 1))
    s.commit()

    # Bulk UPDATE / DELETE statements
    s.execute(update(Task).where(Task.done.is_(False)).values(done=True))
    s.execute(delete(Task).where(Task.title == "Nope"))
    s.commit()
    print("final:", [(x.id, x.title, x.done) for x in s.scalars(select(Task))])`,
        lineByLine: [
          { lines: '20-22', text: 'CREATE: `add_all` adds several objects; one commit inserts all three.' },
          { lines: '25-27', text: 'READ by primary key. `get()` returns `None` for a missing id — perfect for a 404 check.' },
          { lines: '30-31', text: 'READ with a statement: filter with LIKE, newest first, at most 10. `scalars()` yields Task objects.' },
          { lines: '32', text: '`func.count()` builds `SELECT count(*)`; `scalar()` returns the single number.' },
          { lines: '35-37', text: 'UPDATE: just change the attribute; commit sends `UPDATE tasks SET done=1 WHERE id=2`.' },
          { lines: '40-41', text: 'DELETE one: load it, `delete()`, commit.' },
          { lines: '44-46', text: 'Bulk statements change many rows in one SQL statement without loading them into Python.' },
        ],
        run: 'python crud_plain.py',
        output: `get(2): 2 Learn ORM
get(99): None
filtered: ['Learn ORM', 'Learn SQL']
count: 3
updated: True
final: [(2, 'Learn ORM', True), (3, 'Ship API', True)]`,
        outputNote: 'Real output (SQLAlchemy 2.1).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using `.one()` where the row might be missing.',
        why: 'It raises `NoResultFound`, which becomes a 500 error.',
        fix: 'Use `session.get()` or `.first()` / `.one_or_none()` and return 404 when it is `None`.',
      },
      {
        mistake: 'Writing `where(Task.title == None)`.',
        why: 'It works (SQLAlchemy converts it to IS NULL) but linters complain and it reads ambiguously.',
        fix: 'Use `Task.title.is_(None)`.',
      },
      {
        mistake: 'Returning unbounded lists (`select(Task)` without limit) from an endpoint.',
        why: 'A table with a million rows will be loaded into memory and sent to the client.',
        fix: 'Always paginate with `offset`/`limit` (and cap `limit`).',
      },
    ],
    bestPractices: [
      'Use `session.get()` for primary-key lookups.',
      'Always paginate list queries.',
      'Use bulk `update()`/`delete()` for mass changes.',
      'Keep CRUD functions small and reusable (`get_task`, `list_tasks`, `create_task`…).',
    ],
    realWorld:
      'An admin endpoint "mark all overdue invoices as late" runs one `update(Invoice).where(Invoice.due < today, Invoice.paid.is_(False)).values(status="late")` instead of loading every invoice.',
    quiz: [
      {
        question: 'What does `session.get(Task, 99)` return if no task has id 99?',
        options: ['Raises NoResultFound', 'None', 'An empty Task', 'False'],
        answer: 1,
        explanation: '`get()` returns None for a missing primary key.',
      },
      {
        question: 'How do you update one loaded object?',
        options: ['session.update(obj)', 'Change its attribute and commit', 'Delete and re-add it', 'Call obj.save()'],
        answer: 1,
        explanation: 'The session tracks attribute changes and emits UPDATE on commit.',
      },
      {
        question: 'Which call returns Task objects from `select(Task)`?',
        options: ['session.scalars(stmt)', 'session.rows(stmt)', 'session.query(stmt)', 'stmt.run()'],
        answer: 0,
        explanation: '`scalars()` unwraps the single entity in each row.',
      },
    ],
  },
  {
    id: 'database-dependency',
    moduleId: 'm09',
    groupId: 'm09-crud',
    title: 'The get_db Dependency (yield)',
    summary: 'A dependency with yield gives each request its own session and always closes it afterwards — and tests can swap it out.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 18,
    prerequisites: ['dependencies-with-yield', 'session-management', 'depends'],
    related: ['fastapi-crud-api', 'dependency-overrides', 'testing-with-dependency-overrides', 'async-database'],
    keywords: ['get_db', 'Depends', 'yield', 'SessionLocal', 'DbSession', 'Annotated', 'dependency_overrides', 'StaticPool'],
    learningObjectives: [
      'Write a get_db dependency with yield and try/finally',
      'Create a reusable `DbSession` Annotated type',
      'Replace the database in tests with dependency_overrides',
    ],
    what:
      '`get_db` is a small **dependency** — a function FastAPI calls for you before your endpoint (see Module 8). It creates a session, **yields** it to the endpoint, and closes it after the response is ready:\n\n```python\ndef get_db():\n    db = SessionLocal()\n    try:\n        yield db\n    finally:\n        db.close()\n```\nEndpoints declare `db: Annotated[Session, Depends(get_db)]` and receive a ready session.',
    why:
      'Every endpoint needs a session, and every session must be closed — even when the endpoint raises an error. Putting this in one dependency means: no repeated boilerplate, no leaked connections, one place to change behaviour, and one place for tests to swap the real database for a test database.',
    how:
      '1. A request arrives; FastAPI sees the `Depends(get_db)` parameter.\n2. It runs `get_db()` up to `yield` → a new session is created.\n3. The yielded session is passed into your endpoint.\n4. The endpoint runs (queries, commits). The response is prepared.\n5. FastAPI resumes `get_db` after the `yield`; the `finally` block closes the session (even if the endpoint raised).\n6. Several dependencies in the same request that depend on `get_db` share **the same** session (dependency caching).',
    when:
      'In every FastAPI app that uses a database. Combine with an `Annotated` alias (`DbSession`) to keep signatures short.',
    where:
      '`app/database.py` or `app/api/deps.py` in most projects; the official FastAPI SQL tutorial uses exactly this pattern (`SessionDep`).',
    analogy:
      'A hotel gives each guest a room key at check-in (`yield`) and always takes it back at check-out (`finally`), even if the guest leaves in a hurry.',
    explanation: [
      {
        heading: 'Short version with a context manager',
        body: '```python\ndef get_db():\n    with SessionLocal() as db:\n        yield db\n```\nThe `with` block closes the session for you; behaviour is the same as try/finally.',
      },
      {
        heading: 'Should get_db commit?',
        body: 'Two common styles:\n- **Endpoint commits** (most tutorials): `get_db` only opens/closes; the code that changes data calls `db.commit()`.\n- **Dependency commits**: `with SessionLocal.begin() as db: yield db` — commits after the endpoint succeeds, rolls back if it raises. Neat, but be aware the commit happens *after* your endpoint returned, so a commit failure surfaces late.\n\nPick one style per project and stick to it.',
      },
      {
        heading: 'Testing with dependency_overrides',
        body: 'In tests, map `get_db` to a function that yields a session on an in-memory SQLite database. For in-memory SQLite shared across threads use `poolclass=StaticPool` so every connection sees the same memory database.',
      },
    ],
    examples: [
      {
        id: 'get-db-lifecycle',
        title: 'When the session opens and closes — and swapping it in tests',
        language: 'python',
        filename: 'getdb.py',
        code: `from typing import Annotated

from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

engine = create_engine("sqlite:///./real.db", connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine, autoflush=False)


def get_db():
    db = SessionLocal()
    print("  get_db: session opened")
    try:
        yield db  # the route runs while we are paused here
    finally:
        db.close()
        print("  get_db: session closed")


DbSession = Annotated[Session, Depends(get_db)]
app = FastAPI()


@app.get("/which-db")
def which_db(db: DbSession):
    print("  route: running query")
    return {"database": db.get_bind().url.database}


client = TestClient(app)
print("normal request:")
print(" ", client.get("/which-db").json())

# In tests: swap the real DB for an in-memory one
test_engine = create_engine(
    "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
)
TestingSession = sessionmaker(bind=test_engine)


def override_get_db():
    with TestingSession() as db:
        yield db


app.dependency_overrides[get_db] = override_get_db
print("with override:")
print(" ", client.get("/which-db").json())`,
        lineByLine: [
          { lines: '9-10', text: 'One engine and one session factory for the whole app.' },
          { lines: '13-20', text: 'The dependency: open → yield → always close in `finally`.' },
          { lines: '23', text: 'A reusable type alias: any parameter typed `DbSession` gets a session injected.' },
          { lines: '27-30', text: 'The endpoint simply declares `db: DbSession`. Here it reports which database it is connected to.' },
          { lines: '38-41', text: 'A test engine: in-memory SQLite. `StaticPool` reuses one connection so all threads see the same in-memory data.' },
          { lines: '44-46', text: 'The replacement dependency yields a session bound to the test engine.' },
          { lines: '49', text: '`dependency_overrides` makes FastAPI call `override_get_db` wherever `get_db` was requested.' },
        ],
        executionSteps: [
          'TestClient sends GET /which-db.',
          'FastAPI resolves `DbSession` → calls `get_db()`, which prints "session opened" and yields a session.',
          'The route runs with that session and returns a dict.',
          'FastAPI sends the response and then resumes `get_db` → `finally` closes the session.',
          'After the override is installed, FastAPI calls `override_get_db()` instead; the route now sees the in-memory database (database name `None`).',
        ],
        run: 'python getdb.py',
        output: `normal request:
  get_db: session opened
  route: running query
  get_db: session closed
  {'database': './real.db'}
with override:
  route: running query
  {'database': None}`,
        outputNote: 'Real output (FastAPI 0.165, SQLAlchemy 2.1). The in-memory SQLite URL has no database name, hence None.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using `return SessionLocal()` instead of `yield`.',
        why: 'Nobody ever closes the session; connections leak until the pool is exhausted.',
        fix: 'Use `yield` with `try/finally` or `with SessionLocal() as db: yield db`.',
      },
      {
        mistake: 'Calling `get_db()` directly inside an endpoint.',
        why: 'You get a generator object, not a session, and no cleanup happens.',
        fix: 'Always request it through `Depends(get_db)`.',
      },
      {
        mistake: 'In-memory SQLite tests failing with "no such table".',
        why: 'Each new connection to `sqlite://` is a brand-new empty database.',
        fix: 'Use `poolclass=StaticPool` (and create tables on that engine).',
      },
    ],
    bestPractices: [
      'Define `DbSession = Annotated[Session, Depends(get_db)]` once and reuse it.',
      'Never create sessions manually inside endpoints.',
      'Override `get_db` in tests rather than patching globals.',
    ],
    realWorld:
      'A team\'s pytest `conftest.py` creates an in-memory engine, runs `Base.metadata.create_all`, overrides `get_db`, and every API test runs against a fresh database in milliseconds.',
    quiz: [
      {
        question: 'When does the code after `yield` in get_db run?',
        options: ['Before the endpoint', 'After the endpoint has produced its response', 'Only on errors', 'Never'],
        answer: 1,
        explanation: 'FastAPI resumes the generator after the endpoint finishes, so cleanup always happens.',
      },
      {
        question: 'Two dependencies in the same request both depend on get_db. How many sessions are created?',
        options: ['One (cached per request)', 'Two', 'Zero', 'One per endpoint parameter'],
        answer: 0,
        explanation: 'FastAPI caches dependency results within a request by default.',
      },
      {
        question: 'Why use StaticPool for in-memory SQLite tests?',
        options: ['Speed only', 'So all connections share the same in-memory database', 'To enable async', 'To enforce foreign keys'],
        answer: 1,
        explanation: 'Each new connection to `sqlite://` would otherwise be a separate empty database.',
      },
    ],
  },
  {
    id: 'fastapi-crud-api',
    moduleId: 'm09',
    groupId: 'm09-crud',
    title: 'Build a Complete CRUD API (FastAPI + SQLAlchemy + SQLite)',
    summary: 'Put everything together: models, schemas, get_db and five endpoints — create, list, read, update and delete todos — verified end to end.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 35,
    prerequisites: ['crud-operations', 'database-dependency', 'response-model', 'pydantic-basemodel'],
    related: ['alembic-migrations', 'testclient', 'status-codes-in-fastapi', 'project-structure', 'repository-pattern'],
    keywords: ['CRUD API', 'todo api', 'from_attributes', 'exclude_unset', 'PATCH', '204', 'response_model', 'lifespan'],
    learningObjectives: [
      'Wire engine, session factory, model, schemas and endpoints into one app',
      'Use separate Create/Update/Read schemas',
      'Implement partial updates with exclude_unset',
      'Return the right status codes (201, 204, 404, 422)',
    ],
    what:
      'A complete REST API for a `Todo` resource backed by SQLite:\n\n- `POST /todos` → create (201)\n- `GET /todos` → list with pagination\n- `GET /todos/{id}` → read one (404 if missing)\n- `PATCH /todos/{id}` → partial update\n- `DELETE /todos/{id}` → delete (204)\n\nIt follows the workflow of this module: **Client → Route → get_db dependency → Session → ORM → Database → result → Pydantic response**.',
    why:
      'Seeing every piece in one working file is the fastest way to understand how they connect. Once this pattern clicks, every other resource (users, products, predictions) is the same recipe.',
    how:
      '1. **Database setup** — engine + `SessionLocal` + `Base`.\n2. **Model** — `Todo` table.\n3. **Dependency** — `get_db` yields a session per request.\n4. **Schemas** — `TodoCreate` (input), `TodoUpdate` (all optional, for PATCH), `TodoRead` (output, `from_attributes=True`).\n5. **Lifespan** — create tables at startup (demo; real projects use Alembic).\n6. **Endpoints** — each receives validated input + a session, performs one CRUD operation and returns an ORM object that FastAPI converts through `response_model`.',
    when:
      'As the starting template for any database-backed resource. For bigger apps, split into `models.py`, `schemas.py`, `crud.py`, `routers/todos.py` (Module 7).',
    where:
      'This exact shape — model + Create/Update/Read schemas + router — appears in the full-stack FastAPI template and most production FastAPI codebases.',
    explanation: [
      {
        heading: 'Why three schemas?',
        body: '- **TodoCreate** — what the client may send when creating (no `id`, no `done`).\n- **TodoUpdate** — every field optional, so PATCH can change just one.\n- **TodoRead** — what the API returns (includes `id`). `from_attributes=True` lets FastAPI read it from the ORM object.\n\nThis prevents clients from setting server-controlled fields and prevents leaking internal columns.',
      },
      {
        heading: 'Partial updates with exclude_unset',
        body: '`payload.model_dump(exclude_unset=True)` returns **only the fields the client actually sent**. `{"done": true}` → `{"done": True}`, so the title is not overwritten with `None`.',
      },
      {
        heading: 'create_all vs migrations',
        body: '`Base.metadata.create_all(engine)` creates missing tables but never changes existing ones. It is perfect for demos and tests; for real projects use Alembic migrations (next topic).',
      },
    ],
    visual: {
      type: 'custom',
      title: 'The CRUD request workflow',
      caption: 'Client → FastAPI route → get_db → Session → ORM → Database → result → response.',
      component: 'crud-database',
    },
    examples: [
      {
        id: 'todo-crud-api',
        title: 'main.py — the complete Todo API',
        language: 'python',
        filename: 'main.py',
        code: `from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, status
from pydantic import BaseModel, ConfigDict
from sqlalchemy import String, create_engine, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, sessionmaker

# ---------- database setup ----------
DATABASE_URL = "sqlite:///./todos.db"
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine, autoflush=False)


class Base(DeclarativeBase):
    pass


class Todo(Base):
    __tablename__ = "todos"
    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(200))
    done: Mapped[bool] = mapped_column(default=False)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


DbSession = Annotated[Session, Depends(get_db)]


# ---------- Pydantic schemas ----------
class TodoCreate(BaseModel):
    title: str


class TodoUpdate(BaseModel):
    title: str | None = None
    done: bool | None = None


class TodoRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)  # read from ORM objects
    id: int
    title: str
    done: bool


# ---------- app ----------
@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(engine)  # fine for demos; use Alembic in real projects
    yield


app = FastAPI(lifespan=lifespan)


@app.post("/todos", response_model=TodoRead, status_code=status.HTTP_201_CREATED)
def create_todo(payload: TodoCreate, db: DbSession):
    todo = Todo(title=payload.title)
    db.add(todo)
    db.commit()
    db.refresh(todo)
    return todo


@app.get("/todos", response_model=list[TodoRead])
def list_todos(db: DbSession, skip: int = 0, limit: int = 100):
    return db.scalars(select(Todo).order_by(Todo.id).offset(skip).limit(limit)).all()


@app.get("/todos/{todo_id}", response_model=TodoRead)
def read_todo(todo_id: int, db: DbSession):
    todo = db.get(Todo, todo_id)
    if todo is None:
        raise HTTPException(status_code=404, detail="Todo not found")
    return todo


@app.patch("/todos/{todo_id}", response_model=TodoRead)
def update_todo(todo_id: int, payload: TodoUpdate, db: DbSession):
    todo = db.get(Todo, todo_id)
    if todo is None:
        raise HTTPException(status_code=404, detail="Todo not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(todo, field, value)
    db.commit()
    db.refresh(todo)
    return todo


@app.delete("/todos/{todo_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_todo(todo_id: int, db: DbSession):
    todo = db.get(Todo, todo_id)
    if todo is None:
        raise HTTPException(status_code=404, detail="Todo not found")
    db.delete(todo)
    db.commit()`,
        lineByLine: [
          { lines: '10-12', text: 'Database setup: one engine (SQLite file, thread check disabled) and one session factory.' },
          { lines: '15-23', text: 'The ORM model — the `todos` table.' },
          { lines: '26-33', text: 'The per-request session dependency and its `DbSession` alias.' },
          { lines: '37-50', text: 'Three Pydantic schemas: input for create, optional fields for PATCH, output with `from_attributes`.' },
          { lines: '54-60', text: 'Lifespan: create tables once at startup.' },
          { lines: '63-69', text: 'CREATE: validated payload → ORM object → add/commit/refresh → returned and filtered through `TodoRead`. Status 201.' },
          { lines: '72-74', text: 'LIST: paginated SELECT ordered by id. `skip`/`limit` are query parameters.' },
          { lines: '77-82', text: 'READ: `db.get` by primary key; `None` → 404.' },
          { lines: '85-94', text: 'UPDATE: apply only the fields the client sent (`exclude_unset=True`), then commit.' },
          { lines: '97-103', text: 'DELETE: remove and commit; 204 means success with no response body.' },
        ],
        executionSteps: [
          'Client sends `POST /todos` with `{"title": "Learn SQLAlchemy"}`.',
          'FastAPI validates the JSON body against `TodoCreate` (missing title → 422 before any DB work).',
          'FastAPI calls `get_db()` → a new Session is created and injected as `db`.',
          '`create_todo` builds a `Todo` object and calls `db.add()` → the ORM marks it pending.',
          '`db.commit()` → the ORM emits `INSERT INTO todos ...` on a pooled connection and commits; SQLite assigns id 1.',
          '`db.refresh(todo)` reloads the row; the function returns the ORM object.',
          'FastAPI converts it through `TodoRead` (from_attributes) to JSON and sends 201.',
          '`get_db` resumes after `yield` and closes the session, returning the connection to the pool.',
        ],
        run: 'pip install fastapi sqlalchemy\nfastapi dev main.py',
        request: `POST   /todos        {"title": "Learn SQLAlchemy"}
POST   /todos        {"title": "Build CRUD API"}
GET    /todos
GET    /todos/1
PATCH  /todos/1      {"done": true}
DELETE /todos/2
GET    /todos/2
GET    /todos
POST   /todos        {}`,
        output: `POST /todos -> 201 {"id":1,"title":"Learn SQLAlchemy","done":false}
POST /todos -> 201 {"id":2,"title":"Build CRUD API","done":false}
GET /todos -> 200 [{"id":1,"title":"Learn SQLAlchemy","done":false},{"id":2,"title":"Build CRUD API","done":false}]
GET /todos/1 -> 200 {"id":1,"title":"Learn SQLAlchemy","done":false}
PATCH /todos/1 -> 200 {"id":1,"title":"Learn SQLAlchemy","done":true}
DELETE /todos/2 -> 204
GET /todos/2 -> 404 {"detail":"Todo not found"}
GET /todos -> 200 [{"id":1,"title":"Learn SQLAlchemy","done":true}]
POST /todos -> 422 {"detail":[{"type":"missing","loc":["body","title"],"msg":"Field required","input":{}}]}`,
        outputNote: 'Real responses captured with FastAPI 0.165 TestClient on a fresh todos.db (delete the file to start again — ids continue otherwise).',
      },
      {
        id: 'todo-crud-test-script',
        title: 'test_run.py — exercising the API with TestClient',
        language: 'python',
        filename: 'test_run.py',
        description: 'The script that produced the output above. `with TestClient(app)` runs the lifespan, so the table is created.',
        code: `from fastapi.testclient import TestClient
from main import app

with TestClient(app) as client:
    def show(r):
        print(f"{r.request.method} {r.request.url.path} -> {r.status_code} {r.text}")
    show(client.post("/todos", json={"title": "Learn SQLAlchemy"}))
    show(client.post("/todos", json={"title": "Build CRUD API"}))
    show(client.get("/todos"))
    show(client.get("/todos/1"))
    show(client.patch("/todos/1", json={"done": True}))
    show(client.delete("/todos/2"))
    show(client.get("/todos/2"))
    show(client.get("/todos"))
    show(client.post("/todos", json={}))`,
        lineByLine: [
          { lines: '4', text: 'Using TestClient as a context manager triggers the lifespan (startup/shutdown).' },
          { lines: '5-6', text: 'A helper that prints method, path, status code and raw body.' },
          { lines: '7-15', text: 'Exercise every endpoint, including error paths (404 and 422).' },
        ],
        run: 'python test_run.py',
        output: `POST /todos -> 201 {"id":1,"title":"Learn SQLAlchemy","done":false}
...
POST /todos -> 422 {"detail":[{"type":"missing","loc":["body","title"],"msg":"Field required","input":{}}]}`,
        outputNote: 'Same real output as the previous example (shortened here).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Returning the ORM object without `response_model` / `from_attributes`.',
        why: 'Without a schema FastAPI may fail to serialise it or expose every column.',
        fix: 'Declare `response_model=TodoRead` and set `from_attributes=True` on the schema.',
      },
      {
        mistake: 'Using `payload.model_dump()` (without exclude_unset) for PATCH.',
        why: 'Fields the client did not send become `None` and overwrite real data.',
        fix: 'Use `model_dump(exclude_unset=True)`.',
      },
      {
        mistake: 'Returning a body with 204 No Content.',
        why: '204 must not have a body; some clients break.',
        fix: 'Return nothing (`None`) from a 204 endpoint.',
      },
    ],
    bestPractices: [
      'Separate Create / Update / Read schemas per resource.',
      'Return 201 for creation, 204 for deletion, 404 for missing ids.',
      'Cap `limit` (e.g. `Query(100, le=100)`) to protect the database.',
      'Move to Alembic before the first production deploy.',
    ],
    realWorld:
      'An ML team exposes `/experiments` with exactly this CRUD shape so data scientists can register runs, list them, update their status and delete failed ones from a notebook with `httpx`.',
    quiz: [
      {
        question: 'Why does TodoUpdate make every field optional?',
        options: ['To speed up validation', 'So PATCH can update only some fields', 'Because SQLite requires it', 'To allow deleting'],
        answer: 1,
        explanation: 'PATCH sends partial data; optional fields plus exclude_unset apply only what was sent.',
      },
      {
        question: 'What does `from_attributes=True` enable?',
        options: ['Reading values from object attributes (ORM objects)', 'Reading from environment variables', 'Async validation', 'Database writes'],
        answer: 0,
        explanation: 'Pydantic can build the schema from `todo.id`, `todo.title`, … instead of a dict.',
      },
      {
        question: 'A client sends `POST /todos` with `{}`. What happens?',
        options: ['A todo with empty title is created', '422 before the endpoint runs', '500 error from the database', '404'],
        answer: 1,
        explanation: '`title` is required in TodoCreate, so validation fails with 422 and no session work is done.',
      },
    ],
    challenge: {
      title: 'Add filtering and a due date',
      description: 'Extend the Todo API: add an optional `due: date | None` column, accept it in create/update, and let `GET /todos?done=true` filter by completion.',
      hints: [
        'Add `due: Mapped[date | None]` to the model and `due: date | None = None` to the schemas.',
        'Add `done: bool | None = None` as a query parameter.',
        'Build the statement step by step: `stmt = select(Todo)`; `if done is not None: stmt = stmt.where(Todo.done == done)`.',
        'Delete todos.db (create_all does not alter existing tables) — or better, add an Alembic migration.',
      ],
      solution: `@app.get("/todos", response_model=list[TodoRead])
def list_todos(db: DbSession, done: bool | None = None, skip: int = 0, limit: int = 100):
    stmt = select(Todo).order_by(Todo.id)
    if done is not None:
        stmt = stmt.where(Todo.done == done)
    return db.scalars(stmt.offset(skip).limit(limit)).all()`,
      solutionExplanation: 'Statements are immutable builders: each `.where()` returns a new statement, so you can add filters conditionally before executing.',
    },
  },
  {
    id: 'alembic-migrations',
    moduleId: 'm09',
    groupId: 'm09-crud',
    title: 'Alembic Migrations',
    summary: 'Version-control your database schema: Alembic generates migration scripts from your models and applies them with upgrade/downgrade.',
    kind: 'tool',
    difficulty: 'intermediate',
    estimatedMinutes: 30,
    prerequisites: ['sqlalchemy-models', 'database-engines'],
    related: ['fastapi-crud-api', 'database-engines', 'github-actions-ci', 'docker-compose'],
    keywords: ['alembic', 'migration', 'autogenerate', 'upgrade head', 'downgrade', 'revision', 'env.py', 'target_metadata', 'schema change'],
    learningObjectives: [
      'Explain why create_all is not enough once you have real data',
      'Initialise Alembic and connect env.py to your models',
      'Generate a migration with --autogenerate, review it, and apply it',
      'Check the current revision, history, and roll back',
    ],
    what:
      '**Alembic** is the migration tool for SQLAlchemy (written by the same author). A **migration** is a small Python script that changes the database schema — create a table, add a column, add an index — with an `upgrade()` function and a matching `downgrade()` function. Alembic keeps the scripts in order and records in the database (table `alembic_version`) which one was applied last.',
    why:
      '`create_all()` only creates *missing* tables; it never adds a column to an existing table or changes a type. In production you cannot just delete the database and start over — it contains real users\' data. Migrations change the schema **step by step, repeatably, on every environment** (your laptop, CI, staging, production), and they live in git next to the code that needs them.',
    how:
      '1. `alembic init alembic` — creates `alembic.ini`, `alembic/env.py`, `alembic/versions/`.\n2. Configure the database URL (in `alembic.ini` or, better, from your settings inside `env.py`).\n3. In `env.py` set `target_metadata = Base.metadata` so Alembic knows your models.\n4. `alembic revision --autogenerate -m "create users table"` — Alembic compares the models with the real database and writes a script with the differences.\n5. **Review the script** (autogenerate is good, not perfect).\n6. `alembic upgrade head` — apply all pending migrations.\n7. Change a model → repeat steps 4–6. `alembic downgrade -1` undoes the last one.',
    when:
      'From the first time your app holds data you care about — ideally from day one of a real project. Run `alembic upgrade head` as part of every deployment.',
    whenNot:
      'Throw-away prototypes and test databases can keep using `create_all()` (tests often build a fresh schema per run).',
    where:
      'Nearly every production FastAPI + SQLAlchemy project; the full-stack FastAPI template runs `alembic upgrade head` in a pre-start script before the server starts.',
    analogy:
      'Migrations are git commits for your database structure: each one is a small, named, ordered change, and you can move forward (upgrade) or back (downgrade) through the history.',
    explanation: [
      {
        heading: 'The files Alembic creates',
        body: '- `alembic.ini` — configuration (script location, logging, optional `sqlalchemy.url`).\n- `alembic/env.py` — Python code that connects to the database and sets `target_metadata`. You edit this once.\n- `alembic/script.py.mako` — template for new migration files.\n- `alembic/versions/` — your migration scripts, one per change.',
      },
      {
        heading: 'Wiring env.py to your app',
        body: '```python\n# alembic/env.py (excerpt)\nfrom app.config import settings\nfrom app.models import Base   # import ALL models via this module\n\nconfig.set_main_option("sqlalchemy.url", settings.database_url)\ntarget_metadata = Base.metadata\n```\nIf a model module is never imported, autogenerate will not see its table (and may even generate a `drop_table`!).',
      },
      {
        heading: 'What autogenerate detects (and misses)',
        body: 'Detects: added/removed tables and columns, nullable changes, indexes, unique constraints, foreign keys (and type changes by default in recent versions).\n\nMisses or gets wrong: **renamed** tables/columns (it sees a drop + add — you would lose data!), some server defaults, and data changes. Always read the generated script and edit it when needed (e.g. replace drop+add with `op.alter_column(..., new_column_name=...)`).',
      },
      {
        heading: 'Everyday commands',
        body: '- `alembic upgrade head` — apply everything.\n- `alembic downgrade -1` — undo one step.\n- `alembic current` — which revision is the DB at?\n- `alembic history` — list migrations.\n- `alembic upgrade head --sql` — print the SQL instead of running it (great for review by a DBA).',
      },
      {
        heading: 'SQLite and ALTER TABLE',
        body: 'SQLite supports only a few `ALTER TABLE` operations (adding a column works; changing a column type does not). For such changes Alembic offers **batch mode** (`with op.batch_alter_table("users") as batch: ...`), which copies the table. Enable it with `render_as_batch=True` in `env.py` when you target SQLite.',
      },
    ],
    examples: [
      {
        id: 'alembic-init',
        title: 'Step 1 — initialise Alembic',
        language: 'bash',
        code: `pip install alembic
alembic init alembic`,
        output: `Creating directory ./alembic ...  done
Creating directory ./alembic/versions ...  done
Generating ./alembic/script.py.mako ...  done
Generating ./alembic/README ...  done
Generating ./alembic/env.py ...  done
Generating ./alembic.ini ...  done
Please edit configuration/connection/logging settings in ./alembic.ini before proceeding.`,
        outputNote: 'Real output from Alembic 1.20 (absolute paths shortened to ./).',
      },
      {
        id: 'alembic-models-env',
        title: 'Step 2 — the model and the two config lines',
        language: 'python',
        filename: 'app/models.py',
        code: `from sqlalchemy import String
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True)


# ---- alembic.ini: change this line ----
# sqlalchemy.url = sqlite:///./app.db
#
# ---- alembic/env.py: replace "target_metadata = None" with ----
# from app.models import Base
# target_metadata = Base.metadata`,
        lineByLine: [
          { lines: '5-12', text: 'A normal SQLAlchemy model in `app/models.py` (with an empty `app/__init__.py`).' },
          { lines: '15-16', text: 'Tell Alembic which database to migrate. In real apps set it from your settings inside env.py instead of hard-coding it.' },
          { lines: '18-20', text: 'Give Alembic your metadata so `--autogenerate` can compare models with the database. `alembic.ini` already contains `prepend_sys_path = .`, so `app` is importable.' },
        ],
      },
      {
        id: 'alembic-autogenerate-upgrade',
        title: 'Step 3 — autogenerate the first migration and apply it',
        language: 'bash',
        code: `alembic revision --autogenerate -m "create users table"
alembic upgrade head`,
        output: `INFO  [alembic.runtime.migration] Context impl SQLiteImpl.
INFO  [alembic.runtime.migration] Will assume non-transactional DDL.
INFO  [alembic.runtime.plugins] setting up autogenerate plugin alembic.autogenerate.schemas
INFO  [alembic.runtime.plugins] setting up autogenerate plugin alembic.autogenerate.tables
INFO  [alembic.runtime.plugins] setting up autogenerate plugin alembic.autogenerate.types
INFO  [alembic.runtime.plugins] setting up autogenerate plugin alembic.autogenerate.constraints
INFO  [alembic.runtime.plugins] setting up autogenerate plugin alembic.autogenerate.defaults
INFO  [alembic.runtime.plugins] setting up autogenerate plugin alembic.autogenerate.comments
INFO  [alembic.autogenerate.compare.tables] Detected added table 'users'
Generating ./alembic/versions/418a67d23ab2_create_users_table.py ...  done
INFO  [alembic.runtime.migration] Context impl SQLiteImpl.
INFO  [alembic.runtime.migration] Will assume non-transactional DDL.
INFO  [alembic.runtime.migration] Running upgrade  -> 418a67d23ab2, create users table`,
        outputNote: 'Real output from Alembic 1.20 against SQLite. Your revision id (418a67d23ab2) will be different.',
      },
      {
        id: 'alembic-generated-script',
        title: 'The generated migration script',
        language: 'python',
        filename: 'alembic/versions/418a67d23ab2_create_users_table.py',
        code: `"""create users table

Revision ID: 418a67d23ab2
Revises:
Create Date: 2026-12-05 19:53:24.779742

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '418a67d23ab2'
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # ### commands auto generated by Alembic - please adjust! ###
    op.create_table('users',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('email', sa.String(length=255), nullable=False),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('email')
    )
    # ### end Alembic commands ###


def downgrade() -> None:
    """Downgrade schema."""
    # ### commands auto generated by Alembic - please adjust! ###
    op.drop_table('users')
    # ### end Alembic commands ###`,
        lineByLine: [
          { lines: '15-16', text: '`revision` is this script\'s id; `down_revision` points to the previous one (None = first migration). This chain defines the order.' },
          { lines: '21-30', text: '`upgrade()` — what to do to move forward: create the users table with its constraints.' },
          { lines: '33-37', text: '`downgrade()` — the exact reverse, used by `alembic downgrade`.' },
        ],
        outputNote: 'This is the real file Alembic generated.',
      },
      {
        id: 'alembic-second-migration',
        title: 'Step 4 — change the model, migrate again, inspect, roll back',
        language: 'bash',
        description: 'We add `full_name: Mapped[str | None] = mapped_column(String(100))` to `User`, then:',
        code: `alembic revision --autogenerate -m "add full_name to users"
alembic upgrade head
alembic current
alembic history
alembic downgrade -1
alembic current`,
        output: `INFO  [alembic.autogenerate.compare.tables] Detected added column 'users.full_name'
Generating ./alembic/versions/c4c5cba59e3d_add_full_name_to_users.py ...  done
INFO  [alembic.runtime.migration] Running upgrade 418a67d23ab2 -> c4c5cba59e3d, add full_name to users
c4c5cba59e3d (head)
418a67d23ab2 -> c4c5cba59e3d (head), add full_name to users
<base> -> 418a67d23ab2, create users table
INFO  [alembic.runtime.migration] Running downgrade c4c5cba59e3d -> 418a67d23ab2, add full_name to users
418a67d23ab2

# generated upgrade():   op.add_column('users', sa.Column('full_name', sa.String(length=100), nullable=True))
# generated downgrade(): op.drop_column('users', 'full_name')`,
        outputNote: 'Real output (repeated "Context impl SQLiteImpl" / plugin INFO lines removed for readability). Revision ids will differ on your machine.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Autogenerate produces an empty migration.',
        why: '`target_metadata` is still `None`, or the module defining the models was never imported in env.py.',
        fix: 'Set `target_metadata = Base.metadata` and import every model module (e.g. through `app/models/__init__.py`).',
      },
      {
        mistake: 'Applying an autogenerated migration for a renamed column without reading it.',
        why: 'Alembic sees "column removed + column added" → `drop_column` deletes the data.',
        fix: 'Review every script; change it to `op.alter_column(..., new_column_name=...)`.',
      },
      {
        mistake: 'Mixing `create_all()` at startup with Alembic in production.',
        why: 'Tables get created outside Alembic\'s history; later migrations fail with "table already exists".',
        fix: 'In production, only Alembic changes the schema. Keep `create_all` for tests/demos.',
      },
      {
        mistake: 'Editing a migration that was already applied in production.',
        why: 'The database already ran the old version; the edit never runs there and environments drift.',
        fix: 'Write a new migration for every further change.',
      },
    ],
    bestPractices: [
      'Commit migration scripts to git together with the model change.',
      'Review and test every autogenerated script (upgrade **and** downgrade).',
      'Run `alembic upgrade head` automatically in CI/deploy before the new code serves traffic.',
      'Read the database URL from settings in env.py instead of hard-coding it in alembic.ini.',
      'Use `render_as_batch=True` for SQLite.',
    ],
    realWorld:
      'A team adds a `phone_number` column: one PR changes the model, includes the autogenerated migration (reviewed by a teammate), CI runs `alembic upgrade head` on a fresh Postgres container plus the test suite, and the deploy job runs the migration in production before rolling out the new containers.',
    quiz: [
      {
        question: 'Why is `Base.metadata.create_all()` not enough for production schema changes?',
        options: ['It is too slow', 'It never alters existing tables', 'It only works on SQLite', 'It deletes data'],
        answer: 1,
        explanation: 'create_all only creates missing tables; it cannot add a column to an existing one.',
      },
      {
        question: 'What must env.py set for --autogenerate to work?',
        options: ['target_metadata = Base.metadata', 'echo = True', 'autoflush = False', 'app = FastAPI()'],
        answer: 0,
        explanation: 'Alembic compares `target_metadata` (your models) with the live database.',
      },
      {
        question: 'Which command applies all pending migrations?',
        options: ['alembic apply', 'alembic upgrade head', 'alembic migrate', 'alembic init'],
        answer: 1,
        explanation: '`upgrade head` runs every migration up to the newest one.',
      },
      {
        question: 'Where does Alembic store which migration a database is at?',
        options: ['alembic.ini', 'A table called alembic_version', 'env.py', 'Environment variable'],
        answer: 1,
        explanation: 'The `alembic_version` table holds the current revision id.',
      },
    ],
  },
];
