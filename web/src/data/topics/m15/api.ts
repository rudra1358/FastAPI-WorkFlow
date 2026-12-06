import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'testclient',
    moduleId: 'm15',
    groupId: 'm15-api',
    title: 'TestClient',
    summary: 'Call your FastAPI app in tests like a real HTTP client — in memory, without starting a server.',
    kind: 'tool',
    difficulty: 'advanced',
    estimatedMinutes: 25,
    prerequisites: ['pytest-basics', 'http-request', 'http-response'],
    related: ['httpx-async-client', 'testing-get-endpoints', 'testing-post-endpoints', 'lifespan-events'],
    keywords: ['TestClient', 'fastapi.testclient', 'httpx', 'httpx2', 'in-memory requests', 'with TestClient', 'websocket_connect'],
    learningObjectives: [
      'Create a TestClient and send GET/POST requests',
      'Read status code, headers and JSON from responses',
      'Know when to use `with TestClient(app)` (lifespan)',
      'Understand what TestClient does under the hood',
    ],
    what:
      '`TestClient` (from `fastapi.testclient`, re-exported from Starlette) is a test HTTP client bound directly to your app. `client.get("/items/1")` builds a request, passes it to the ASGI app **in memory**, and returns a response object with `.status_code`, `.headers`, `.json()`, `.text`.\n\nNo Uvicorn, no port, no network — but your routing, validation, dependencies, middleware and exception handlers all run for real.',
    why:
      'It makes API tests fast (milliseconds), reliable (no ports or servers to manage) and simple (normal synchronous functions — you can test `async def` endpoints without writing async tests).',
    how:
      '1. `client = TestClient(app)`.\n2. Call methods like `get`, `post(json=...)`, `post(data=...)` (form), `post(files=...)`, with `params=` and `headers=`.\n3. TestClient converts the call into an ASGI request and runs the app on an internal event loop (via anyio in a background thread), then gives you a synchronous response.\n4. `with TestClient(app) as client:` additionally runs the **lifespan** startup before and shutdown after the block.\n5. It waits for background tasks to finish before returning, and supports `client.websocket_connect()` and `client.stream()`.',
    when:
      'Almost every FastAPI test: endpoints, auth, validation, error handlers, WebSockets, streaming.',
    whenNot:
      'When the test itself must be `async` (e.g. you need to `await` async fixtures, an async DB session or other coroutines in the same event loop) → use `httpx.AsyncClient` with `ASGITransport` (next topic).',
    where:
      'The FastAPI docs and virtually all FastAPI projects use TestClient for API tests.',
    analogy:
      'A flight simulator: the pilot (your test) uses the real controls (HTTP requests) and the real aircraft software (your app) runs, but nothing actually leaves the ground (no network).',
    explanation: [
      {
        heading: 'Version note: httpx2',
        body: 'TestClient is built on an HTTPX-style client. In Starlette 1.10 (used by FastAPI 0.165) it prefers the **`httpx2`** package and falls back to `httpx` with a deprecation warning. In our run, `type(response).__module__` printed `httpx2`. The response API is the same as httpx\'s (`status_code`, `json()`, `headers`…). Install with `pip install "fastapi[standard]"` or add `httpx2` to your test dependencies if TestClient complains.',
      },
      {
        heading: 'Sending different kinds of data',
        body: '- JSON body: `client.post("/items", json={"name": "Book"})`\n- Form data: `client.post("/token", data={"username": "alice", "password": "..."})`\n- Files: `client.post("/upload", files={"file": ("a.png", b"...", "image/png")})`\n- Query string: `client.get("/items", params={"limit": 5})`\n- Headers: `client.get("/me", headers={"Authorization": "Bearer ..."})`',
      },
      {
        heading: 'Unhandled exceptions',
        body: 'By default, if your endpoint raises an unexpected exception, TestClient re-raises it in the test (so you see the real traceback) instead of returning a 500. Use `TestClient(app, raise_server_exceptions=False)` to receive the 500 response instead.',
      },
    ],
    examples: [
      {
        id: 'testclient-basics',
        title: 'GET with query params, POST with JSON, and a validation error',
        language: 'python',
        filename: 'tc_demo.py',
        code: `from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import BaseModel

app = FastAPI()
ITEMS = {1: {"name": "Pen", "price": 1.5}}


class ItemIn(BaseModel):
    name: str
    price: float


@app.get("/items/{item_id}")
def read_item(item_id: int, detail: bool = False):
    item = ITEMS.get(item_id)
    if item is None:
        return {"error": "not found"}
    return {"id": item_id, **item} if detail else {"id": item_id, "name": item["name"]}


@app.post("/items", status_code=201)
def create_item(item: ItemIn):
    new_id = max(ITEMS) + 1
    ITEMS[new_id] = item.model_dump()
    return {"id": new_id, **ITEMS[new_id]}


client = TestClient(app)
r = client.get("/items/1", params={"detail": True})
print(type(r).__module__, r.status_code, r.headers["content-type"], r.json())
r = client.post("/items", json={"name": "Book", "price": 12})
print(r.status_code, r.json())
r = client.post("/items", json={"name": "Book"})
print(r.status_code, r.json()["detail"][0]["type"], r.json()["detail"][0]["loc"])`,
        lineByLine: [
          { lines: '2', text: 'Import TestClient from FastAPI (same class as Starlette\'s).' },
          { lines: '29', text: 'Bind a client to the app. No server is started.' },
          { lines: '30-31', text: 'GET with a query parameter; read the response module, status, header and JSON.' },
          { lines: '32-33', text: 'POST a JSON body; Pydantic converts price 12 to 12.0.' },
          { lines: '34-35', text: 'Missing field → 422 with a structured error pointing at body.price.' },
        ],
        run: 'python tc_demo.py',
        output: `httpx2 200 application/json {'id': 1, 'name': 'Pen', 'price': 1.5}
201 {'id': 2, 'name': 'Book', 'price': 12.0}
422 missing ['body', 'price']`,
        outputNote: 'Real output with FastAPI 0.165 / Starlette 1.10 (TestClient responses come from httpx2).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Expecting lifespan resources without using `with TestClient(app)`.',
        why: 'Startup code only runs when the client is used as a context manager.',
        fix: 'Use `with TestClient(app) as client:` (e.g. inside a fixture).',
      },
      {
        mistake: 'Sending a JSON body with `data=`.',
        why: '`data=` sends form fields; the endpoint expecting JSON returns 422.',
        fix: 'Use `json=` for JSON bodies, `data=` for forms.',
      },
      {
        mistake: 'Starting Uvicorn in tests and calling it with requests.',
        why: 'Slow, flaky (ports), and harder to override dependencies.',
        fix: 'Use TestClient (or AsyncClient + ASGITransport).',
      },
    ],
    bestPractices: [
      'Create the client in a fixture.',
      'Assert status code first, then the body.',
      'Use `with TestClient(app)` when the app has a lifespan.',
    ],
    realWorld:
      'A team\'s 800 API tests use a `client` fixture built on TestClient. The whole suite runs in 30 seconds on every pull request without starting a single server.',
    quiz: [
      {
        question: 'Does TestClient need a running Uvicorn server?',
        options: ['Yes, on port 8000', 'No, it calls the ASGI app in memory', 'Only for POST', 'Only for async endpoints'],
        answer: 1,
        explanation: 'Requests are passed directly to the app.',
      },
      {
        question: 'How do you trigger lifespan startup/shutdown with TestClient?',
        options: ['client.startup()', 'with TestClient(app) as client:', 'It always runs', 'TestClient(app, lifespan=True)'],
        answer: 1,
        explanation: 'The context manager runs startup on enter and shutdown on exit.',
      },
      {
        question: 'Which argument sends a JSON body?',
        options: ['data=', 'json=', 'params=', 'body='],
        answer: 1,
        explanation: 'json= serializes the object and sets Content-Type: application/json.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'httpx-async-client',
    moduleId: 'm15',
    groupId: 'm15-api',
    title: 'HTTPX AsyncClient + ASGITransport',
    summary: 'Test your app from inside an async test with httpx.AsyncClient and ASGITransport — and remember it does not run lifespan for you.',
    kind: 'tool',
    difficulty: 'advanced',
    estimatedMinutes: 20,
    prerequisites: ['testclient', 'python-async-await'],
    related: ['async-tests', 'async-database', 'lifespan-events'],
    keywords: ['httpx', 'AsyncClient', 'ASGITransport', 'async test', 'base_url', 'lifespan_context'],
    learningObjectives: [
      'Create an AsyncClient that talks to the app via ASGITransport',
      'Write an async test that awaits requests',
      'Run lifespan manually when needed',
    ],
    what:
      '`httpx.AsyncClient` is HTTPX\'s async HTTP client. With `transport=httpx.ASGITransport(app=app)` it sends requests **directly to your ASGI app** instead of over the network. Inside an `async def` test you then `await ac.get("/health")`.',
    why:
      'Sometimes the test itself must be asynchronous: you want to `await` an async database session, call other coroutines, or share one event loop between the app and test code (e.g. async SQLAlchemy engines are bound to an event loop). TestClient runs the app in a separate thread and loop, which can clash with such resources.',
    how:
      '1. Mark the test as async with `@pytest.mark.anyio` (see Async Tests).\n2. `async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as ac:`\n3. `r = await ac.get("/health")` — the request goes straight into the app on the **same event loop** as your test.\n4. Lifespan is **not** run by ASGITransport. If the app needs it, wrap the test in `async with app.router.lifespan_context(app):` (or use the `asgi-lifespan` package\'s `LifespanManager`).',
    when:
      'Async tests, async database fixtures, or testing code that must run in the test\'s event loop.',
    whenNot:
      'For ordinary endpoint tests TestClient is simpler (sync tests, lifespan support, WebSocket helpers).',
    where:
      'FastAPI docs "Async Tests" section; projects using async SQLAlchemy or async Redis in tests.',
    analogy:
      'Same flight simulator as TestClient, but now the pilot sits in the same cockpit as the autopilot (one event loop) instead of watching from the control tower (another thread).',
    explanation: [
      {
        heading: 'base_url is required',
        body: 'ASGITransport still needs a full URL to build requests. Any value works (`http://test`); it becomes the `Host` header your app sees.',
      },
      {
        heading: 'Proof that lifespan is not run',
        body: 'With an app whose lifespan sets `app.state.model = "loaded"`, a plain AsyncClient request returned `{"model": "NOT LOADED"}`; wrapping it in `async with app.router.lifespan_context(app):` returned `{"model": "loaded"}` (verified, see example 2).',
      },
    ],
    examples: [
      {
        id: 'asyncclient-test',
        title: 'Async test of the Todo API health endpoint',
        language: 'python',
        filename: 'tests/test_async.py',
        code: `import httpx
import pytest

from app.main import app


@pytest.mark.anyio
async def test_health_async():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as ac:
        r = await ac.get("/health")
    assert r.status_code == 200
    assert r.json()["environment"] == "test"


@pytest.fixture
def anyio_backend():
    return "asyncio"  # only run on asyncio (not trio)`,
        lineByLine: [
          { lines: '7', text: 'The anyio pytest plugin (installed with FastAPI\'s dependency anyio) runs this coroutine test.' },
          { lines: '9-11', text: 'An AsyncClient wired to the app through ASGITransport; requests are awaited.' },
          { lines: '16-18', text: 'Choose the async backend for anyio tests; without this fixture anyio defaults to asyncio too (the test id then shows `[asyncio]`).' },
        ],
        run: 'pytest tests/test_async.py -v',
        output: `tests/test_async.py::test_health_async PASSED                            [ 12%]`,
        outputNote: 'Real result line (from a run together with test_weather.py and test_settings.py).',
      },
      {
        id: 'asyncclient-lifespan',
        title: 'ASGITransport does not run lifespan — and how to run it',
        language: 'python',
        filename: 'asgi_lifespan_check.py',
        code: `import asyncio
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI, Request


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.model = "loaded"
    yield


app = FastAPI(lifespan=lifespan)


@app.get("/model")
def model(request: Request):
    return {"model": getattr(request.app.state, "model", "NOT LOADED")}


async def main():
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as ac:
        print("ASGITransport only:", (await ac.get("/model")).json())
    async with app.router.lifespan_context(app):  # run startup/shutdown yourself
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as ac:
            print("with lifespan_context:", (await ac.get("/model")).json())


asyncio.run(main())`,
        lineByLine: [
          { lines: '8-11', text: 'A lifespan that sets a value at startup.' },
          { lines: '23-24', text: 'Plain AsyncClient: lifespan never ran, so the value is missing.' },
          { lines: '25-27', text: 'Enter the app\'s lifespan context manually around the client.' },
        ],
        run: 'python asgi_lifespan_check.py',
        output: `ASGITransport only: {'model': 'NOT LOADED'}
with lifespan_context: {'model': 'loaded'}`,
        outputNote: 'Real output with httpx 0.29 and FastAPI 0.165.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Forgetting `base_url`.',
        why: 'Relative URLs like "/health" cannot be resolved; httpx raises an error.',
        fix: 'Pass `base_url="http://test"`.',
      },
      {
        mistake: 'Assuming lifespan ran.',
        why: 'ASGITransport sends only HTTP requests, not lifespan events.',
        fix: 'Use `app.router.lifespan_context(app)` or `asgi_lifespan.LifespanManager`.',
      },
      {
        mistake: 'Writing `async def test_...` without an async plugin/marker.',
        why: 'pytest cannot run coroutines by itself and fails the test.',
        fix: 'Add `@pytest.mark.anyio` (or use pytest-asyncio).',
      },
    ],
    bestPractices: [
      'Wrap AsyncClient creation in an async fixture for reuse.',
      'Use it only where async tests are actually needed.',
      'Run lifespan explicitly when the app depends on it.',
    ],
    realWorld:
      'A service using async SQLAlchemy with asyncpg creates its engine inside an async fixture and tests endpoints with AsyncClient on the same event loop, avoiding "attached to a different loop" errors that appeared with TestClient.',
    quiz: [
      {
        question: 'What does ASGITransport do?',
        options: ['Starts Uvicorn', 'Routes AsyncClient requests directly into the ASGI app in memory', 'Encrypts requests', 'Runs lifespan'],
        answer: 1,
        explanation: 'It is a transport that calls the app instead of the network.',
      },
      {
        question: 'Does AsyncClient + ASGITransport run lifespan?',
        options: ['Yes', 'No — run it manually if needed', 'Only on asyncio', 'Only with base_url'],
        answer: 1,
        explanation: 'Verified: the lifespan-set value was missing until lifespan_context was entered.',
      },
      {
        question: 'When is AsyncClient preferable to TestClient?',
        options: ['Always', 'When the test must await other async code in the same event loop', 'For WebSockets', 'For sync endpoints only'],
        answer: 1,
        explanation: 'Otherwise TestClient is simpler.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'testing-get-endpoints',
    moduleId: 'm15',
    groupId: 'm15-api',
    title: 'Testing GET Endpoints',
    summary: 'Check status codes and JSON for lists, single items, empty results and not-found cases.',
    kind: 'practice',
    difficulty: 'advanced',
    estimatedMinutes: 25,
    prerequisites: ['testclient', 'pytest-fixtures'],
    related: ['testing-post-endpoints', 'testing-authentication', 'testing-database-operations'],
    keywords: ['test get', 'status code', 'json', '404', 'list endpoint', 'assert'],
    learningObjectives: [
      'Know which cases to test for a GET endpoint',
      'Assert on status code and the exact JSON body',
      'Arrange data through the API before reading it',
    ],
    what:
      'Testing a **GET** endpoint means sending a request with `client.get(...)` and checking the **status code** and **response body**. A good set of tests covers: the empty list, a list with data, one item by id, a missing id (404), and wrong input types (422).',
    why:
      'GET endpoints are what the frontend calls most. Small mistakes — a field missing from the response model, a 200 instead of 404, other users\' data leaking into a list — break screens or leak data.',
    how:
      '1. **Arrange**: create data (through the API with POST, or directly in the test database).\n2. **Act**: `r = client.get("/todos/1", headers=auth_headers)`.\n3. **Assert**: `r.status_code == 200`, then `r.json() == {...}` or specific fields.\n4. Test the unhappy paths: unknown id → 404 with the right detail.',
    when:
      'Every GET route: lists (empty/non-empty, pagination, filters), detail routes (found/not found), access rules.',
    whenNot:
      'Do not assert on values that change every run (timestamps, random ids) with exact equality — check type/format or use a fixed clock.',
    where:
      'tests/test_todos.py in the Todo API.',
    analogy:
      'Checking a vending machine: press each button (request) and confirm the right snack (body) comes out — and that an empty slot shows "sold out" (404) rather than giving you something random.',
    explanation: [
      {
        heading: 'Exact vs partial assertions',
        body: '`assert r.json() == {...}` checks the whole body: catches extra/missing fields, but must be updated when you add a field. Asserting single fields (`r.json()["title"] == "Read docs"`) is more flexible. Use exact equality for small, stable responses and error bodies.',
      },
      {
        heading: 'The app under test',
        body: 'The Todo API (`app/main.py`) is shown in the first example. GET routes need a logged-in user, so tests use the `auth_headers` fixture from conftest.py.',
      },
    ],
    examples: [
      {
        id: 'todo-main',
        title: 'The app under test: app/main.py',
        language: 'python',
        filename: 'app/main.py',
        code: `from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import weather
from app.auth import authenticate, create_token, get_current_user
from app.config import Settings, get_settings
from app.database import Base, engine, get_db
from app.models import Todo


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(engine)
    yield


app = FastAPI(lifespan=lifespan)

DB = Annotated[Session, Depends(get_db)]
CurrentUser = Annotated[str, Depends(get_current_user)]


class TodoIn(BaseModel):
    title: str = Field(min_length=1, max_length=100)


class TodoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    done: bool
    owner: str


@app.get("/health")
def health(settings: Annotated[Settings, Depends(get_settings)]):
    return {"status": "ok", "environment": settings.environment}


@app.post("/token")
def login(form: Annotated[OAuth2PasswordRequestForm, Depends()]):
    if not authenticate(form.username, form.password):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Wrong username or password")
    return {"access_token": create_token(form.username), "token_type": "bearer"}


@app.get("/todos", response_model=list[TodoOut])
def list_todos(db: DB, user: CurrentUser):
    return db.scalars(select(Todo).where(Todo.owner == user)).all()


@app.post("/todos", response_model=TodoOut, status_code=status.HTTP_201_CREATED)
def create_todo(data: TodoIn, db: DB, user: CurrentUser):
    todo = Todo(title=data.title, owner=user)
    db.add(todo)
    db.commit()
    db.refresh(todo)
    return todo


@app.get("/todos/{todo_id}", response_model=TodoOut)
def get_todo(todo_id: int, db: DB, user: CurrentUser):
    todo = db.get(Todo, todo_id)
    if todo is None or todo.owner != user:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Todo not found")
    return todo


@app.get("/weather/{city}")
async def city_weather(city: str):
    temp = await weather.fetch_temperature(city)
    return {"city": city, "temp_c": temp, "advice": "bring a jacket" if temp < 15 else "t-shirt weather"}`,
        lineByLine: [
          { lines: '17-20', text: 'Lifespan creates tables on the configured engine (in tests that engine is in-memory too).' },
          { lines: '25-26', text: 'Reusable Annotated aliases: a DB session and the current user — the two dependencies tests will override.' },
          { lines: '41-43', text: '/health reads settings through a dependency (overridable in tests).' },
          { lines: '46-50', text: 'Login: form data in, JWT out.' },
          { lines: '53-55', text: 'List only the current user\'s todos.' },
          { lines: '67-72', text: 'Detail route returns 404 both for missing todos and for other users\' todos (no information leak).' },
          { lines: '75-78', text: 'Calls an external weather service — mocked in tests.' },
        ],
      },
      {
        id: 'test-get',
        title: 'GET tests: empty list, detail, not found, other user',
        language: 'python',
        filename: 'tests/test_todos.py',
        code: `from app.auth import get_current_user
from app.main import app


def test_list_todos_starts_empty(client, auth_headers):
    r = client.get("/todos", headers=auth_headers)
    assert r.status_code == 200
    assert r.json() == []


def test_get_todo_by_id(client, auth_headers):
    created = client.post("/todos", json={"title": "Read docs"}, headers=auth_headers).json()
    r = client.get(f"/todos/{created['id']}", headers=auth_headers)
    assert r.status_code == 200
    assert r.json()["title"] == "Read docs"


def test_get_missing_todo_returns_404(client, auth_headers):
    r = client.get("/todos/999", headers=auth_headers)
    assert r.status_code == 404
    assert r.json() == {"detail": "Todo not found"}


def test_other_users_cannot_see_my_todo(client, auth_headers):
    created = client.post("/todos", json={"title": "Secret"}, headers=auth_headers).json()
    app.dependency_overrides[get_current_user] = lambda: "bob"  # pretend to be bob
    r = client.get(f"/todos/{created['id']}")
    assert r.status_code == 404`,
        lineByLine: [
          { lines: '5-8', text: 'A fresh database per test means the list starts empty.' },
          { lines: '11-15', text: 'Arrange through the API (POST), then act (GET) and assert.' },
          { lines: '18-21', text: 'Unhappy path: exact error body.' },
          { lines: '24-28', text: 'Security rule: switch the current user to "bob" with a dependency override; Alice\'s todo must be invisible. The client fixture clears overrides afterwards.' },
        ],
        run: 'pytest tests/test_todos.py -v',
        output: `tests/test_todos.py::test_list_todos_starts_empty PASSED                 [ 14%]
tests/test_todos.py::test_create_todo PASSED                             [ 28%]
tests/test_todos.py::test_create_todo_is_saved_in_database PASSED        [ 42%]
tests/test_todos.py::test_create_todo_validation_error PASSED            [ 57%]
tests/test_todos.py::test_get_todo_by_id PASSED                          [ 71%]
tests/test_todos.py::test_get_missing_todo_returns_404 PASSED            [ 85%]
tests/test_todos.py::test_other_users_cannot_see_my_todo PASSED          [100%]

============================== 7 passed in 0.88s ===============================`,
        outputNote: 'Real output for the whole tests/test_todos.py file (GET and POST tests; header trimmed).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Only asserting the status code.',
        why: 'A 200 with the wrong data still passes.',
        fix: 'Also assert the body (or key fields).',
      },
      {
        mistake: 'Relying on data created by another test.',
        why: 'Order-dependent tests break when run alone or in parallel.',
        fix: 'Arrange the data inside each test (or a fixture).',
      },
    ],
    bestPractices: [
      'Test empty, found, not found and forbidden cases.',
      'Arrange via the public API where practical.',
      'Keep each test focused on one behaviour.',
    ],
    realWorld:
      'A multi-tenant SaaS has a test for every GET route that creates data as tenant A and asserts tenant B gets 404 — preventing data-leak regressions.',
    quiz: [
      {
        question: 'Which is NOT a typical GET test case?',
        options: ['Empty list', 'Item not found → 404', 'Item found → 200 with body', 'Checking the server\'s CPU temperature'],
        answer: 3,
        explanation: 'Test behaviour of the endpoint, not hardware.',
      },
      {
        question: 'Why does `test_list_todos_starts_empty` reliably see `[]`?',
        options: ['The API never stores data', 'The db_session fixture creates fresh tables for every test', 'GET ignores the DB', 'Luck'],
        answer: 1,
        explanation: 'Function-scoped fixtures isolate tests.',
      },
      {
        question: 'How does the test pretend to be "bob"?',
        options: ['Logs in as bob', 'Overrides get_current_user with app.dependency_overrides', 'Edits the JWT', 'Changes the database'],
        answer: 1,
        explanation: 'Dependency overrides replace dependencies for the duration of the test.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'testing-post-endpoints',
    moduleId: 'm15',
    groupId: 'm15-api',
    title: 'Testing POST Endpoints',
    summary: 'Send JSON or form data, assert 201 and the created object, and test validation errors (422).',
    kind: 'practice',
    difficulty: 'advanced',
    estimatedMinutes: 20,
    prerequisites: ['testing-get-endpoints', 'request-body', 'validation-errors'],
    related: ['testing-database-operations', 'testing-authentication'],
    keywords: ['test post', '201', '422', 'json=', 'validation error', 'create'],
    learningObjectives: [
      'Send a JSON body with `json=` and check the 201 response',
      'Test validation failures and their error structure',
      'Verify that data was actually persisted',
    ],
    what:
      'Testing a **POST** endpoint means sending data (`client.post(url, json=...)`), then checking the status code (usually **201 Created**), the returned object, and — for important writes — that the data really landed in the database. Equally important are tests for **invalid** input, which must return **422** without saving anything.',
    why:
      'POST endpoints change data. Bugs here create bad records, duplicate rows or silently drop fields. Validation rules (min length, required fields) are part of your API contract and deserve tests.',
    how:
      '1. `r = client.post("/todos", json={"title": "Write tests"}, headers=auth_headers)`.\n2. Assert `r.status_code == 201` and the body.\n3. For persistence, query the test DB via the `db_session` fixture, or GET the created resource.\n4. For validation: send bad data and assert 422 and the error `type`/`loc`.',
    when:
      'Every create/action endpoint: success, each validation rule, auth required, duplicates/conflicts (409).',
    whenNot:
      'Do not re-test Pydantic itself exhaustively (it is well tested); test **your** rules and a representative invalid case.',
    where:
      'tests/test_todos.py in the Todo API.',
    analogy:
      'Posting a letter and then checking with the recipient that it arrived — and that a letter with no address is returned to you instead of disappearing.',
    explanation: [
      {
        heading: 'Asserting validation errors robustly',
        body: 'FastAPI\'s 422 body is `{"detail": [{"type": ..., "loc": [...], "msg": ..., "input": ...}]}`. Assert the stable parts — `type` (e.g. `string_too_short`, `missing`) and `loc` — rather than the full human-readable `msg`, which may change between Pydantic versions.',
      },
    ],
    examples: [
      {
        id: 'test-post',
        title: 'Create, persist and validate',
        language: 'python',
        filename: 'tests/test_todos.py',
        code: `from sqlalchemy import select

from app.models import Todo


def test_create_todo(client, auth_headers):
    r = client.post("/todos", json={"title": "Write tests"}, headers=auth_headers)
    assert r.status_code == 201
    assert r.json() == {"id": 1, "title": "Write tests", "done": False, "owner": "alice"}


def test_create_todo_is_saved_in_database(client, auth_headers, db_session):
    client.post("/todos", json={"title": "Buy milk"}, headers=auth_headers)
    todo = db_session.scalars(select(Todo)).one()  # look in the DB directly
    assert (todo.title, todo.owner) == ("Buy milk", "alice")


def test_create_todo_validation_error(client, auth_headers):
    r = client.post("/todos", json={"title": ""}, headers=auth_headers)
    assert r.status_code == 422
    assert r.json()["detail"][0]["type"] == "string_too_short"`,
        lineByLine: [
          { lines: '6-9', text: 'Happy path: 201 and the exact created object (id is 1 because every test starts with empty tables).' },
          { lines: '12-15', text: '`.one()` also asserts that exactly one row exists.' },
          { lines: '18-21', text: 'An empty title breaks `min_length=1` → 422 with type `string_too_short`.' },
        ],
        run: 'pytest tests/test_todos.py -v -k create',
        output: `collecting ... collected 7 items / 4 deselected / 3 selected

tests/test_todos.py::test_create_todo PASSED                             [ 33%]
tests/test_todos.py::test_create_todo_is_saved_in_database PASSED        [ 66%]
tests/test_todos.py::test_create_todo_validation_error PASSED            [100%]

======================= 3 passed, 4 deselected in 0.32s ========================`,
        outputNote: 'Real output (session header trimmed). Timing will differ.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using `data=` for a JSON endpoint.',
        why: 'Form encoding is sent; FastAPI returns 422 "missing body".',
        fix: '`json=` for JSON, `data=` for forms (like /token).',
      },
      {
        mistake: 'Asserting the full 422 message text.',
        why: 'Messages change between library versions.',
        fix: 'Assert `type` and `loc`.',
      },
    ],
    bestPractices: [
      'Test 201 + body, persistence, and at least one 422 per input model.',
      'Check that invalid requests did not write anything.',
      'Use fresh tables so ids are predictable.',
    ],
    realWorld:
      'A signup endpoint has tests for success, duplicate email (409), weak password (422) and missing fields — and one asserting that the stored password is a hash, not the plain text.',
    quiz: [
      {
        question: 'What status code should a successful create usually return?',
        options: ['200', '201', '204', '302'],
        answer: 1,
        explanation: '201 Created (set with status_code=201).',
      },
      {
        question: 'Which part of a 422 error is most stable to assert on?',
        options: ['msg', 'type and loc', 'input', 'The whole body string'],
        answer: 1,
        explanation: 'type/loc are machine-readable and stable.',
      },
      {
        question: 'How can a test verify persistence?',
        options: ['Trust the 201', 'Query the test DB session or GET the resource afterwards', 'Restart the server', 'Read logs'],
        answer: 1,
        explanation: 'Check the side effect directly.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'testing-authentication',
    moduleId: 'm15',
    groupId: 'm15-api',
    title: 'Testing Authentication',
    summary: 'Get a real token in a fixture, test protected routes with and without it, and bypass login with an override when auth is not the subject.',
    kind: 'practice',
    difficulty: 'advanced',
    estimatedMinutes: 25,
    prerequisites: ['testclient', 'pytest-fixtures', 'jwt', 'oauth2-password-bearer'],
    related: ['current-user-dependency', 'testing-with-dependency-overrides', 'test-environments'],
    keywords: ['auth test', 'token fixture', 'bearer', '401', 'jwt', 'login test', 'auth_headers'],
    learningObjectives: [
      'Write an auth_headers fixture that logs in and returns a Bearer header',
      'Test login success/failure and protected routes (401)',
      'Override get_current_user to test as different users',
    ],
    what:
      'Testing authentication means checking that: login returns a token for correct credentials and **401** otherwise; protected routes reject requests **without** or with an **invalid** token; and with a valid token they work and only show the user\'s own data.',
    why:
      'Auth bugs are security bugs. A missing dependency on one route, or a token check that accepts garbage, exposes user data. These tests guard the most sensitive part of the API.',
    how:
      '1. **Token fixture**: `auth_headers` calls `POST /token` with test credentials and returns `{"Authorization": f"Bearer {token}"}`. Tests that need a logged-in user just ask for `auth_headers`.\n2. **Negative tests**: no header → 401 and `WWW-Authenticate: Bearer`; garbage token → 401.\n3. **Shortcut**: when a test is about something else, override `get_current_user` to return a fixed user — no login needed.\n4. Use a **test secret key** (≥ 32 bytes for HS256; PyJWT warns about shorter keys).',
    when:
      'For every auth flow and for each kind of protected route.',
    whenNot:
      'Do not log in with real production accounts or secrets in tests.',
    where:
      'tests/test_auth.py and the auth_headers fixture in conftest.py.',
    analogy:
      'Testing the office door: a valid badge opens it, no badge or a fake badge does not. For testing the coffee machine inside, a guard simply lets you in (override) instead of you re-testing the badge reader every time.',
    explanation: [
      {
        heading: 'Real login vs override',
        body: '- **Real login fixture**: exercises password hashing, JWT creation and decoding — the full flow. Slightly slower (Argon2 hashing is deliberately slow).\n- **Override `get_current_user`**: instant, lets you choose any user/role; use it in tests about business logic.\n\nKeep a few real-login tests; use overrides elsewhere.',
      },
      {
        heading: 'A note on short test secrets',
        body: 'While building this suite with `SECRET_KEY="test-secret"` (11 bytes), PyJWT 2.15 emitted `InsecureKeyLengthWarning: The HMAC key is 11 bytes long, which is below the minimum recommended length of 32 bytes for SHA256`. The conftest now uses a 32+ byte test key.',
      },
    ],
    examples: [
      {
        id: 'auth-module',
        title: 'The auth code under test: app/auth.py',
        language: 'python',
        filename: 'app/auth.py',
        code: `from datetime import UTC, datetime, timedelta
from typing import Annotated

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from pwdlib import PasswordHash

from app.config import get_settings

password_hash = PasswordHash.recommended()
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/token")

# A fake user table to keep the example small
FAKE_USERS = {"alice": password_hash.hash("wonderland")}


def authenticate(username: str, password: str) -> bool:
    hashed = FAKE_USERS.get(username)
    return hashed is not None and password_hash.verify(password, hashed)


def create_token(username: str) -> str:
    expire = datetime.now(UTC) + timedelta(minutes=30)
    return jwt.encode({"sub": username, "exp": expire}, get_settings().secret_key, algorithm="HS256")


def get_current_user(token: Annotated[str, Depends(oauth2_scheme)]) -> str:
    try:
        payload = jwt.decode(token, get_settings().secret_key, algorithms=["HS256"])
    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return payload["sub"]`,
        lineByLine: [
          { lines: '11', text: 'pwdlib with the recommended (Argon2) hasher.' },
          { lines: '12', text: 'Reads the Bearer token; returns 401 automatically if the header is missing.' },
          { lines: '18-20', text: 'Check the password against the stored hash.' },
          { lines: '23-25', text: 'Sign a JWT with a 30-minute expiry using the configured secret.' },
          { lines: '28-36', text: 'Decode and verify; any invalid token → 401 with WWW-Authenticate.' },
        ],
      },
      {
        id: 'auth-tests',
        title: 'Login and protected-route tests',
        language: 'python',
        filename: 'tests/test_auth.py',
        code: `def test_login_returns_bearer_token(client):
    r = client.post("/token", data={"username": "alice", "password": "wonderland"})
    assert r.status_code == 200
    body = r.json()
    assert body["token_type"] == "bearer"
    assert body["access_token"].count(".") == 2  # header.payload.signature


def test_login_wrong_password(client):
    r = client.post("/token", data={"username": "alice", "password": "nope"})
    assert r.status_code == 401
    assert r.json() == {"detail": "Wrong username or password"}


def test_protected_route_without_token(client):
    r = client.get("/todos")
    assert r.status_code == 401
    assert r.headers["www-authenticate"] == "Bearer"


def test_protected_route_with_garbage_token(client):
    r = client.get("/todos", headers={"Authorization": "Bearer not-a-jwt"})
    assert r.status_code == 401
    assert r.json() == {"detail": "Invalid token"}`,
        lineByLine: [
          { lines: '1-6', text: 'Login uses form data (`data=`), as OAuth2PasswordRequestForm expects. A JWT has three dot-separated parts.' },
          { lines: '9-12', text: 'Wrong password → 401 with our message.' },
          { lines: '15-18', text: 'No Authorization header → OAuth2PasswordBearer returns 401 itself.' },
          { lines: '21-24', text: 'Malformed token → our decode error handler returns 401.' },
        ],
        run: 'pytest tests/test_auth.py -v',
        output: `tests/test_auth.py::test_login_returns_bearer_token PASSED               [ 16%]
tests/test_auth.py::test_login_wrong_password PASSED                     [ 33%]
tests/test_auth.py::test_protected_route_without_token PASSED            [ 50%]
tests/test_auth.py::test_protected_route_with_garbage_token PASSED       [ 66%]`,
        outputNote: 'Real result lines from `pytest tests/test_auth.py tests/test_health.py -v` (the two health tests made up the remaining 33%).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Only testing with a valid token.',
        why: 'The important security property is rejecting invalid access.',
        fix: 'Test missing, malformed and expired tokens, and wrong users.',
      },
      {
        mistake: 'Hard-coding a token string generated once.',
        why: 'It expires or breaks when the secret changes.',
        fix: 'Create tokens in a fixture at test time.',
      },
      {
        mistake: 'Forgetting to clear an override of get_current_user.',
        why: 'Later tests silently run as the fake user and auth tests pass wrongly.',
        fix: 'Clear `app.dependency_overrides` in fixture teardown.',
      },
    ],
    bestPractices: [
      'One auth_headers fixture; reuse everywhere.',
      'Test 401 for every protected router at least once.',
      'Use test-only secrets of proper length.',
      'Use overrides to test role-based rules quickly.',
    ],
    realWorld:
      'An admin API parametrizes a test over all admin routes and asserts 403 for a normal user (via an override returning a non-admin) — so a newly added admin route without the role check fails CI immediately.',
    quiz: [
      {
        question: 'What should GET /todos return without an Authorization header?',
        options: ['200 with []', '401', '404', '500'],
        answer: 1,
        explanation: 'OAuth2PasswordBearer rejects missing tokens with 401.',
      },
      {
        question: 'Why send login credentials with `data=` instead of `json=`?',
        options: ['It is more secure', 'OAuth2PasswordRequestForm reads form fields', 'JSON is not supported by TestClient', 'No reason'],
        answer: 1,
        explanation: 'The OAuth2 password flow uses form encoding.',
      },
      {
        question: 'When is overriding get_current_user a good idea?',
        options: ['In tests about the login flow itself', 'In tests about business logic where auth is not the subject', 'In production', 'Never'],
        answer: 1,
        explanation: 'Keep real-login tests for auth; override elsewhere.',
      },
    ],
  },
];
