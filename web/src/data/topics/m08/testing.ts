import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'dependency-overrides',
    moduleId: 'm08',
    groupId: 'm08-testing',
    title: 'Dependency Overrides',
    summary: 'app.dependency_overrides[original] = replacement makes FastAPI call your replacement wherever the original dependency is used — the key to fast, isolated tests.',
    kind: 'tool',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['depends', 'sharing-dependencies-annotated'],
    related: ['testing-dependencies', 'testing-with-dependency-overrides', 'testclient', 'application-factory'],
    keywords: ['dependency_overrides', 'override', 'mock', 'fake', 'test double', 'clear overrides'],
    learningObjectives: [
      'Override a dependency with a fake',
      'Clear overrides correctly',
      'Know what overrides can and cannot replace',
    ],
    what: '`app.dependency_overrides` is a plain dict on the FastAPI app. Keys are the **original dependency callables**; values are **replacement callables**. While an entry exists, FastAPI calls the replacement everywhere the original is used — in endpoints, sub-dependencies, router and global dependencies.',
    why: 'Tests should not need a real database, a real login, or paid external APIs. Overrides let you inject fakes without changing application code, monkeypatching modules, or adding "if testing" branches.',
    how: '1. `app.dependency_overrides[get_weather_client] = lambda: FakeWeatherClient()`\n2. Run requests (TestClient).\n3. `app.dependency_overrides.clear()` (or `del` one key) afterwards.\n\nDetails:\n- The replacement may declare its own parameters (they are read from the request like any dependency) and may use `yield`.\n- Overrides are keyed by the callable: override `get_session`, not `SessionDep`.\n- They only affect dependencies resolved by FastAPI’s DI — not functions you call directly.\n- Overrides are not limited to tests: the m07 application factory uses one to inject custom settings.',
    when: 'Tests (most common), local demos with fake services, the factory pattern.',
    whenNot: 'Do not use overrides in production for feature switching — use configuration.',
    where: 'pytest fixtures in `tests/conftest.py`; `create_app(settings)` in the m07 shop project.',
    examples: [
      {
        id: 'override-weather',
        title: 'Swapping an external API client',
        language: 'python',
        filename: 'override_demo.py',
        description: 'The real client would call a paid API; the override returns a fixed temperature. After clearing, the real client is used again.',
        code: `from typing import Annotated

from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient


class WeatherClient:
    def temperature(self, city: str) -> float:
        raise RuntimeError("would call a real, paid weather API over the network")


def get_weather_client() -> WeatherClient:
    return WeatherClient()


app = FastAPI()


@app.get("/advice/{city}")
def advice(city: str, weather: Annotated[WeatherClient, Depends(get_weather_client)]):
    t = weather.temperature(city)
    return {"city": city, "temp": t, "advice": "take a jacket" if t < 15 else "t-shirt weather"}


# ---- in a test ----
class FakeWeatherClient:
    def temperature(self, city: str) -> float:
        return 9.5


app.dependency_overrides[get_weather_client] = lambda: FakeWeatherClient()
client = TestClient(app)
print(client.get("/advice/Shimla").json())

app.dependency_overrides.clear()          # back to the real dependency
try:
    client.get("/advice/Shimla")
except RuntimeError as e:
    print("real client used again:", e)`,
        lineByLine: [
          { lines: '12-13', text: 'The dependency we want to replace.' },
          { lines: '27-29', text: 'A fake implementing the same method.' },
          { lines: '32', text: 'Key = original callable, value = replacement callable.' },
          { lines: '36', text: 'Always clean up so other tests use the real dependency.' },
        ],
        output: `{'city': 'Shimla', 'temp': 9.5, 'advice': 'take a jacket'}
real client used again: would call a real, paid weather API over the network`,
      },
    ],
    commonMistakes: [
      { mistake: 'Forgetting to clear overrides.', why: 'They live on the shared app object and leak into later tests, causing confusing passes/failures.', fix: 'Clear in a fixture teardown.' },
      { mistake: 'Overriding a function that is called directly (not through Depends).', why: 'FastAPI never sees that call.', fix: 'Make it a dependency, or use monkeypatch for plain functions.' },
      { mistake: 'Overriding the Annotated alias.', why: 'The key must be the callable.', fix: '`app.dependency_overrides[get_session] = ...`.' },
    ],
    bestPractices: ['Set overrides in pytest fixtures with guaranteed cleanup.', 'Override at the boundary (DB session, auth, external clients), not internal helpers.'],
    realWorld: 'A team’s 1 200 API tests override `get_current_user` with a parametrised fixture (admin / viewer / anonymous) and `get_session` with a per-test SQLite session; the whole suite runs in under a minute in CI.',
    quiz: [
      { question: 'What is the key in app.dependency_overrides?', options: ['The endpoint', 'The original dependency callable', 'The URL path', 'The alias name as a string'], answer: 1, explanation: 'Map original callable → replacement.' },
      { question: 'Does an override also replace the dependency when it is used as a sub-dependency?', options: ['Yes, everywhere FastAPI resolves it', 'No, only in endpoints', 'Only in routers', 'Only globals'], answer: 0, explanation: 'Overrides apply throughout the DI graph.' },
      { question: 'How do you remove all overrides?', options: ['app.reset()', 'app.dependency_overrides.clear()', 'del app', 'Restart Python'], answer: 1, explanation: 'It is a normal dict.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'testing-dependencies',
    moduleId: 'm08',
    groupId: 'm08-testing',
    title: 'Testing Dependencies',
    summary: 'Test endpoints with fake DB and fake users via pytest fixtures and overrides — and also test the real dependencies themselves (auth really rejects!).',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['dependency-overrides', 'pytest-basics'],
    related: ['testclient', 'testing-with-dependency-overrides', 'auth-dependency-basics', 'database-session-dependency'],
    keywords: ['pytest', 'fixture', 'conftest', 'override get_db', 'override get_current_user', 'unit test dependency'],
    learningObjectives: [
      'Write a pytest fixture that installs and clears overrides',
      'Override a yield dependency (fake DB)',
      'Also test the real dependency without overrides',
    ],
    what: 'Testing dependencies has two sides:\n1. **Testing endpoints with dependencies replaced** — fake DB, fake current user — so tests focus on endpoint logic.\n2. **Testing the dependencies themselves** — the real `get_current_user` must reject missing tokens; a dependency function can also be called directly as plain Python.',
    why: 'Overrides make tests fast and deterministic, but if you override auth everywhere you never prove auth works. A good suite does both.',
    how: '1. A pytest fixture sets `app.dependency_overrides[...]`, yields a `TestClient`, then clears overrides.\n2. A yield dependency can be overridden by a generator (`def fake_db(): yield {...}`).\n3. Tests that check security use a client **without** overrides.\n4. Simple dependencies can be unit-tested directly: `assert pagination(skip=5, limit=500) == {"skip": 5, "limit": 100}`.\n\n(Testing in depth — conftest, test databases, async tests — is Module 15.)',
    when: 'For every endpoint that uses DB/auth/external dependencies.',
    whenNot: 'Do not override the very thing a test is supposed to verify.',
    where: '`tests/conftest.py` fixtures; `tests/test_*.py`.',
    examples: [
      {
        id: 'testing-deps-app',
        title: 'The app under test',
        language: 'python',
        filename: 'main.py',
        description: 'Users may only read their own orders. Real auth and a "real" DB are dependencies.',
        code: `from typing import Annotated

from fastapi import Depends, FastAPI, Header, HTTPException


def get_current_user(authorization: Annotated[str | None, Header()] = None) -> dict:
    if authorization != "Bearer real-token":
        raise HTTPException(status_code=401, detail="Not authenticated")
    return {"username": "asha", "role": "admin"}


def get_db():
    db = {"orders": {1: {"id": 1, "item": "pen", "owner": "asha"}}}   # pretend: real DB
    yield db


CurrentUser = Annotated[dict, Depends(get_current_user)]
DBDep = Annotated[dict, Depends(get_db)]

app = FastAPI()


@app.get("/orders/{order_id}")
def read_order(order_id: int, user: CurrentUser, db: DBDep):
    order = db["orders"].get(order_id)
    if order is None or order["owner"] != user["username"]:
        raise HTTPException(status_code=404, detail="Order not found")
    return order`,
      },
      {
        id: 'testing-deps-tests',
        title: 'Tests with a fixture, a fake DB and a fake user',
        language: 'python',
        filename: 'test_main.py',
        description: 'Two tests use overrides; the third deliberately does not, proving the real auth dependency rejects anonymous calls.',
        code: `import pytest
from fastapi.testclient import TestClient

from main import app, get_current_user, get_db


def fake_db():
    yield {"orders": {7: {"id": 7, "item": "ink", "owner": "test-user"}}}


@pytest.fixture
def client():
    app.dependency_overrides[get_db] = fake_db
    app.dependency_overrides[get_current_user] = lambda: {"username": "test-user", "role": "admin"}
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()          # never leak overrides into other tests


def test_reads_own_order(client):
    r = client.get("/orders/7")
    assert r.status_code == 200
    assert r.json() == {"id": 7, "item": "ink", "owner": "test-user"}


def test_unknown_order_is_404(client):
    assert client.get("/orders/1").status_code == 404


def test_auth_really_required():
    # no overrides here: the real get_current_user runs
    r = TestClient(app).get("/orders/1")
    assert r.status_code == 401`,
        lineByLine: [
          { lines: '7-8', text: 'A yield dependency is replaced by another generator.' },
          { lines: '11-17', text: 'Fixture: install overrides, give the test a client, clear afterwards.' },
          { lines: '20-23', text: 'The endpoint logic is tested with known fake data.' },
          { lines: '26-27', text: 'Order 1 does not exist in the fake DB → 404.' },
          { lines: '30-33', text: 'Without overrides, the real auth dependency must reject → 401.' },
        ],
        run: 'pytest -v test_main.py',
        output: `test_main.py::test_reads_own_order PASSED                                [ 33%]
test_main.py::test_unknown_order_is_404 PASSED                           [ 66%]
test_main.py::test_auth_really_required PASSED                           [100%]
============================== 3 passed in 0.54s ===============================`,
        outputNote: 'Real pytest 9 output (timing will differ).',
      },
    ],
    commonMistakes: [
      { mistake: 'Overriding auth in every test, including security tests.', why: 'You never verify that protection works.', fix: 'Keep dedicated tests without overrides (401/403 cases).' },
      { mistake: 'Setting overrides at module import time in a test file.', why: 'They affect every test that runs afterwards, in any file.', fix: 'Use fixtures with teardown.' },
    ],
    bestPractices: [
      'Put common override fixtures in `tests/conftest.py`.',
      'Parametrise the fake user (admin / viewer) to test permissions.',
      'Combine with the application factory for fully isolated apps per test.',
    ],
    realWorld: 'A healthcare API’s CI has a "security matrix" test: every protected endpoint is called with no token, a viewer token and an admin token (using real auth with test keys), while business-logic tests use a fake user override for speed.',
    quiz: [
      { question: 'How do you override a yield dependency?', options: ['You cannot', 'With another generator function (or a plain function)', 'Only with a class', 'By editing the original'], answer: 1, explanation: 'Any callable works, including generators.' },
      { question: 'Why keep some tests without overrides?', options: ['They are faster', 'To prove the real dependencies (e.g. auth) work', 'Pytest requires it', 'Coverage tools need it'], answer: 1, explanation: 'Otherwise security is never actually tested.' },
      { question: 'Where should override setup/teardown live?', options: ['At the top of main.py', 'In pytest fixtures', 'In .env', 'In the dependency itself'], answer: 1, explanation: 'Fixtures guarantee cleanup.' },
    ],
  },
];
