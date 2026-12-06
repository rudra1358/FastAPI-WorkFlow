import type { Project } from '../../types/content';

import mainPy from '../../../../examples/projects/task-api/app/main.py?raw';
import databasePy from '../../../../examples/projects/task-api/app/database.py?raw';
import modelsPy from '../../../../examples/projects/task-api/app/models.py?raw';
import schemasPy from '../../../../examples/projects/task-api/app/schemas.py?raw';
import crudPy from '../../../../examples/projects/task-api/app/crud.py?raw';
import tasksRouterPy from '../../../../examples/projects/task-api/app/routers/tasks.py?raw';
import conftestPy from '../../../../examples/projects/task-api/tests/conftest.py?raw';
import testTasksPy from '../../../../examples/projects/task-api/tests/test_tasks.py?raw';
import requirementsTxt from '../../../../examples/projects/task-api/requirements.txt?raw';
import dockerfile from '../../../../examples/projects/task-api/Dockerfile?raw';
import pytestIni from '../../../../examples/projects/task-api/pytest.ini?raw';

const project: Project = {
  id: 'task-api',
  title: 'Task Management REST API',
  track: 'backend',
  level: 'beginner',
  levelLabel: 'Beginner',
  icon: 'ListTodo',
  color: 'emerald',
  summary:
    'Your first complete backend: a to-do task API with full CRUD, Pydantic validation, a SQLite database through SQLAlchemy 2.0, filtering, pagination and a pytest suite.',
  objective:
    'Build — from an empty folder — a small but *real* REST API that stores tasks in a database. By the end you will understand how a request travels through a router, a dependency, a CRUD function and the database, and how to prove it all works with automated tests.',
  features: [
    'Create, read, update (partial PATCH) and delete tasks — the four CRUD operations',
    'Request validation with Pydantic (empty titles are rejected with 422)',
    'SQLite database accessed with SQLAlchemy 2.0 (`Mapped`, `mapped_column`, `select()`)',
    'Filter tasks by completion state: `GET /tasks?completed=true`',
    'Simple pagination with `skip` and `limit` query parameters',
    'A reusable `get_task_or_404` dependency that returns a clean 404 error',
    'Clean, small structure: main / database / models / schemas / crud / routers',
    '8 automated tests running against an in-memory database',
  ],
  techStack: ['Python 3.12', 'FastAPI', 'Pydantic v2', 'SQLAlchemy 2.0', 'SQLite', 'pytest', 'TestClient (httpx)', 'Docker'],
  prerequisites: [
    'first-endpoint',
    'path-parameters',
    'query-parameters',
    'request-body',
    'response-model',
    'pydantic-basemodel',
    'apirouter',
    'depends',
    'sqlalchemy-models',
    'crud-operations',
  ],
  architecture: {
    type: 'sequence',
    title: 'What happens when you call POST /tasks',
    caption: 'Follow one "create task" request through every layer of the project.',
    actors: [
      { id: 'client', label: 'Client (Swagger / curl)', icon: 'Globe', color: 'sky' },
      { id: 'router', label: 'routers/tasks.py', icon: 'Route', color: 'emerald' },
      { id: 'pydantic', label: 'schemas.py (Pydantic)', icon: 'ShieldCheck', color: 'violet' },
      { id: 'crud', label: 'crud.py', icon: 'Wrench', color: 'amber' },
      { id: 'db', label: 'SQLite (tasks.db)', icon: 'Database', color: 'orange' },
    ],
    steps: [
      {
        from: 'client',
        to: 'router',
        label: 'POST /tasks',
        detail: 'The client sends JSON in the request body. FastAPI matches the path and method to create_task() in the tasks router.',
        payload: '{"title": "Buy milk", "description": "2 litres, semi-skimmed"}',
      },
      {
        from: 'router',
        to: 'pydantic',
        label: 'validate body as TaskCreate',
        detail: 'Because the function parameter is `data: TaskCreate`, FastAPI asks Pydantic to check the JSON: title must be 1–200 characters, completed must be a boolean.',
      },
      {
        from: 'pydantic',
        to: 'client',
        label: '422 if invalid',
        detail: 'If validation fails (e.g. empty title) FastAPI answers 422 immediately. Your function never runs and nothing touches the database.',
        error: true,
      },
      {
        from: 'router',
        to: 'crud',
        label: 'crud.create_task(db, data)',
        detail: 'The `get_db` dependency opened a database Session. The route passes it and the validated data to the CRUD function.',
      },
      {
        from: 'crud',
        to: 'db',
        label: 'INSERT INTO tasks …',
        detail: 'SQLAlchemy turns the Task object into an INSERT statement, commits the transaction and reloads the generated id and created_at.',
      },
      {
        from: 'crud',
        to: 'router',
        label: 'Task ORM object',
        detail: 'The new row comes back as a Python Task object.',
      },
      {
        from: 'router',
        to: 'client',
        label: '201 Created',
        detail: 'response_model=TaskRead converts the ORM object to JSON (from_attributes=True) and FastAPI sends it with status 201. Afterwards get_db closes the session.',
        payload: '{"id": 1, "title": "Buy milk", "completed": false, ...}',
      },
    ],
  },
  folderStructure: `task-api/
├── app/
│   ├── __init__.py          # makes "app" a package (enables "from app import ...")
│   ├── main.py              # creates the FastAPI app, lifespan, includes routers
│   ├── database.py          # engine, SessionLocal, Base, get_db dependency
│   ├── models.py            # Task ORM model  -> "tasks" table
│   ├── schemas.py           # TaskCreate / TaskUpdate / TaskRead (Pydantic)
│   ├── crud.py              # functions that read/write the database
│   └── routers/
│       ├── __init__.py
│       └── tasks.py         # the /tasks endpoints
├── tests/
│   ├── __init__.py
│   ├── conftest.py          # test client + in-memory database fixture
│   └── test_tasks.py        # 8 tests
├── Dockerfile
├── pytest.ini
├── requirements.txt
├── README.md
└── .gitignore               # ignores tasks.db, __pycache__, .venv`,
  steps: [
    {
      id: 'setup',
      title: '1. Create the project and a virtual environment',
      body: 'Make an empty folder, create a *virtual environment* (an isolated place for this project\'s packages) and install the dependencies.\n\n- `fastapi[standard]` brings FastAPI plus Uvicorn (the server) and the `fastapi` command.\n- `sqlalchemy` is the database toolkit (ORM = Object-Relational Mapper: it turns Python objects into SQL rows).\n- `pytest` + `httpx` are for testing.',
      code: [
        {
          language: 'bash',
          code: `mkdir task-api && cd task-api
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\\Scripts\\activate
pip install "fastapi[standard]" sqlalchemy pytest httpx
mkdir -p app/routers tests
touch app/__init__.py app/routers/__init__.py tests/__init__.py`,
        },
      ],
    },
    {
      id: 'database',
      title: '2. Connect to the database (app/database.py)',
      body: 'Three objects make up the database layer:\n\n- **engine** — knows *how* to talk to the database (here: a file called `tasks.db`).\n- **SessionLocal** — a factory that creates *sessions*. A session is a short conversation with the database: you add/change objects, then `commit()`.\n- **Base** — the parent class for every table model.\n\n`get_db()` is a **dependency with `yield`**: FastAPI runs the code before `yield` when a request starts and the `finally` block after the response is sent — so every request gets its own session and it is always closed.',
      code: [
        {
          language: 'python',
          filename: 'app/database.py',
          code: `engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()`,
        },
      ],
    },
    {
      id: 'model',
      title: '3. Describe the table with a model (app/models.py)',
      body: 'A **model** is a Python class that maps to a table. In SQLAlchemy 2.0 style each column is a class attribute typed with `Mapped[...]`:\n\n- `Mapped[int]` + `primary_key=True` → an auto-incrementing id.\n- `Mapped[str | None]` → a column that may be NULL.\n- `index=True` on `completed` makes `WHERE completed = ...` fast, because we filter on it.',
      code: [
        {
          language: 'python',
          filename: 'app/models.py',
          code: `class Task(Base):
    __tablename__ = "tasks"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(200))
    description: Mapped[str | None] = mapped_column(Text, default=None)
    completed: Mapped[bool] = mapped_column(default=False, index=True)
    created_at: Mapped[datetime] = mapped_column(default=utc_now)`,
        },
      ],
    },
    {
      id: 'schemas',
      title: '4. Define what goes in and out (app/schemas.py)',
      body: 'Models describe the **database**; schemas describe the **API**. Keeping them separate means a client can never set `id` or `created_at` itself.\n\n- `TaskCreate` — required `title`, optional `description` and `completed`.\n- `TaskUpdate` — every field optional, for PATCH (partial update).\n- `TaskRead` — what we return. `from_attributes=True` lets Pydantic read attributes from an ORM object instead of a dict.',
      code: [
        {
          language: 'python',
          filename: 'app/schemas.py',
          code: `class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200, examples=["Buy milk"])
    description: str | None = Field(default=None, max_length=2000)
    completed: bool = False

class TaskRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    description: str | None
    completed: bool
    created_at: datetime`,
        },
      ],
    },
    {
      id: 'crud',
      title: '5. Write the CRUD functions (app/crud.py)',
      body: 'All database code lives in one file. Routes call these functions; they never write SQL themselves.\n\nTwo details worth noticing:\n\n- The filter is only added **if** the client sent `completed` — `None` means "don\'t filter".\n- `update_task` uses `model_dump(exclude_unset=True)`, which returns **only the fields the client actually sent**. That is what makes PATCH a *partial* update.',
      code: [
        {
          language: 'python',
          filename: 'app/crud.py',
          code: `def list_tasks(db, completed=None, skip=0, limit=100):
    stmt = select(Task).order_by(Task.id)
    if completed is not None:
        stmt = stmt.where(Task.completed == completed)
    return list(db.scalars(stmt.offset(skip).limit(limit)))

def update_task(db, task, data: TaskUpdate):
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(task, field, value)
    db.commit()
    db.refresh(task)
    return task`,
        },
      ],
    },
    {
      id: 'router',
      title: '6. Expose the endpoints (app/routers/tasks.py)',
      body: 'An `APIRouter` groups related endpoints under one prefix (`/tasks`).\n\nThe neat trick here is `get_task_or_404` — a **dependency** that loads a task by id or raises a 404. The read, update and delete routes just declare `task: TaskOr404` and receive a ready-to-use object. No copy-pasted "if not found" checks.\n\n`Annotated[...]` aliases (`DbSession`, `TaskOr404`) keep the function signatures short and readable.',
      code: [
        {
          language: 'python',
          filename: 'app/routers/tasks.py',
          code: `DbSession = Annotated[Session, Depends(get_db)]

def get_task_or_404(task_id: int, db: DbSession) -> Task:
    task = crud.get_task(db, task_id)
    if task is None:
        raise HTTPException(status_code=404, detail=f"Task {task_id} not found")
    return task

TaskOr404 = Annotated[Task, Depends(get_task_or_404)]

@router.patch("/{task_id}", response_model=TaskRead)
def update_task(data: TaskUpdate, task: TaskOr404, db: DbSession):
    return crud.update_task(db, task, data)`,
        },
      ],
    },
    {
      id: 'main',
      title: '7. Create the app (app/main.py)',
      body: 'The `lifespan` function runs once when the server starts. We use it to create the tables (`create_all` does nothing if they already exist). Then we plug the router into the app.\n\nStart the dev server — it reloads automatically when you save a file:',
      code: [
        {
          language: 'python',
          filename: 'app/main.py',
          code: `@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield

app = FastAPI(title="Task Management API", version="1.0.0", lifespan=lifespan)
app.include_router(tasks.router)`,
        },
        { language: 'bash', code: 'fastapi dev app/main.py' },
      ],
      output: ` ⚡️ Starting FastAPI in development mode

 🐍 Using import string: app.main:app

 🌐 Server started at http://127.0.0.1:8000
    Documentation at http://127.0.0.1:8000/docs

INFO:     Will watch for changes in these directories: ['/path/to/task-api']
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
INFO:     Started reloader process [9041] using WatchFiles
INFO:     Started server process [9061]
INFO:     Waiting for application startup.
INFO:     Application startup complete.`,
    },
    {
      id: 'try-it',
      title: '8. Try it in Swagger UI or with curl',
      body: 'Open **http://127.0.0.1:8000/docs**, expand `POST /tasks`, click *Try it out* and send a task. Or use curl from another terminal. This is the real response:',
      code: [
        {
          language: 'bash',
          code: `curl -X POST http://127.0.0.1:8000/tasks \\
  -H "Content-Type: application/json" \\
  -d '{"title": "Buy milk", "description": "2 litres, semi-skimmed"}'`,
        },
      ],
      output: `{
  "id": 1,
  "title": "Buy milk",
  "description": "2 litres, semi-skimmed",
  "completed": false,
  "created_at": "2026-12-05T19:54:31.718566"
}`,
    },
    {
      id: 'validation',
      title: '9. See validation and errors working',
      body: 'Send an empty title and FastAPI answers **422** with an exact pointer to the problem (`["body", "title"]`). Ask for a task that does not exist and our dependency returns **404**. You wrote no `if` statements for the 422 — Pydantic did it.',
      code: [{ language: 'bash', code: `curl -X POST http://127.0.0.1:8000/tasks -H "Content-Type: application/json" -d '{"title": ""}'` }],
      output: `{
  "detail": [
    {
      "type": "string_too_short",
      "loc": ["body", "title"],
      "msg": "String should have at least 1 character",
      "input": "",
      "ctx": {"min_length": 1}
    }
  ]
}`,
    },
    {
      id: 'tests',
      title: '10. Write automated tests (tests/)',
      body: 'Clicking around in Swagger is not proof. Tests are.\n\n`conftest.py` creates a **fresh in-memory SQLite database** for every test and uses `app.dependency_overrides[get_db]` to make the app use it instead of `tasks.db`. Your real data is never touched and each test starts empty.\n\n`StaticPool` matters: an in-memory SQLite database lives inside one connection, so all sessions must share that single connection.',
      code: [
        {
          language: 'python',
          filename: 'tests/test_tasks.py',
          code: `def test_partial_update(client):
    task = create(client, description="keep me")
    response = client.patch(f"/tasks/{task['id']}", json={"completed": True})
    assert response.status_code == 200
    body = response.json()
    assert body["completed"] is True
    assert body["description"] == "keep me"  # untouched field kept its value`,
        },
        { language: 'bash', code: 'pytest -v' },
      ],
      output: `tests/test_tasks.py::test_create_task PASSED                             [ 12%]
tests/test_tasks.py::test_create_task_validation_error PASSED            [ 25%]
tests/test_tasks.py::test_list_and_filter_tasks PASSED                   [ 37%]
tests/test_tasks.py::test_pagination PASSED                              [ 50%]
tests/test_tasks.py::test_read_task PASSED                               [ 62%]
tests/test_tasks.py::test_read_missing_task_returns_404 PASSED           [ 75%]
tests/test_tasks.py::test_partial_update PASSED                          [ 87%]
tests/test_tasks.py::test_delete_task PASSED                             [100%]

============================== 8 passed in 0.43s ===============================`,
    },
    {
      id: 'docker',
      title: '11. Package it with Docker',
      body: 'A Dockerfile describes an image that contains Python, your dependencies and your code, so the app runs the same everywhere. `fastapi run` is the production command (no auto-reload, listens on 0.0.0.0).',
      code: [
        { language: 'dockerfile', filename: 'Dockerfile', code: dockerfile },
        { language: 'bash', code: 'docker build -t task-api .\ndocker run -p 8000:8000 task-api' },
      ],
    },
  ],
  files: [
    { path: 'app/main.py', language: 'python', code: mainPy, explanation: 'Creates the FastAPI application with a title/version for the docs, a `lifespan` that creates the tables once at startup, and includes the tasks router. Also a tiny `/` endpoint so visiting the root URL is not a 404.' },
    { path: 'app/database.py', language: 'python', code: databasePy, explanation: 'Database plumbing: the SQLite URL, the engine (with `check_same_thread=False`, required for SQLite + FastAPI), the `SessionLocal` factory, the declarative `Base`, and the `get_db` dependency that opens and always closes one session per request.' },
    { path: 'app/models.py', language: 'python', code: modelsPy, explanation: 'The `Task` ORM model in SQLAlchemy 2.0 style. `Mapped[...]` type hints define column types and nullability; `default=utc_now` fills `created_at` automatically.' },
    { path: 'app/schemas.py', language: 'python', code: schemasPy, explanation: 'Pydantic schemas for the API contract: `TaskCreate` (input for POST), `TaskUpdate` (all-optional input for PATCH) and `TaskRead` (output, reads ORM objects thanks to `from_attributes=True`).' },
    { path: 'app/crud.py', language: 'python', code: crudPy, explanation: 'The data-access functions. Each takes a Session and does one job: create, list (with optional filter + pagination), get by id, update (only the sent fields) and delete.' },
    { path: 'app/routers/tasks.py', language: 'python', code: tasksRouterPy, explanation: 'The five HTTP endpoints. Uses `Annotated` aliases for dependencies, `Query(...)` constraints for pagination (`limit` between 1 and 100) and the `get_task_or_404` dependency to share the "load or 404" logic.' },
    { path: 'tests/conftest.py', language: 'python', code: conftestPy, explanation: 'The `client` fixture: builds an in-memory SQLite engine with `StaticPool`, creates the tables, overrides `get_db`, yields a `TestClient`, then cleans everything up so tests are isolated.' },
    { path: 'tests/test_tasks.py', language: 'python', code: testTasksPy, explanation: 'Eight tests covering the happy paths (create, list, read, update, delete), filtering, pagination and the two error cases (422 validation, 404 not found).' },
    { path: 'requirements.txt', language: 'text', code: requirementsTxt, explanation: 'Direct dependencies with minimum versions. For a deployed app you would pin exact versions (`pip freeze > requirements.txt`) so every build is identical.' },
    { path: 'pytest.ini', language: 'ini', code: pytestIni, explanation: 'Tells pytest where tests live and sets the asyncio fixture scope (silences a pytest-asyncio deprecation warning if that plugin is installed).' },
    { path: 'Dockerfile', language: 'dockerfile', code: dockerfile, explanation: 'A minimal image: slim Python base, install requirements first (so Docker can cache that layer), copy the code, run with `fastapi run`.' },
  ],
  endpoints: [
    {
      method: 'GET',
      path: '/',
      description: 'Health/welcome message.',
      response: `{
  "message": "Task API is running. Open /docs for the interactive documentation."
}`,
    },
    {
      method: 'POST',
      path: '/tasks',
      description: 'Create a task. Returns 201 with the stored task, or 422 if the body is invalid.',
      request: `{"title": "Buy milk", "description": "2 litres, semi-skimmed"}`,
      response: `201 Created
{
  "id": 1,
  "title": "Buy milk",
  "description": "2 litres, semi-skimmed",
  "completed": false,
  "created_at": "2026-12-05T19:54:31.718566"
}`,
    },
    {
      method: 'GET',
      path: '/tasks',
      description: 'List tasks. Optional query parameters: `completed` (true/false), `skip` (≥ 0), `limit` (1–100, default 20).',
      request: 'GET /tasks?completed=true',
      response: `200 OK
[
  {
    "id": 2,
    "title": "Read FastAPI docs",
    "description": null,
    "completed": true,
    "created_at": "2026-12-05T19:54:31.725402"
  }
]`,
    },
    {
      method: 'GET',
      path: '/tasks/{task_id}',
      description: 'Get one task by id, or 404.',
      request: 'GET /tasks/42',
      response: `404 Not Found
{
  "detail": "Task 42 not found"
}`,
    },
    {
      method: 'PATCH',
      path: '/tasks/{task_id}',
      description: 'Partially update a task — only the fields you send are changed.',
      request: `PATCH /tasks/1
{"completed": true}`,
      response: `200 OK
{
  "id": 1,
  "title": "Buy milk",
  "description": "2 litres, semi-skimmed",
  "completed": true,
  "created_at": "2026-12-05T19:54:31.718566"
}`,
    },
    {
      method: 'DELETE',
      path: '/tasks/{task_id}',
      description: 'Delete a task. Returns 204 No Content (an empty body) or 404.',
      request: 'DELETE /tasks/2',
      response: '204 No Content (empty body)',
    },
  ],
  testing: `Run the suite from the project folder:

\`\`\`bash
pytest -q
\`\`\`

Real output:

\`\`\`text
........                                                                 [100%]
8 passed in 0.18s
\`\`\`

**How the tests are isolated:** the \`client\` fixture in \`tests/conftest.py\` creates a brand-new in-memory SQLite database per test and swaps it in with \`app.dependency_overrides[get_db]\`. Nothing is written to \`tasks.db\`, and test order never matters.

**What is covered:**
- create → 201 and generated fields (\`id\`, \`created_at\`)
- empty title → 422 pointing at \`["body", "title"]\`
- list, filter by \`completed\`, and \`skip\`/\`limit\` pagination
- read existing → 200, read missing → 404 with a clear message
- PATCH only changes the sent fields
- delete → 204, then reading it → 404

> Tip: \`pytest --cov=app\` (needs \`pytest-cov\`) shows which lines your tests never executed.`,
  commonErrors: [
    {
      mistake: '`ModuleNotFoundError: No module named \'app\'` when running the app or tests',
      why: 'Python can only import `app` if the folder that *contains* `app/` is on the import path, and `app/` must have an `__init__.py`. Running from inside `app/` (or forgetting `__init__.py`) breaks the imports.',
      fix: 'Always run commands from the project root (`task-api/`): `fastapi dev app/main.py`, `pytest`. Make sure `app/__init__.py`, `app/routers/__init__.py` and `tests/__init__.py` exist.',
    },
    {
      mistake: '`sqlite3.ProgrammingError: SQLite objects created in a thread can only be used in that same thread`',
      why: 'FastAPI runs normal `def` endpoints in a thread pool, so the connection may be used by a different thread than the one that created it. SQLite refuses by default.',
      fix: 'Pass `connect_args={"check_same_thread": False}` to `create_engine` (already done in `database.py`). Only needed for SQLite.',
    },
    {
      mistake: 'Tests fail with `no such table: tasks` when using an in-memory database',
      why: '`sqlite://` (in-memory) creates a *new, empty* database for every new connection. The tables were created on one connection and the request used another.',
      fix: 'Use `poolclass=StaticPool` so every session shares one connection (see `conftest.py`).',
    },
    {
      mistake: 'A 422 error with `"loc": ["body"]` and `"msg": "Field required"` when POSTing from code',
      why: 'The request had no JSON body, or it was sent as form data. Common with `requests.post(url, data=...)` or a missing `Content-Type: application/json` header in curl.',
      fix: 'Send JSON: `requests.post(url, json={...})`, `client.post(url, json={...})`, or add `-H "Content-Type: application/json"` in curl.',
    },
    {
      mistake: 'PATCH sets fields you did not send back to `null` / defaults',
      why: 'Using `data.model_dump()` without `exclude_unset=True` includes every field, with `None` for the ones the client omitted.',
      fix: 'Use `data.model_dump(exclude_unset=True)` so only the fields that were actually in the request are applied.',
    },
    {
      mistake: '`created_at` comes back without a timezone (`2026-12-05T19:54:31.718566`, no `Z` / `+00:00`)',
      why: 'SQLite has no real datetime type and SQLAlchemy\'s default `DateTime` column drops tzinfo. The value *is* UTC, but the label is lost.',
      fix: 'Acceptable for a beginner project. In production use PostgreSQL with `DateTime(timezone=True)`, which stores and returns timezone-aware values.',
    },
    {
      mistake: 'Changing a model (adding a column) has no effect on the existing `tasks.db`',
      why: '`create_all()` only creates tables that are missing; it never alters existing ones.',
      fix: 'While learning: delete `tasks.db` and restart. In real projects: use Alembic migrations (see the Production-Ready Backend project).',
    },
  ],
  deployment: `### Option 1 — Docker (any server or cloud)

\`\`\`bash
docker build -t task-api .
docker run -d -p 8000:8000 --name task-api task-api
curl http://localhost:8000/        # {"message": "Task API is running. ..."}
\`\`\`

> SQLite writes \`tasks.db\` *inside* the container, so data disappears when the container is removed. For anything beyond a demo, switch \`DATABASE_URL\` to a managed PostgreSQL database (see the Authentication System project for how).

### Option 2 — Render (PaaS, no Docker knowledge needed)

1. Push the project to a GitHub repository.
2. On render.com create a **New → Web Service** and connect the repo.
3. Runtime: Python. Build command: \`pip install -r requirements.txt\`
4. Start command: \`fastapi run app/main.py --port $PORT\`
5. Deploy and open \`https://<your-service>.onrender.com/docs\`.

> Free/hobby instances usually have an *ephemeral* disk, so SQLite data is wiped on every redeploy or restart. Attach a persistent disk or use a hosted PostgreSQL. Check current pricing and free-tier limits on the provider's site — they change often.

Railway, Fly.io and similar platforms work the same way: install requirements, run \`fastapi run app/main.py --port $PORT\`.`,
  sourcePath: 'examples/projects/task-api',
  scopeNote:
    'Everything listed is fully implemented and tested. Deliberately left out to keep it beginner-sized: authentication (see the Authentication System project), database migrations (see Production-Ready Backend) and a real PostgreSQL database.',
};

export default project;
