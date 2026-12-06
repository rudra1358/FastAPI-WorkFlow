import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'why-testing',
    moduleId: 'm15',
    groupId: 'm15-foundations',
    title: 'Why Testing Is Important',
    summary: 'Automated tests catch bugs in seconds, let you change code without fear, and document how your API is supposed to behave.',
    kind: 'concept',
    difficulty: 'advanced',
    estimatedMinutes: 15,
    prerequisites: ['python-functions', 'first-endpoint'],
    related: ['unit-testing', 'integration-testing', 'pytest-basics', 'github-actions-ci'],
    keywords: ['testing', 'automated tests', 'regression', 'test pyramid', 'confidence', 'tdd'],
    learningObjectives: [
      'Explain what an automated test is',
      'List the concrete benefits of tests for a backend',
      'Describe the test pyramid (unit, integration, end-to-end)',
    ],
    what:
      'An **automated test** is a small piece of code that runs your real code with known inputs and **checks** (asserts) that the result is what you expect. For an API: "POST a todo with an empty title → expect status 422".\n\nYou run all tests with one command (`pytest`). Green = everything behaves as specified; red = something broke, and the output says exactly what.',
    why:
      '- **Catch regressions**: a *regression* is when a change breaks something that used to work. Tests find it in seconds, not in production.\n- **Refactor with confidence**: restructure code, upgrade FastAPI or Pydantic, and know immediately if behaviour changed.\n- **Faster than clicking**: checking 30 endpoints by hand in Swagger takes 20 minutes; the test suite takes 2 seconds.\n- **Living documentation**: tests show how the API should be called and what it returns.\n- **Required in teams**: CI pipelines (m16) run tests on every pull request and block merging when they fail.',
    how:
      '1. Write test functions that call your code (functions directly, or endpoints through `TestClient`).\n2. Use `assert` to state what must be true.\n3. Run `pytest`; it finds and runs every test and reports PASSED/FAILED.\n4. Run them on every change — locally and automatically in CI.',
    when:
      'Always, for any code you will keep. Start with the most important paths: authentication, money, data writes, validation rules.',
    whenNot:
      'Throw-away experiments and notebooks do not need a full suite. Do not chase 100% coverage on trivial code at the expense of testing important behaviour.',
    where:
      'Every professional backend repository has a `tests/` folder and a CI job that runs it on each pull request.',
    analogy:
      'A pilot\'s pre-flight checklist. It takes a few minutes, it is boring, and it catches the one problem that would otherwise be a disaster. Tests are a checklist that runs itself.',
    explanation: [
      {
        heading: 'The test pyramid',
        body: '- **Unit tests** (many, base of the pyramid): test one function or class in isolation. Milliseconds each.\n- **Integration tests** (some): test several parts together — e.g. an endpoint with its validation, dependencies and a real (test) database.\n- **End-to-end tests** (few, top): test the whole deployed system like a user (real server, real browser). Slow and fragile, so keep them few.\n\nFor FastAPI, `TestClient` tests are integration tests that are almost as fast as unit tests — they are usually the bulk of a FastAPI test suite.',
      },
      {
        heading: 'What a failing test looks like',
        body: 'pytest shows the exact assertion and values:\n\n```text\n    def test_add():\n>       assert add(2, 3) == 5\nE       assert -1 == 5\nE        +  where -1 = add(2, 3)\n\ntests/test_fail.py:6: AssertionError\n```\n(Real pytest output for a buggy `add` that subtracts.)',
      },
      {
        heading: 'TDD in one line',
        body: '*Test-driven development* means writing the failing test first, then the code that makes it pass. You do not have to work this way, but writing a test that reproduces a bug **before** fixing it is a great habit: the bug can never come back silently.',
      },
    ],
    examples: [
      {
        id: 'why-testing-failure',
        title: 'A bug caught by a test',
        language: 'python',
        filename: 'tests/test_fail.py',
        code: `def add(a: int, b: int) -> int:
    return a - b  # bug!


def test_add():
    assert add(2, 3) == 5`,
        lineByLine: [
          { lines: '1-2', text: 'The code under test, with a deliberate bug.' },
          { lines: '5-6', text: 'A test function (name starts with `test_`) that asserts the expected result.' },
        ],
        run: 'pytest tests/test_fail.py',
        output: `============================= test session starts ==============================
platform linux -- Python 3.13.18, pytest-9.2.0, pluggy-1.7.0
rootdir: /home/you/project
configfile: pyproject.toml
plugins: respx-0.23.1, anyio-4.16.0, cov-7.1.0
collected 1 item

tests/test_fail.py F                                                     [100%]

=================================== FAILURES ===================================
___________________________________ test_add ___________________________________

    def test_add():
>       assert add(2, 3) == 5
E       assert -1 == 5
E        +  where -1 = add(2, 3)

tests/test_fail.py:6: AssertionError
=========================== short test summary info ============================
FAILED tests/test_fail.py::test_add - assert -1 == 5
============================== 1 failed in 0.03s ===============================`,
        outputNote: 'Real pytest 9.2 output; the project path was shortened to /home/you/project. Your plugin list and timing will differ.',
      },
    ],
    commonMistakes: [
      {
        mistake: '"I will add tests later."',
        why: 'Later never comes, and code written without tests is often hard to test.',
        fix: 'Write a few tests for each new endpoint as you build it.',
      },
      {
        mistake: 'Only testing the happy path.',
        why: 'Most bugs live in error cases: missing auth, invalid input, not found.',
        fix: 'For each endpoint test success, validation error, unauthorised and not-found cases.',
      },
    ],
    bestPractices: [
      'Keep tests fast so you run them constantly.',
      'Make every test independent of the others.',
      'Run tests in CI on every pull request.',
      'Add a test for every bug you fix.',
    ],
    realWorld:
      'A team upgrades from Pydantic 1 to 2. Their 600 tests run in 40 seconds and point to the 23 places where behaviour changed. Without tests, they would have discovered those one support ticket at a time.',
    quiz: [
      {
        question: 'What is a regression?',
        options: ['A statistics method', 'Something that used to work breaks after a change', 'A slow test', 'A new feature'],
        answer: 1,
        explanation: 'Tests are the main defence against regressions.',
      },
      {
        question: 'Which tests should you have the most of?',
        options: ['End-to-end browser tests', 'Unit tests (and fast integration tests)', 'Manual tests', 'Load tests'],
        answer: 1,
        explanation: 'The base of the pyramid: fast, many, focused.',
      },
      {
        question: 'What does pytest show when an assertion fails?',
        options: ['Only "FAILED"', 'The failing line and the actual values compared', 'Nothing', 'A stack trace of pytest itself'],
        answer: 1,
        explanation: 'pytest rewrites asserts to show the values involved.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'unit-testing',
    moduleId: 'm15',
    groupId: 'm15-foundations',
    title: 'Unit Testing',
    summary: 'Test one small piece of logic — a pure function — in isolation, including edge cases and expected errors.',
    kind: 'practice',
    difficulty: 'advanced',
    estimatedMinutes: 20,
    prerequisites: ['why-testing', 'python-functions', 'python-exceptions'],
    related: ['pytest-basics', 'integration-testing', 'service-layer'],
    keywords: ['unit test', 'pure function', 'parametrize', 'pytest.raises', 'edge cases', 'isolation'],
    learningObjectives: [
      'Identify code that is easy to unit test (pure functions)',
      'Test several cases at once with @pytest.mark.parametrize',
      'Test that the right exception is raised with pytest.raises',
    ],
    what:
      'A **unit test** checks the smallest testable piece of code — usually one function — on its own, without a web server, database or network.\n\nThe easiest code to unit test is a **pure function**: its output depends only on its inputs and it has no side effects (`slugify("Hello World") == "hello-world"`).',
    why:
      'Unit tests are extremely fast (thousands per second), pinpoint exactly which function is broken, and make you think about edge cases (zero, empty, negative, too large). Keeping business logic in plain functions (not inside endpoints) makes it unit-testable — one more reason for a *service layer*.',
    how:
      '1. Move logic out of the endpoint into a plain function (`app/logic.py`).\n2. Write `test_...` functions that call it with chosen inputs and `assert` the result.\n3. Use `@pytest.mark.parametrize` to run the same test with a table of inputs/expected outputs.\n4. Use `with pytest.raises(ValueError, match="..."):` to check that invalid input raises the right error.',
    when:
      'Calculations, validation rules, parsing/formatting, pricing, permission rules, ML feature engineering — anything with logic.',
    whenNot:
      'Thin endpoint glue code (read params, call service, return) is better covered by integration tests through TestClient. Do not mock half the world to unit-test code that is mostly wiring.',
    where:
      'Discount and tax calculation, slug generation, password-policy checks, date range helpers, data preprocessing for ML models.',
    analogy:
      'Testing a single LEGO brick for the right shape before building the castle.',
    explanation: [
      {
        heading: 'Arrange, Act, Assert',
        body: 'A clear test has three parts: **Arrange** the inputs, **Act** by calling the code, **Assert** the outcome. One behaviour per test, with a descriptive name: `test_apply_discount_rejects_bad_percent` tells you what broke without reading the code.',
      },
      {
        heading: 'parametrize',
        body: '`@pytest.mark.parametrize(("price", "percent", "expected"), [...])` turns one test function into several test cases. Each case is reported separately (`test_apply_discount[100.0-25-75.0]`), so you see exactly which input failed.',
      },
    ],
    examples: [
      {
        id: 'unit-logic',
        title: 'The code under test',
        language: 'python',
        filename: 'app/logic.py',
        code: `def slugify(title: str) -> str:
    """Pure function: easy to unit test."""
    return "-".join(title.lower().split())


def apply_discount(price: float, percent: int) -> float:
    if not 0 <= percent <= 100:
        raise ValueError("percent must be between 0 and 100")
    return round(price * (100 - percent) / 100, 2)`,
        lineByLine: [
          { lines: '1-3', text: 'Lower-case the title and join the words with hyphens. `split()` also collapses multiple spaces.' },
          { lines: '6-9', text: 'Reject impossible percentages with ValueError; otherwise return the rounded discounted price.' },
        ],
      },
      {
        id: 'unit-tests',
        title: 'Unit tests with parametrize and pytest.raises',
        language: 'python',
        filename: 'tests/test_logic.py',
        code: `import pytest

from app.logic import apply_discount, slugify


def test_slugify_lowercases_and_joins_words():
    assert slugify("Hello  FastAPI World") == "hello-fastapi-world"


@pytest.mark.parametrize(
    ("price", "percent", "expected"),
    [(100.0, 0, 100.0), (100.0, 25, 75.0), (19.99, 10, 17.99), (50.0, 100, 0.0)],
)
def test_apply_discount(price, percent, expected):
    assert apply_discount(price, percent) == expected


def test_apply_discount_rejects_bad_percent():
    with pytest.raises(ValueError, match="between 0 and 100"):
        apply_discount(100.0, 150)`,
        lineByLine: [
          { lines: '6-7', text: 'A single, focused check including an edge case (double space).' },
          { lines: '10-15', text: 'Four cases in one test: no discount, normal, rounding, 100%.' },
          { lines: '18-20', text: 'The test passes only if ValueError is raised and its message matches the regex.' },
        ],
        run: 'pytest tests/test_logic.py -v',
        output: `collecting ... collected 6 items

tests/test_logic.py::test_slugify_lowercases_and_joins_words PASSED      [ 16%]
tests/test_logic.py::test_apply_discount[100.0-0-100.0] PASSED           [ 33%]
tests/test_logic.py::test_apply_discount[100.0-25-75.0] PASSED           [ 50%]
tests/test_logic.py::test_apply_discount[19.99-10-17.99] PASSED          [ 66%]
tests/test_logic.py::test_apply_discount[50.0-100-0.0] PASSED            [ 83%]
tests/test_logic.py::test_apply_discount_rejects_bad_percent PASSED      [100%]

============================== 6 passed in 0.01s ===============================`,
        outputNote: 'Real pytest output (session header trimmed). parametrize turned one function into 4 separately reported tests.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Putting all logic inside endpoint functions.',
        why: 'Then the only way to test it is through HTTP, and edge cases are tedious to cover.',
        fix: 'Extract logic into plain functions or a service layer.',
      },
      {
        mistake: 'Comparing floats that need rounding with `==` without thinking.',
        why: '`0.1 + 0.2 == 0.3` is False in Python.',
        fix: 'Round in the code (as here) or use `pytest.approx(expected)`.',
      },
    ],
    bestPractices: [
      'One behaviour per test; descriptive names.',
      'Cover edge cases and error cases with parametrize.',
      'Keep unit tests free of network, files and databases.',
    ],
    realWorld:
      'A pricing service has 200 parametrized unit tests for its discount rules (coupons, member levels, VAT per country). They run in under a second and protect the most money-sensitive code.',
    quiz: [
      {
        question: 'What makes a function easy to unit test?',
        options: ['It uses global variables', 'It is pure: output depends only on input, no side effects', 'It calls the database', 'It is async'],
        answer: 1,
        explanation: 'Pure functions need no setup and give repeatable results.',
      },
      {
        question: 'How do you assert that a ValueError is raised?',
        options: ['assert raises ValueError', 'with pytest.raises(ValueError): ...', 'try/except and print', '@pytest.mark.error'],
        answer: 1,
        explanation: 'pytest.raises fails the test if the exception is not raised.',
      },
      {
        question: 'What does @pytest.mark.parametrize do?',
        options: ['Runs tests in parallel', 'Runs one test function once per set of parameters', 'Skips a test', 'Measures coverage'],
        answer: 1,
        explanation: 'Each parameter set becomes its own reported test case.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'integration-testing',
    moduleId: 'm15',
    groupId: 'm15-foundations',
    title: 'Integration Testing',
    summary: 'Test several real parts working together — route, validation, auth, dependencies and a test database — through HTTP requests.',
    kind: 'concept',
    difficulty: 'advanced',
    estimatedMinutes: 20,
    prerequisites: ['unit-testing', 'testclient'],
    related: ['testing-database-operations', 'testing-with-dependency-overrides', 'testing-authentication'],
    keywords: ['integration test', 'api test', 'end-to-end', 'test database', 'TestClient'],
    learningObjectives: [
      'Explain the difference between unit and integration tests',
      'Decide what to make real and what to fake in an integration test',
      'Recognise an integration test in the Todo API suite',
    ],
    what:
      'An **integration test** checks that several components work correctly **together**. For a FastAPI app, a typical integration test sends a request with `TestClient` and lets the real routing, Pydantic validation, authentication dependency, endpoint code and SQLAlchemy queries run against a **test database**.',
    why:
      'Each part can be correct alone and still fail together: a wrong dependency, a response model that drops a field, a query that works in Python but not in SQL, a missing `db.commit()`. Integration tests catch those "glue" bugs — the most common kind in web backends.',
    how:
      '1. Decide the boundary: real app code + real database engine (SQLite in memory or a PostgreSQL container); fake only what is slow, costly or external (email, payment, third-party APIs).\n2. Use fixtures to create a clean database and a client for every test.\n3. Send requests and assert status code, JSON body, and sometimes the database state directly.',
    when:
      'For every endpoint: success path, validation errors, auth failures, not-found, and permission rules.',
    whenNot:
      'Do not call real external services (payments, email, weather APIs) in integration tests — they are slow, flaky and may cost money. Mock them at the boundary.',
    where:
      'The majority of tests in typical FastAPI projects are TestClient integration tests.',
    analogy:
      'Unit tests check each car part on a bench. Integration tests start the engine with the gearbox attached and drive around the parking lot.',
    explanation: [
      {
        heading: 'Unit vs integration in the Todo suite',
        body: '- `tests/test_logic.py` — unit tests: plain functions, no app.\n- `tests/test_todos.py` — integration tests: login, create a todo over HTTP, then check the row exists in the test database.\n- `tests/test_weather.py` — integration tests with the external weather API mocked.',
      },
      {
        heading: 'SQLite or the real database?',
        body: 'In-memory SQLite is fast and needs no setup, which is perfect for learning and most logic. But it differs from PostgreSQL (types, JSON operators, locking). Mature projects also run integration tests against a real PostgreSQL in Docker (e.g. with `testcontainers` or a CI service container).',
      },
    ],
    examples: [
      {
        id: 'integration-example',
        title: 'Endpoint + auth + database in one test',
        language: 'python',
        filename: 'tests/test_todos.py',
        description: 'Uses the `client`, `auth_headers` and `db_session` fixtures from conftest.py (see the Fixtures topic).',
        code: `from sqlalchemy import select

from app.models import Todo


def test_create_todo_is_saved_in_database(client, auth_headers, db_session):
    client.post("/todos", json={"title": "Buy milk"}, headers=auth_headers)
    todo = db_session.scalars(select(Todo)).one()  # look in the DB directly
    assert (todo.title, todo.owner) == ("Buy milk", "alice")`,
        lineByLine: [
          { lines: '6', text: 'Three fixtures: a client wired to the test DB, a valid Bearer token header, and the DB session itself.' },
          { lines: '7', text: 'Go through the whole stack: auth dependency, validation, endpoint, SQLAlchemy commit.' },
          { lines: '8-9', text: 'Verify the side effect in the database, not only the HTTP response.' },
        ],
        run: 'pytest tests/test_todos.py -v',
        output: `tests/test_todos.py::test_create_todo_is_saved_in_database PASSED        [ 64%]`,
        outputNote: 'Real result line from the full suite run (see pytest basics).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Running tests against the development or production database.',
        why: 'Tests delete and create data; you can destroy real data, and results depend on leftovers.',
        fix: 'Use a separate test database that is created and wiped by fixtures.',
      },
      {
        mistake: 'Tests that depend on each other\'s data.',
        why: 'They pass or fail depending on order.',
        fix: 'Fresh tables per test (function-scoped fixture).',
      },
    ],
    bestPractices: [
      'Real app code, real DB engine, fake external services.',
      'Assert on HTTP response and on persisted state for writes.',
      'Keep each test independent and fast.',
    ],
    realWorld:
      'A bug where `create_order` forgot `db.commit()` passed all unit tests (which mocked the session) but was caught by an integration test that re-read the order from the test database.',
    quiz: [
      {
        question: 'Which is an integration test?',
        options: ['Calling slugify() directly', 'POST /todos via TestClient and checking the row in the test DB', 'Type checking with mypy', 'Linting'],
        answer: 1,
        explanation: 'It exercises routing, validation, endpoint and database together.',
      },
      {
        question: 'What should usually be faked in an integration test?',
        options: ['Pydantic validation', 'The routing', 'Third-party APIs like payments or email', 'The endpoint function'],
        answer: 2,
        explanation: 'External services are slow, costly and outside your control.',
      },
      {
        question: 'Why use a separate test database?',
        options: ['It is faster to type', 'Tests create/delete data and must start from a known clean state', 'FastAPI requires it', 'For coverage'],
        answer: 1,
        explanation: 'Isolation and safety.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'pytest-basics',
    moduleId: 'm15',
    groupId: 'm15-foundations',
    title: 'pytest Basics',
    summary: 'Write tests as plain functions with assert, run them with pytest, and select them with -v, -k and markers.',
    kind: 'tool',
    difficulty: 'advanced',
    estimatedMinutes: 30,
    prerequisites: ['why-testing', 'python-functions', 'python-virtual-environments'],
    related: ['pytest-fixtures', 'unit-testing', 'testclient', 'test-coverage'],
    keywords: ['pytest', 'assert', 'test discovery', '-v', '-k', '-m', 'markers', 'pyproject.toml', 'test_', '-x'],
    learningObjectives: [
      'Install pytest and follow its naming conventions',
      'Write tests with plain assert',
      'Run all tests, verbose output, a subset with -k, and marked tests with -m',
      'Register custom markers in pyproject.toml',
    ],
    what:
      '**pytest** is the standard Python testing framework. A test is simply a function whose name starts with `test_`, inside a file named `test_*.py`, that uses Python\'s `assert` statement. pytest **discovers** these automatically, runs them, and reports the results.',
    why:
      'pytest needs no classes or special assert methods (unlike `unittest`), shows detailed values when an assert fails, and has a huge plugin ecosystem (`pytest-cov`, `anyio`, `respx`, `pytest-xdist` for parallel runs). FastAPI\'s own docs use it.',
    how:
      '1. `pip install pytest` (plus `httpx` for TestClient).\n2. Create `tests/` with `test_*.py` files and an empty `tests/__init__.py` (optional, helps imports).\n3. Configure in `pyproject.toml` under `[tool.pytest.ini_options]` (test paths, markers).\n4. Run from the project root: `pytest`.\n5. pytest collects tests, runs fixtures, executes each test, and prints `.`/`F` (or PASSED/FAILED with `-v`).',
    when:
      'For every Python project with tests — it is the default choice.',
    whenNot:
      'There is rarely a reason to choose otherwise; `unittest`-style tests also run under pytest.',
    where:
      'FastAPI, Pydantic, SQLAlchemy, Django projects and almost all modern Python repositories use pytest.',
    analogy:
      'A teacher who walks through the classroom (your `tests/` folder), finds everyone whose name starts with "test_", asks each one their question, and writes a report card.',
    explanation: [
      {
        heading: 'Commands you will use daily',
        body: '- `pytest` — run everything.\n- `pytest -v` — verbose: one line per test.\n- `pytest tests/test_todos.py` — one file; `pytest tests/test_todos.py::test_create_todo` — one test.\n- `pytest -k "discount"` — only tests whose name contains "discount" (supports `and`, `or`, `not`).\n- `pytest -m "not slow"` — select by marker.\n- `pytest -x` — stop at the first failure; `--lf` — rerun only last failures.\n- `pytest -s` — show `print()` output.\n- `pytest -q` — quiet.',
      },
      {
        heading: 'Markers',
        body: 'Markers are labels: `@pytest.mark.slow`. Register them in `pyproject.toml` (otherwise pytest warns about unknown marks). Built-ins: `@pytest.mark.skip(reason=...)`, `@pytest.mark.skipif(cond, reason=...)`, `@pytest.mark.xfail` (expected to fail), `@pytest.mark.parametrize`. Plugins add more, e.g. `@pytest.mark.anyio`.',
      },
      {
        heading: 'Project layout used in this module',
        body: '```text\ntodo-api/\n  app/\n    __init__.py\n    main.py  auth.py  config.py  database.py  models.py  logic.py  weather.py\n  tests/\n    __init__.py\n    conftest.py\n    test_logic.py  test_health.py  test_auth.py  test_todos.py\n    test_weather.py  test_async.py  test_settings.py\n  pyproject.toml\n  .env.test\n```',
      },
    ],
    visual: {
      type: 'pipeline',
      title: 'How pytest runs your suite',
      stages: [
        { id: 'collect', label: 'Collect', icon: 'Search', color: 'sky', detail: 'Find test_*.py files and test_* functions under testpaths.', output: 'collected 25 items' },
        { id: 'setup', label: 'Set up fixtures', icon: 'Puzzle', color: 'pink', detail: 'For each test, create the fixtures it asks for (by argument name).' },
        { id: 'run', label: 'Run test', icon: 'Play', color: 'emerald', detail: 'Execute the function. An exception or failed assert = FAILED.' },
        { id: 'teardown', label: 'Teardown', icon: 'Trash2', color: 'slate', detail: 'Run fixture code after yield (cleanup).' },
        { id: 'report', label: 'Report', icon: 'ClipboardCheck', color: 'amber', detail: 'Summary line: passed, failed, skipped, deselected, time.', output: '25 passed in 1.75s' },
      ],
    },
    examples: [
      {
        id: 'pytest-config',
        title: 'pytest configuration with a custom marker',
        language: 'toml',
        filename: 'pyproject.toml',
        code: `[tool.pytest.ini_options]
testpaths = ["tests"]
markers = [
    "slow: tests that take a long time (deselect with -m 'not slow')",
]`,
        lineByLine: [
          { lines: '2', text: 'Only look for tests in the tests/ folder.' },
          { lines: '3-5', text: 'Register the `slow` marker so `@pytest.mark.slow` is known.' },
        ],
      },
      {
        id: 'pytest-run-all',
        title: 'Running the whole Todo API suite with -v',
        language: 'bash',
        code: `pytest -v`,
        output: `============================= test session starts ==============================
platform linux -- Python 3.13.18, pytest-9.2.0, pluggy-1.7.0 -- /home/you/todo-api/.venv/bin/python
rootdir: /home/you/todo-api
configfile: pyproject.toml
testpaths: tests
plugins: respx-0.23.1, anyio-4.16.0, cov-7.1.0
collecting ... collected 25 items

tests/test_async.py::test_health_async PASSED                            [  4%]
tests/test_auth.py::test_login_returns_bearer_token PASSED               [  8%]
tests/test_auth.py::test_login_wrong_password PASSED                     [ 12%]
tests/test_auth.py::test_protected_route_without_token PASSED            [ 16%]
tests/test_auth.py::test_protected_route_with_garbage_token PASSED       [ 20%]
tests/test_health.py::test_health_reports_test_environment PASSED        [ 24%]
tests/test_health.py::test_health_with_overridden_settings PASSED        [ 28%]
tests/test_logic.py::test_slugify_lowercases_and_joins_words PASSED      [ 32%]
tests/test_logic.py::test_apply_discount[100.0-0-100.0] PASSED           [ 36%]
tests/test_logic.py::test_apply_discount[100.0-25-75.0] PASSED           [ 40%]
tests/test_logic.py::test_apply_discount[19.99-10-17.99] PASSED          [ 44%]
tests/test_logic.py::test_apply_discount[50.0-100-0.0] PASSED            [ 48%]
tests/test_logic.py::test_apply_discount_rejects_bad_percent PASSED      [ 52%]
tests/test_todos.py::test_list_todos_starts_empty PASSED                 [ 56%]
tests/test_todos.py::test_create_todo PASSED                             [ 60%]
tests/test_todos.py::test_create_todo_is_saved_in_database PASSED        [ 64%]
tests/test_todos.py::test_create_todo_validation_error PASSED            [ 68%]
tests/test_todos.py::test_get_todo_by_id PASSED                          [ 72%]
tests/test_todos.py::test_get_missing_todo_returns_404 PASSED            [ 76%]
tests/test_todos.py::test_other_users_cannot_see_my_todo PASSED          [ 80%]
tests/test_weather.py::test_weather_cold_with_monkeypatch PASSED         [ 84%]
tests/test_weather.py::test_weather_warm_with_patch PASSED               [ 88%]
tests/test_weather.py::test_fetch_temperature_hits_correct_url PASSED    [ 92%]
tests/test_weather.py::test_weather_upstream_error_raises PASSED         [ 96%]
tests/test_weather.py::test_pretend_this_is_slow PASSED                  [100%]

============================== 25 passed in 1.75s ==============================`,
        outputNote: 'Real output from the example project (paths shortened). Run before test_settings.py was added, so 25 tests; with it the suite has 27. Durations will differ.',
      },
      {
        id: 'pytest-select',
        title: 'Selecting tests with -k and -m',
        language: 'bash',
        code: `pytest -k "discount" -q
pytest -m "not slow" -q
pytest -m slow -v`,
        output: `.....                                                                    [100%]
5 passed, 20 deselected in 0.01s

........................                                                 [100%]
24 passed, 1 deselected in 1.02s

tests/test_weather.py::test_pretend_this_is_slow PASSED                  [100%]

======================= 1 passed, 24 deselected in 0.03s =======================`,
        outputNote: 'Real output (the -v run\'s header is trimmed).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Naming a file `tests_todos.py` or a function `check_todo()`.',
        why: 'pytest only collects `test_*.py` / `*_test.py` files and `test*` functions.',
        fix: 'Follow the naming conventions.',
      },
      {
        mistake: '`ModuleNotFoundError: No module named app` when running pytest.',
        why: 'pytest was run from the wrong folder or the project root is not importable.',
        fix: 'Run `pytest` from the project root; add `tests/__init__.py` or set `pythonpath = ["."]` in the pytest config.',
      },
      {
        mistake: 'Using unregistered custom markers.',
        why: 'pytest warns (or errors with `--strict-markers`), and typos silently select nothing.',
        fix: 'Register markers in pyproject.toml.',
      },
    ],
    bestPractices: [
      'Keep config in pyproject.toml.',
      'Use -k / file paths to iterate quickly, full suite before pushing.',
      'Mark slow tests and skip them during development.',
      'Use `--strict-markers` in CI.',
    ],
    realWorld:
      'Developers run `pytest -x -k todos` while working on the todos router, then the full `pytest` before committing; CI runs `pytest --cov` on every pull request.',
    quiz: [
      {
        question: 'Which function will pytest collect?',
        options: ['def check_login():', 'def test_login():', 'def login_test_case():', 'def Test():'],
        answer: 1,
        explanation: 'Functions must start with test.',
      },
      {
        question: 'What does `pytest -k "discount"` do?',
        options: ['Runs tests marked discount', 'Runs tests whose names match "discount"', 'Skips discount tests', 'Shows coverage'],
        answer: 1,
        explanation: '-k filters by name expression; -m filters by marker.',
      },
      {
        question: 'How do you skip slow tests marked @pytest.mark.slow?',
        options: ['pytest --fast', 'pytest -m "not slow"', 'pytest -k slow', 'pytest -x'],
        answer: 1,
        explanation: 'Marker expressions support not/and/or.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'pytest-fixtures',
    moduleId: 'm15',
    groupId: 'm15-foundations',
    title: 'Fixtures, Scopes and conftest.py',
    summary: 'Reusable setup/teardown for tests: yield fixtures, scopes (function, module, session) and sharing them via conftest.py.',
    kind: 'tool',
    difficulty: 'advanced',
    estimatedMinutes: 30,
    prerequisites: ['pytest-basics', 'python-decorators'],
    related: ['testing-database-operations', 'testing-authentication', 'testing-with-dependency-overrides', 'dependencies-with-yield'],
    keywords: ['fixture', 'conftest.py', 'scope', 'yield fixture', 'setup', 'teardown', 'session', 'function scope'],
    learningObjectives: [
      'Write a fixture and request it by argument name',
      'Use yield fixtures for setup + teardown',
      'Choose a scope: function, class, module, package, session',
      'Share fixtures across files with conftest.py and build fixtures on top of fixtures',
    ],
    what:
      'A **fixture** is a function decorated with `@pytest.fixture` that prepares something a test needs: a database session, a test client, a logged-in user. A test asks for it simply by having a parameter with the **same name**; pytest calls the fixture and passes the result in.\n\nA **yield fixture** runs code before `yield` (setup), hands the value to the test, and runs code after `yield` (teardown) — exactly like FastAPI dependencies with `yield`.',
    why:
      'Without fixtures every test repeats the same setup lines and forgets cleanup. Fixtures remove duplication, guarantee teardown even when a test fails, and let you compose setup in layers: `auth_headers` uses `client`, which uses `db_session`.',
    how:
      '1. Define fixtures in the test file or in `tests/conftest.py` — pytest loads conftest automatically and its fixtures are available to every test in that folder (no import needed).\n2. A test lists fixture names as parameters.\n3. pytest resolves the dependency graph, runs setup in order, runs the test, then teardown in reverse order.\n4. **Scope** controls how often a fixture is created: `function` (default, fresh per test), `class`, `module` (once per file), `package`, `session` (once per whole run).',
    when:
      'Any repeated setup: clients, databases, temporary files (`tmp_path` built-in), environment variables (`monkeypatch` built-in), authenticated users, sample data.',
    whenNot:
      'Do not use wide scopes (session/module) for mutable state that tests change — tests would affect each other. Use them only for expensive, read-only resources (e.g. starting a Docker database once).',
    where:
      'Every FastAPI test suite has a `conftest.py` with `client`, database and auth fixtures.',
    analogy:
      'A stage crew: before each scene (test) they set up the props, after the scene they clear them. Some props (the stage itself — session scope) are set up once for the whole show.',
    explanation: [
      {
        heading: 'Built-in fixtures worth knowing',
        body: '- `tmp_path` — a fresh temporary directory (`pathlib.Path`).\n- `monkeypatch` — temporarily change attributes, dict items, environment variables; undone automatically.\n- `capsys` — capture printed output.\n- `request` — info about the requesting test (for advanced fixtures).',
      },
      {
        heading: 'Fixtures using fixtures',
        body: 'In the Todo suite: `db_session` creates tables and a session → `client` overrides `get_db` with that session and opens `TestClient` → `auth_headers` uses `client` to log in and returns the Bearer header. A test that asks for `auth_headers` gets all three set up automatically.',
      },
    ],
    examples: [
      {
        id: 'fixture-scopes',
        title: 'Session vs function scope, with yield teardown',
        language: 'python',
        filename: 'tests/test_scopes.py',
        code: `import pytest


@pytest.fixture(scope="session")
def expensive_resource():
    print("\\n[session] open resource")
    yield {"name": "shared"}
    print("\\n[session] close resource")


@pytest.fixture  # default scope="function": fresh for every test
def cart():
    print("\\n  [function] new empty cart")
    items: list[str] = []
    yield items
    print(f"  [function] teardown, cart had {items}")


def test_add_apple(expensive_resource, cart):
    cart.append("apple")
    assert cart == ["apple"]


def test_cart_is_fresh(expensive_resource, cart):
    assert cart == []  # the apple from the previous test is gone`,
        lineByLine: [
          { lines: '4-8', text: 'Session scope: created once for the whole run, closed at the very end.' },
          { lines: '11-16', text: 'Function scope: a new list for each test; teardown prints what the test left behind.' },
          { lines: '19-21', text: 'The first test mutates its cart.' },
          { lines: '24-25', text: 'The second test gets a brand-new empty cart — tests are isolated.' },
        ],
        run: 'pytest tests/test_scopes.py -s -v',
        output: `collecting ... collected 2 items

tests/test_scopes.py::test_add_apple
[session] open resource

  [function] new empty cart
PASSED  [function] teardown, cart had ['apple']

tests/test_scopes.py::test_cart_is_fresh
  [function] new empty cart
PASSED  [function] teardown, cart had []

[session] close resource


============================== 2 passed in 0.01s ===============================`,
        outputNote: 'Real output (header trimmed). `-s` shows print() output.',
      },
      {
        id: 'conftest-todo',
        title: 'The Todo suite\'s conftest.py',
        language: 'python',
        filename: 'tests/conftest.py',
        description: 'Test settings, a fresh in-memory database per test, a client with get_db overridden, and a logged-in header. Explained in detail in the database, overrides and authentication topics.',
        code: `import os

# 1. Point the app at test settings BEFORE it is imported
os.environ["ENVIRONMENT"] = "test"
os.environ["DATABASE_URL"] = "sqlite://"
os.environ["SECRET_KEY"] = "test-secret-key-that-is-at-least-32-bytes"

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app

# 2. A separate, in-memory test database (fresh for every test)
test_engine = create_engine(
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
    Base.metadata.drop_all(test_engine)    # wipe everything for the next test


@pytest.fixture
def client(db_session: Session):
    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()  # never leak overrides into other tests


@pytest.fixture
def auth_headers(client: TestClient) -> dict[str, str]:
    r = client.post("/token", data={"username": "alice", "password": "wonderland"})
    token = r.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}`,
        lineByLine: [
          { lines: '3-6', text: 'Environment variables set before `app` is imported, so settings and the engine use test values.' },
          { lines: '18-23', text: 'A dedicated in-memory engine for tests.' },
          { lines: '26-32', text: 'Function-scoped yield fixture: create tables, yield a session, then close and drop everything.' },
          { lines: '35-43', text: 'The client fixture builds on db_session: override get_db, start TestClient (runs lifespan), clear overrides afterwards.' },
          { lines: '46-50', text: 'A fixture built on client: log in once and return the Authorization header.' },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: 'Importing fixtures from conftest.py.',
        why: 'Not needed; pytest injects them by name. Importing can cause duplicate-fixture problems.',
        fix: 'Just add the fixture name as a test parameter.',
      },
      {
        mistake: 'Session-scoped database fixture that tests write to.',
        why: 'Data leaks between tests; order-dependent failures.',
        fix: 'Function scope for mutable state (or transaction rollback per test).',
      },
      {
        mistake: 'Cleanup code before `yield` or no cleanup at all.',
        why: 'Resources leak and overrides stay active for later tests.',
        fix: 'Put teardown after `yield`.',
      },
    ],
    bestPractices: [
      'Put shared fixtures in tests/conftest.py.',
      'Default to function scope; widen only for expensive read-only resources.',
      'Compose small fixtures rather than one giant one.',
      'Always clean up after yield.',
    ],
    realWorld:
      'A larger project has a session-scoped fixture that starts a PostgreSQL container once (slow, read-only), and a function-scoped fixture that opens a transaction per test and rolls it back afterwards (fast and isolated).',
    quiz: [
      {
        question: 'How does a test receive a fixture?',
        options: ['By importing it', 'By declaring a parameter with the fixture\'s name', 'Via a global variable', 'With Depends()'],
        answer: 1,
        explanation: 'pytest matches parameter names to fixtures.',
      },
      {
        question: 'When does code after `yield` in a fixture run?',
        options: ['Before the test', 'After the test, even if it failed', 'Never', 'Only if the test passed'],
        answer: 1,
        explanation: 'It is teardown and always runs.',
      },
      {
        question: 'What is the default fixture scope?',
        options: ['session', 'module', 'function', 'class'],
        answer: 2,
        explanation: 'A fresh fixture per test.',
      },
      {
        question: 'Why is conftest.py special?',
        options: ['It contains the app', 'pytest loads it automatically and its fixtures are available to tests in that folder', 'It configures coverage', 'It must contain all tests'],
        answer: 1,
        explanation: 'Shared fixtures without imports.',
      },
    ],
  },
];
