import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'testing-with-dependency-overrides',
    moduleId: 'm15',
    groupId: 'm15-isolation',
    title: 'Dependency Overrides in Tests',
    summary: 'Swap any dependency — database, settings, current user, external client — for a test version with app.dependency_overrides.',
    kind: 'pattern',
    difficulty: 'advanced',
    estimatedMinutes: 25,
    prerequisites: ['dependency-overrides', 'depends', 'testclient', 'pytest-fixtures'],
    related: ['testing-database-operations', 'testing-authentication', 'mocking-in-tests', 'test-environments'],
    keywords: ['dependency_overrides', 'override', 'Depends', 'fake', 'test double', 'get_db override', 'clear()'],
    learningObjectives: [
      'Override a dependency with a replacement function in a test',
      'Override yield dependencies (like get_db) correctly',
      'Clean up overrides reliably in fixture teardown',
      'Choose what to override: DB, settings, user, external clients',
    ],
    what:
      '`app.dependency_overrides` is a dictionary on your FastAPI app: **key** = the original dependency function, **value** = the function to call instead. While an entry exists, every endpoint (and sub-dependency) that uses `Depends(original)` gets the replacement\'s result.\n\n```python\napp.dependency_overrides[get_current_user] = lambda: "bob"\n```',
    why:
      'Dependency injection (m08) exists partly for this moment. Endpoints do not create their database sessions, settings or clients — they *receive* them. Tests can therefore hand them a test database, test settings, a fake user or a fake HTTP client, **without changing any app code** and without monkeypatching internals.',
    how:
      '1. Write a replacement with a compatible return value (it can itself declare parameters and `Depends`).\n2. `app.dependency_overrides[original] = replacement` before sending requests.\n3. FastAPI checks the dict whenever it resolves dependencies for a request and calls the replacement instead.\n4. Yield dependencies can be overridden by yield functions (e.g. `def override_get_db(): yield test_session`).\n5. Remove it afterwards: `app.dependency_overrides.clear()` (or `pop(original)`) — ideally in fixture teardown.',
    when:
      'Database session → test DB; settings → test settings; current user → a fixed user/role; external API clients → fakes; rate limiters/caches → no-op versions.',
    whenNot:
      'Overriding only works for things injected with `Depends`. Module-level functions called directly (like `weather.fetch_temperature` in our app) need mocking (`monkeypatch`, `unittest.mock.patch`, respx) instead.',
    where:
      'The `client` fixture in conftest.py (get_db), `test_health_with_overridden_settings` (get_settings), `test_other_users_cannot_see_my_todo` (get_current_user).',
    analogy:
      'A theatre understudy: the play (your app) is unchanged, but for tonight\'s rehearsal the director (the test) tells the stage manager "whenever the script calls for the lead actor, send the understudy instead".',
    explanation: [
      {
        heading: 'The key must be the exact same function object',
        body: 'Override `app.database.get_db` — the function your routes reference in `Depends(get_db)`. If you accidentally define a second `get_db` elsewhere or wrap it, the override key will not match and the real dependency still runs.',
      },
      {
        heading: 'Overrides are global to the app object',
        body: '`dependency_overrides` lives on the app, which is shared by all tests in the process. An override left behind affects every later test. Always clear in teardown — the `client` fixture does `app.dependency_overrides.clear()` after `yield`.',
      },
      {
        heading: 'Override settings with lru_cache',
        body: '`get_settings` is decorated with `@lru_cache`, so it returns the same object forever. Overriding it with `lambda: Settings(environment="staging")` bypasses the cache cleanly for one test — easier than changing environment variables and clearing the cache.',
      },
    ],
    visual: {
      type: 'sequence',
      title: 'How an override takes effect',
      actors: [
        { id: 'test', label: 'Test', icon: 'FlaskConical', color: 'emerald' },
        { id: 'fastapi', label: 'FastAPI', icon: 'Server', color: 'sky' },
        { id: 'overrides', label: 'dependency_overrides', icon: 'Replace', color: 'pink' },
        { id: 'endpoint', label: 'health()', icon: 'FunctionSquare', color: 'amber' },
      ],
      steps: [
        { from: 'test', to: 'overrides', label: '[get_settings] = fake', detail: 'The test registers a replacement for get_settings.' },
        { from: 'test', to: 'fastapi', label: 'GET /health', detail: 'TestClient sends the request.' },
        { from: 'fastapi', to: 'overrides', label: 'override for get_settings?', detail: 'While solving dependencies, FastAPI looks up each dependency in the overrides dict.' },
        { from: 'overrides', to: 'fastapi', label: 'yes → call fake()', detail: 'The replacement returns Settings(environment="staging").' },
        { from: 'fastapi', to: 'endpoint', label: 'health(settings=staging)', detail: 'The endpoint code is unchanged; it simply receives the test value.' },
        { from: 'endpoint', to: 'test', label: '{"environment": "staging"}', detail: 'The test asserts on the result; the fixture clears overrides afterwards.' },
      ],
    },
    examples: [
      {
        id: 'override-settings',
        title: 'Overriding settings for one test',
        language: 'python',
        filename: 'tests/test_health.py',
        code: `from app.config import Settings, get_settings
from app.main import app


def test_health_reports_test_environment(client):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok", "environment": "test"}


def test_health_with_overridden_settings(client):
    app.dependency_overrides[get_settings] = lambda: Settings(environment="staging")
    r = client.get("/health")
    assert r.json()["environment"] == "staging"`,
        lineByLine: [
          { lines: '5-8', text: 'Without override: conftest set ENVIRONMENT=test, so real settings say "test".' },
          { lines: '11-14', text: 'Replace get_settings for this test only; the client fixture clears the dict afterwards.' },
        ],
        run: 'pytest tests/test_health.py -v',
        output: `tests/test_health.py::test_health_reports_test_environment PASSED        [ 83%]
tests/test_health.py::test_health_with_overridden_settings PASSED        [100%]`,
        outputNote: 'Real result lines from `pytest tests/test_auth.py tests/test_health.py -v`.',
      },
      {
        id: 'override-get-db',
        title: 'Overriding a yield dependency (get_db) inside a fixture',
        language: 'python',
        filename: 'tests/conftest.py (excerpt)',
        code: `@pytest.fixture
def client(db_session: Session):
    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()  # never leak overrides into other tests`,
        lineByLine: [
          { lines: '3-4', text: 'The replacement is also a generator, so FastAPI treats it like the original yield dependency.' },
          { lines: '6', text: 'Key = the real get_db imported from app.database.' },
          { lines: '7-8', text: 'Hand the client to the test.' },
          { lines: '9', text: 'Teardown: remove every override.' },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: 'Forgetting to clear overrides.',
        why: 'They persist on the shared app object and make later tests pass or fail for the wrong reason.',
        fix: 'Clear in fixture teardown.',
      },
      {
        mistake: 'Overriding a different function object than the one used in Depends.',
        why: 'No match → the real dependency still runs.',
        fix: 'Import and override the exact function the routes depend on.',
      },
      {
        mistake: 'Trying to override a plain function call with dependency_overrides.',
        why: 'Only `Depends(...)` dependencies are looked up in the dict.',
        fix: 'Make it a dependency, or mock it with monkeypatch/patch.',
      },
    ],
    bestPractices: [
      'Inject everything you may want to swap in tests (DB, settings, clients, current user).',
      'Set overrides in fixtures; clear in teardown.',
      'Keep replacement functions tiny and obvious.',
    ],
    realWorld:
      'A payments API depends on `get_payment_gateway()`. Tests override it with a `FakeGateway` that records charges in a list, so hundreds of checkout tests run without contacting the real payment provider.',
    quiz: [
      {
        question: 'What is the key in `app.dependency_overrides`?',
        options: ['The URL path', 'The original dependency function', 'A string name', 'The endpoint'],
        answer: 1,
        explanation: 'Original function → replacement function.',
      },
      {
        question: 'Why clear overrides after each test?',
        options: ['To save memory', 'They live on the shared app object and would affect later tests', 'FastAPI requires it', 'For coverage'],
        answer: 1,
        explanation: 'Test isolation.',
      },
      {
        question: 'Our weather endpoint calls `weather.fetch_temperature()` directly. Can dependency_overrides replace it?',
        options: ['Yes', 'No — it is not a Depends dependency; mock it instead', 'Only for async functions', 'Only with TestClient'],
        answer: 1,
        explanation: 'Use monkeypatch, unittest.mock or respx for direct calls.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'testing-database-operations',
    moduleId: 'm15',
    groupId: 'm15-isolation',
    title: 'Testing Database Operations',
    summary: 'Use a separate test database — SQLite in memory with StaticPool — create and drop tables per test, and override get_db.',
    kind: 'practice',
    difficulty: 'advanced',
    estimatedMinutes: 30,
    prerequisites: ['database-sessions', 'pytest-fixtures', 'testing-with-dependency-overrides'],
    related: ['integration-testing', 'testing-post-endpoints', 'crud-operations', 'async-database'],
    keywords: ['test database', 'sqlite in-memory', 'StaticPool', 'check_same_thread', 'create_all', 'drop_all', 'get_db override', 'rollback'],
    learningObjectives: [
      'Explain why tests need their own database',
      'Configure in-memory SQLite correctly with StaticPool',
      'Write a fixture that creates tables, yields a session and drops tables',
      'Assert database state directly from a test',
    ],
    what:
      'Database tests run your real SQLAlchemy code against a **separate test database** that is created fresh for every test and thrown away afterwards. The simplest option is **SQLite in memory** (`sqlite://`) — a full SQL database that lives in RAM, needs no server and disappears when the connection closes.',
    why:
      'You want to test real queries (filters, relationships, commits) — mocks of the session miss exactly the bugs that matter. But tests must never touch your development or production data, and each test must start from a known, empty state so results are repeatable.',
    how:
      '1. Create a test engine: `create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)`.\n2. A function-scoped fixture runs `Base.metadata.create_all(engine)`, yields a session, then closes it and runs `drop_all`.\n3. The `client` fixture overrides `get_db` to yield that same session.\n4. Tests call the API and can also query `db_session` directly to check what was saved.',
    when:
      'Any app with a database. In-memory SQLite for speed; add tests against your real database engine (PostgreSQL in Docker) for engine-specific features.',
    whenNot:
      'SQLite does not behave like PostgreSQL in everything (JSONB, array types, some constraints, concurrency). If your code relies on those, test against PostgreSQL (e.g. a CI service container or testcontainers).',
    where:
      'tests/conftest.py of the Todo API; the same pattern is in FastAPI\'s SQL databases tutorial.',
    analogy:
      'A whiteboard for practice: write on it during the exercise, wipe it clean before the next student. The real company records (production DB) are never used.',
    explanation: [
      {
        heading: 'Why StaticPool and check_same_thread=False?',
        body: 'Each new connection to `sqlite://` gets its **own, empty** in-memory database. SQLAlchemy\'s pool may open several connections (and TestClient runs the app in another thread), so tables created on one connection would be missing on another — the error is `sqlite3.OperationalError: no such table`. We actually hit this while writing the m14 pagination example. `StaticPool` forces one shared connection; `check_same_thread=False` lets it be used from TestClient\'s thread.',
      },
      {
        heading: 'Alternative: transaction rollback per test',
        body: 'With a real PostgreSQL test database, creating tables per test is slow. Instead create tables once (session scope), and for each test open a connection + transaction, bind the session to it, and **roll back** at the end. Every test still sees a clean database, much faster.',
      },
      {
        heading: 'Do not forget lifespan',
        body: 'If your app creates tables or connects in lifespan, make sure the app\'s own engine also points at a test database (our conftest sets `DATABASE_URL=sqlite://` before importing the app), so `with TestClient(app)` never touches a real database file.',
      },
    ],
    examples: [
      {
        id: 'db-app-code',
        title: 'The database code under test',
        language: 'python',
        filename: 'app/database.py + app/models.py',
        code: `# app/database.py
from collections.abc import Iterator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import get_settings

engine = create_engine(get_settings().database_url, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine, autoflush=False)


class Base(DeclarativeBase):
    pass


def get_db() -> Iterator[Session]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# app/models.py
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Todo(Base):
    __tablename__ = "todos"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str]
    done: Mapped[bool] = mapped_column(default=False)
    owner: Mapped[str]`,
        lineByLine: [
          { lines: '9-10', text: 'The real engine reads DATABASE_URL from settings, so tests can redirect it.' },
          { lines: '17-22', text: 'The yield dependency that tests override.' },
          { lines: '31-37', text: 'A SQLAlchemy 2.0-style model.' },
        ],
      },
      {
        id: 'db-fixture',
        title: 'Test engine and per-test tables',
        language: 'python',
        filename: 'tests/conftest.py (excerpt)',
        code: `test_engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,  # every session shares ONE connection -> same in-memory DB
)
TestingSessionLocal = sessionmaker(bind=test_engine, autoflush=False)


@pytest.fixture
def db_session():
    Base.metadata.create_all(test_engine)  # setup: empty tables
    session = TestingSessionLocal()
    yield session                          # the test runs here
    session.close()                        # teardown
    Base.metadata.drop_all(test_engine)    # wipe everything for the next test`,
        lineByLine: [
          { lines: '1-5', text: 'In-memory SQLite configured to share a single connection across threads.' },
          { lines: '11', text: 'Create all tables registered on Base (Todo).' },
          { lines: '13', text: 'Give the session to the test (and to the get_db override).' },
          { lines: '14-15', text: 'Close and drop all tables, so the next test starts empty (ids start at 1 again).' },
        ],
      },
      {
        id: 'db-test',
        title: 'Asserting what the API wrote',
        language: 'python',
        filename: 'tests/test_todos.py',
        code: `def test_create_todo_is_saved_in_database(client, auth_headers, db_session):
    client.post("/todos", json={"title": "Buy milk"}, headers=auth_headers)
    todo = db_session.scalars(select(Todo)).one()  # look in the DB directly
    assert (todo.title, todo.owner) == ("Buy milk", "alice")`,
        lineByLine: [
          { lines: '2', text: 'Write through the API.' },
          { lines: '3-4', text: 'Read back with SQLAlchemy from the same test session and check the stored values.' },
        ],
        run: 'pytest tests/test_todos.py -v',
        output: `tests/test_todos.py::test_create_todo_is_saved_in_database PASSED        [ 42%]`,
        outputNote: 'Real result line from the tests/test_todos.py run (7 passed).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using `sqlite://` without StaticPool.',
        why: 'Different connections see different empty databases → "no such table".',
        fix: '`poolclass=StaticPool` and `check_same_thread=False`.',
      },
      {
        mistake: 'Pointing tests at the dev database file.',
        why: 'Tests delete/create data and leftover rows make tests flaky.',
        fix: 'Separate test database, configured via environment/settings.',
      },
      {
        mistake: 'Session-scoped tables without cleanup between tests.',
        why: 'Data from one test leaks into the next.',
        fix: 'Drop/recreate per test or roll back a transaction per test.',
      },
    ],
    bestPractices: [
      'One clean database state per test.',
      'Override get_db, never edit app code for tests.',
      'Assert on persisted data for write operations.',
      'Also run against the production database engine in CI if you use engine-specific features.',
    ],
    realWorld:
      'A team runs 1,500 tests against in-memory SQLite locally in 20 seconds, and in CI also runs the database-heavy subset against a PostgreSQL 16 service container to catch dialect differences.',
    quiz: [
      {
        question: 'Why is StaticPool needed for in-memory SQLite in tests?',
        options: ['It is faster', 'Each new connection would get a separate empty in-memory database', 'SQLite requires it always', 'It enables foreign keys'],
        answer: 1,
        explanation: 'StaticPool keeps one connection, so all sessions see the same tables.',
      },
      {
        question: 'What does the db_session fixture do after yield?',
        options: ['Commits everything', 'Closes the session and drops all tables', 'Nothing', 'Backs up the DB'],
        answer: 1,
        explanation: 'Teardown resets state for the next test.',
      },
      {
        question: 'When should you also test against PostgreSQL?',
        options: ['Never', 'When you use PostgreSQL-specific features or behaviour', 'Only in production', 'Only for GET endpoints'],
        answer: 1,
        explanation: 'SQLite cannot emulate everything.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'mocking-in-tests',
    moduleId: 'm15',
    groupId: 'm15-isolation',
    title: 'Mocking (monkeypatch, unittest.mock, respx)',
    summary: 'Replace external calls with fakes: monkeypatch a function, patch with Mock/AsyncMock and assert calls, or intercept HTTP requests with respx / httpx.MockTransport.',
    kind: 'tool',
    difficulty: 'advanced',
    estimatedMinutes: 30,
    prerequisites: ['pytest-fixtures', 'external-api-integrations'],
    related: ['testing-with-dependency-overrides', 'sending-emails', 'async-tests'],
    keywords: ['mock', 'monkeypatch', 'unittest.mock', 'patch', 'AsyncMock', 'respx', 'MockTransport', 'fake', 'stub'],
    learningObjectives: [
      'Explain mocks, stubs and fakes in simple terms',
      'Replace a function with monkeypatch',
      'Use unittest.mock.patch with AsyncMock and assert how it was called',
      'Intercept outgoing httpx requests with respx (and know httpx.MockTransport)',
      'Patch the name where it is looked up',
    ],
    what:
      '**Mocking** means replacing a real piece of code with a stand-in during a test.\n- A **stub/fake** returns canned data ("the temperature is 8°C").\n- A **mock** also records how it was called, so you can assert "called once with Rome".\n\nTools:\n- `monkeypatch` (pytest fixture) — set an attribute/env var temporarily.\n- `unittest.mock.patch` + `Mock`/`AsyncMock` (standard library) — replace and inspect calls.\n- **respx** — intercepts `httpx` requests by URL and returns fake responses; the real client code still runs. `httpx.MockTransport` does the same with a plain function.',
    why:
      'External services (weather APIs, payment providers, email servers) are slow, flaky, cost money and are outside your control. Tests that depend on them fail randomly. Mocks make tests fast and deterministic, and let you simulate rare cases (timeouts, 503s) on demand.',
    how:
      '1. Decide the boundary to fake: a whole function (`fetch_temperature`) or the HTTP layer (respx).\n2. **monkeypatch**: `monkeypatch.setattr(weather, "fetch_temperature", fake)` — restored automatically after the test.\n3. **patch**: `with patch("app.weather.fetch_temperature", new=AsyncMock(return_value=25.0)) as fake:` then `fake.assert_awaited_once_with("Rome")`.\n4. **respx**: decorate the test with `@respx.mock`, register `respx.get(url).mock(return_value=httpx.Response(200, json=...))`, then inspect `route.calls`.\n5. Patch the attribute **where it is looked up**: our endpoint calls `weather.fetch_temperature(...)` through the module, so patching `app.weather.fetch_temperature` works.',
    when:
      'External HTTP APIs, email/SMS sending, payment SDKs, time and randomness, slow functions.',
    whenNot:
      'Do not mock your own database or the code under test — then you test the mock. Prefer dependency overrides when the thing is injected with Depends. Over-mocking makes tests pass while the real integration is broken.',
    where:
      'tests/test_weather.py in the Todo API; the email test in m14 (Sending Emails).',
    analogy:
      'A film stunt double: the scene (your test) runs as usual, but the dangerous part (calling a real external service) is done by a stand-in who behaves exactly as the script says.',
    explanation: [
      {
        heading: '"Patch where it is used"',
        body: 'If a module does `from app.weather import fetch_temperature`, it holds its **own reference**; patching `app.weather.fetch_temperature` will not affect it — you must patch `app.main.fetch_temperature`. Our `app/main.py` does `from app import weather` and calls `weather.fetch_temperature(...)`, so the lookup happens on the `weather` module at call time and patching there works.',
      },
      {
        heading: 'Mock vs AsyncMock',
        body: 'Use `AsyncMock` for `async def` functions: calling it returns an awaitable, and you get `assert_awaited_once_with(...)`. A plain `Mock` returns a non-awaitable value and `await` fails with a TypeError.',
      },
      {
        heading: 'respx vs MockTransport',
        body: '- **respx**: global interception of httpx by URL pattern; nice route assertions (`route.called`, `route.calls.last.request`).\n- **httpx.MockTransport(handler)**: pass a transport to the client you inject (great with dependency overrides — see External API Integrations in m14).',
      },
    ],
    examples: [
      {
        id: 'weather-module',
        title: 'The external call under test',
        language: 'python',
        filename: 'app/weather.py',
        code: `import httpx

from app.config import get_settings


async def fetch_temperature(city: str) -> float:
    async with httpx.AsyncClient(base_url=get_settings().weather_api_url, timeout=5) as client:
        r = await client.get("/v1/current", params={"city": city})
        r.raise_for_status()
        return r.json()["temp_c"]`,
        lineByLine: [
          { lines: '6-10', text: 'Calls a (fictional) weather API; raises for 4xx/5xx. Short-lived client kept simple for the example (m14 shows the shared-client pattern).' },
        ],
      },
      {
        id: 'mocking-tests',
        title: 'Three ways to fake the weather service',
        language: 'python',
        filename: 'tests/test_weather.py',
        code: `from unittest.mock import AsyncMock, patch

import httpx
import pytest
import respx

from app import weather


# 1. monkeypatch: swap the function for a fake one (pytest built-in fixture)
def test_weather_cold_with_monkeypatch(client, monkeypatch):
    async def fake_fetch(city: str) -> float:
        return 8.0

    monkeypatch.setattr(weather, "fetch_temperature", fake_fetch)
    r = client.get("/weather/Oslo")
    assert r.json() == {"city": "Oslo", "temp_c": 8.0, "advice": "bring a jacket"}


# 2. unittest.mock.patch: also lets you check HOW it was called
def test_weather_warm_with_patch(client):
    with patch("app.weather.fetch_temperature", new=AsyncMock(return_value=25.0)) as fake:
        r = client.get("/weather/Rome")
    assert r.json()["advice"] == "t-shirt weather"
    fake.assert_awaited_once_with("Rome")


# 3. respx: let the real code run, but intercept the HTTP request itself
@respx.mock
def test_fetch_temperature_hits_correct_url(client):
    route = respx.get("https://api.weather.example.com/v1/current").mock(
        return_value=httpx.Response(200, json={"temp_c": 12.5})
    )
    r = client.get("/weather/Paris")
    assert r.json()["temp_c"] == 12.5
    assert route.called
    assert route.calls.last.request.url.params["city"] == "Paris"


@respx.mock
def test_weather_upstream_error_raises(client):
    respx.get("https://api.weather.example.com/v1/current").mock(return_value=httpx.Response(503))
    with pytest.raises(httpx.HTTPStatusError):
        client.get("/weather/Paris")


@pytest.mark.slow
def test_pretend_this_is_slow():
    assert sum(range(1_000_000)) == 499999500000`,
        lineByLine: [
          { lines: '11-17', text: 'monkeypatch replaces `weather.fetch_temperature` with an async fake for this test only.' },
          { lines: '21-25', text: 'patch + AsyncMock: fixed return value, then assert it was awaited exactly once with "Rome".' },
          { lines: '29-37', text: 'respx intercepts the real httpx request: the real fetch_temperature runs, URL building and JSON parsing are tested too.' },
          { lines: '40-44', text: 'Simulate an outage: upstream 503 → raise_for_status raises; TestClient re-raises unhandled exceptions, so pytest.raises catches it. (A real app should map this to 502/503 — see m14.)' },
          { lines: '47-49', text: 'A marker example used with `-m "not slow"`.' },
        ],
        run: 'pytest tests/test_weather.py -v',
        output: `tests/test_weather.py::test_weather_cold_with_monkeypatch PASSED         [ 25%]
tests/test_weather.py::test_weather_warm_with_patch PASSED               [ 37%]
tests/test_weather.py::test_fetch_temperature_hits_correct_url PASSED    [ 50%]
tests/test_weather.py::test_weather_upstream_error_raises PASSED         [ 62%]
tests/test_weather.py::test_pretend_this_is_slow PASSED                  [ 75%]`,
        outputNote: 'Real result lines from a run of test_async.py + test_weather.py + test_settings.py (8 passed), with respx 0.23.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Patching the original module when the code imported the name directly.',
        why: 'The code keeps its own reference; the patch has no effect and the real service is called.',
        fix: 'Patch where the name is looked up (`module_that_uses_it.name`).',
      },
      {
        mistake: 'Using `Mock` for an async function.',
        why: 'Awaiting a Mock\'s return value fails.',
        fix: 'Use `AsyncMock`.',
      },
      {
        mistake: 'Mocking everything, including your own logic.',
        why: 'Tests pass while real code is broken.',
        fix: 'Mock only external boundaries; run your own code for real.',
      },
    ],
    bestPractices: [
      'Mock at the boundary (HTTP layer or client object).',
      'Prefer dependency overrides for injected things, mocks for direct calls.',
      'Assert important interactions (called with the right arguments).',
      'Simulate failures (timeouts, 5xx) — that is where bugs hide.',
    ],
    realWorld:
      'An LLM-backed API mocks the model provider with respx in unit/integration tests (deterministic answers, simulated 429 rate limits) and runs a small nightly suite against the real provider to detect API changes.',
    quiz: [
      {
        question: 'Which tool intercepts outgoing httpx requests by URL?',
        options: ['monkeypatch', 'respx', 'pytest-cov', 'TestClient'],
        answer: 1,
        explanation: 'respx mocks httpx routes; httpx.MockTransport is the built-in alternative.',
      },
      {
        question: 'What should you use to replace an `async def` function?',
        options: ['Mock', 'AsyncMock', 'MagicMock only', 'A lambda returning a value'],
        answer: 1,
        explanation: 'AsyncMock is awaitable and supports assert_awaited_*.',
      },
      {
        question: 'Does monkeypatch need manual undo?',
        options: ['Yes, always', 'No, changes are reverted automatically after the test', 'Only for env vars', 'Only on failure'],
        answer: 1,
        explanation: 'The fixture restores originals at teardown.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'async-tests',
    moduleId: 'm15',
    groupId: 'm15-isolation',
    title: 'Async Tests (anyio marker vs pytest-asyncio)',
    summary: 'Write async def tests with @pytest.mark.anyio (the plugin ships with anyio) or pytest-asyncio — and why plain pytest cannot run them.',
    kind: 'decision',
    difficulty: 'advanced',
    estimatedMinutes: 20,
    prerequisites: ['httpx-async-client', 'python-async-await'],
    related: ['httpx-async-client', 'async-database', 'mocking-in-tests'],
    keywords: ['async test', 'pytest.mark.anyio', 'anyio_backend', 'pytest-asyncio', 'pytest.mark.asyncio', 'asyncio_mode auto', 'coroutine test'],
    learningObjectives: [
      'Explain why pytest needs a plugin for async tests',
      'Use @pytest.mark.anyio and the anyio_backend fixture',
      'Know the pytest-asyncio alternative and its auto mode',
    ],
    what:
      'An **async test** is a test written as `async def test_...()` so it can `await` things (an AsyncClient request, an async DB call). Plain pytest cannot run coroutines; a plugin must provide an event loop:\n\n- **anyio** pytest plugin — installed automatically with FastAPI (anyio is a Starlette dependency). Mark tests with `@pytest.mark.anyio`. This is what the FastAPI docs use.\n- **pytest-asyncio** — a separate package; mark with `@pytest.mark.asyncio` or set `asyncio_mode = "auto"`.',
    why:
      'When your test must await coroutines in the same event loop as the app (async SQLAlchemy sessions, async Redis, AsyncClient), you need async tests. Choosing one plugin and using it consistently avoids confusing "coroutine was never awaited" failures.',
    how:
      '1. Write `async def test_x():` and mark it `@pytest.mark.anyio`.\n2. The anyio plugin runs the coroutine on an event loop for each backend returned by the `anyio_backend` fixture (default `"asyncio"`; you can add `"trio"`).\n3. Inside, use `httpx.AsyncClient(transport=ASGITransport(app=app), ...)` and `await` requests.\n4. Async fixtures (`async def` + `yield`) work too when the requesting test is anyio-marked.',
    when:
      'Only when the test needs `await`. Most endpoint tests can stay synchronous with TestClient, even for `async def` endpoints.',
    whenNot:
      'Do not make every test async "because the app is async" — it adds complexity without benefit.',
    where:
      'tests/test_async.py in the Todo API.',
    analogy:
      'A conductor (the plugin) is needed to lead an orchestra (the event loop). Without one, the musicians (coroutines) just sit there — pytest says it cannot play them.',
    explanation: [
      {
        heading: 'What we verified',
        body: 'In one file we put three tests: `@pytest.mark.anyio`, `@pytest.mark.asyncio` (with pytest-asyncio 1.5 installed) and an **unmarked** `async def` test. The first two passed; the unmarked one failed with:\n\n```text\nasync def functions are not natively supported.\nYou need to install a suitable plugin for your async framework, for example:\n  - anyio\n  - pytest-asyncio\n  ...\n```\nWithout an `anyio_backend` fixture the anyio test id was `test_with_anyio_default_backend[asyncio]` (asyncio is the default).',
      },
      {
        heading: 'anyio or pytest-asyncio?',
        body: '- **anyio**: nothing extra to install with FastAPI, backend-agnostic (asyncio/trio), used in FastAPI docs. Mark each test (or a module with `pytestmark = pytest.mark.anyio`).\n- **pytest-asyncio**: very popular, `asyncio_mode = "auto"` lets you skip markers entirely; asyncio only. Version 1.x warns if `asyncio_default_fixture_loop_scope` is not configured.\n\nPick one per project; do not mix both styles in the same suite.',
      },
    ],
    examples: [
      {
        id: 'async-test-anyio',
        title: 'anyio-marked async test',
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
          { lines: '7', text: 'The marker tells the anyio plugin to run this coroutine.' },
          { lines: '16-18', text: 'Select the backend explicitly (asyncio is also the default).' },
        ],
        run: 'pytest tests/test_async.py -v',
        output: `tests/test_async.py::test_health_async PASSED                            [ 12%]`,
        outputNote: 'Real result line.',
      },
      {
        id: 'async-test-variants',
        title: 'anyio vs pytest-asyncio vs no marker',
        language: 'python',
        filename: 'tests/test_async_variants.py',
        code: `import httpx
import pytest

from app.main import app


@pytest.mark.anyio
async def test_with_anyio_default_backend():
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as ac:
        assert (await ac.get("/health")).status_code == 200


@pytest.mark.asyncio
async def test_with_pytest_asyncio():
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as ac:
        assert (await ac.get("/health")).status_code == 200


async def test_without_any_marker():
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as ac:
        assert (await ac.get("/health")).status_code == 200`,
        lineByLine: [
          { lines: '7-10', text: 'anyio plugin (ships with anyio).' },
          { lines: '13-16', text: 'Requires `pip install pytest-asyncio`.' },
          { lines: '19-21', text: 'No marker and no auto mode → pytest refuses to run it.' },
        ],
        run: 'pip install pytest-asyncio && pytest tests/test_async_variants.py -v',
        output: `tests/test_async_variants.py::test_with_anyio_default_backend[asyncio] PASSED [ 33%]
tests/test_async_variants.py::test_with_pytest_asyncio PASSED            [ 66%]
tests/test_async_variants.py::test_without_any_marker FAILED             [100%]

=================================== FAILURES ===================================
___________________________ test_without_any_marker ____________________________
async def functions are not natively supported.
You need to install a suitable plugin for your async framework, for example:
  - anyio
  - pytest-asyncio
  - pytest-tornasync
  - pytest-trio
  - pytest-twisted
=========================== short test summary info ============================
FAILED tests/test_async_variants.py::test_without_any_marker - Failed: async ...
========================= 1 failed, 2 passed in 0.02s ==========================`,
        outputNote: 'Real output with pytest 9.2, anyio 4.16 and pytest-asyncio 1.5 (run with `-W ignore::pytest.PytestDeprecationWarning` to hide pytest-asyncio\'s loop-scope warning; header trimmed).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Writing `async def test_...` without a marker or plugin.',
        why: 'pytest fails it: "async def functions are not natively supported".',
        fix: 'Add `@pytest.mark.anyio` (or configure pytest-asyncio).',
      },
      {
        mistake: 'Making tests async just because endpoints are async.',
        why: 'TestClient already handles async endpoints from sync tests.',
        fix: 'Use async tests only when the test must await something.',
      },
      {
        mistake: 'Mixing anyio and pytest-asyncio markers randomly.',
        why: 'Confusing event-loop behaviour and fixture problems.',
        fix: 'Choose one plugin per project.',
      },
    ],
    bestPractices: [
      'Default to sync tests with TestClient.',
      'Use the anyio marker for the few async tests (no extra install).',
      'Put `pytestmark = pytest.mark.anyio` at the top of an all-async test module.',
    ],
    realWorld:
      'A project with async SQLAlchemy runs repository tests as anyio async tests with an async session fixture, while 90% of its endpoint tests stay synchronous with TestClient.',
    quiz: [
      {
        question: 'What happens to an unmarked `async def` test with no plugin configured?',
        options: ['It passes silently', 'pytest fails it: async functions are not natively supported', 'It runs in a thread', 'It is skipped with no message'],
        answer: 1,
        explanation: 'Verified with pytest 9.2.',
      },
      {
        question: 'Which marker does the FastAPI documentation use for async tests?',
        options: ['@pytest.mark.async', '@pytest.mark.anyio', '@pytest.mark.await', '@pytest.mark.loop'],
        answer: 1,
        explanation: 'The anyio plugin is available because anyio is a FastAPI dependency.',
      },
      {
        question: 'Can a sync test using TestClient test an `async def` endpoint?',
        options: ['No', 'Yes — TestClient runs the event loop for you', 'Only with pytest-asyncio', 'Only on trio'],
        answer: 1,
        explanation: 'That is why most tests can stay synchronous.',
      },
    ],
  },
];
