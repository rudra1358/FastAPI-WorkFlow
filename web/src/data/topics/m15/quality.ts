import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'test-coverage',
    moduleId: 'm15',
    groupId: 'm15-quality',
    title: 'Test Coverage (pytest-cov)',
    summary: 'Measure which lines your tests execute, read the "Missing" column, and use coverage as a guide — not a goal.',
    kind: 'tool',
    difficulty: 'advanced',
    estimatedMinutes: 20,
    prerequisites: ['pytest-basics'],
    related: ['github-actions-ci', 'testing-with-dependency-overrides'],
    keywords: ['coverage', 'pytest-cov', '--cov', 'term-missing', 'html report', 'fail-under', 'branch coverage'],
    learningObjectives: [
      'Run pytest with coverage and read the report',
      'Interpret uncovered lines (and why overridden code shows as missing)',
      'Fail CI below a threshold with --cov-fail-under',
    ],
    what:
      '**Code coverage** is the percentage of your code lines that were executed while the tests ran. **pytest-cov** (`pip install pytest-cov`) is a pytest plugin built on `coverage.py`: `pytest --cov=app --cov-report=term-missing` prints, per file, the number of statements, how many were missed, the percentage, and the exact **missing line numbers**.',
    why:
      'Coverage shows code that **no test touches at all** — often error branches and edge cases where bugs hide. It is a quick map of where to write the next tests, and a CI gate can stop coverage from silently dropping.',
    how:
      '1. Install `pytest-cov`.\n2. Run `pytest --cov=app --cov-report=term-missing` (or `--cov-report=html` to get a browsable `htmlcov/index.html` with uncovered lines highlighted).\n3. coverage.py traces execution while tests run and records which lines ran.\n4. Read the "Missing" column, decide whether those lines deserve tests.\n5. In CI: `--cov-fail-under=90` makes the run fail if total coverage is below 90%. `--cov-branch` also measures if/else branches.',
    when:
      'Locally while writing tests, and in CI on every pull request.',
    whenNot:
      'Do not treat 100% as the goal. A line that ran is not necessarily *checked* by an assert. Tests written only to raise the number (no meaningful asserts) add maintenance cost and false confidence.',
    where:
      'CI pipelines (GitHub Actions + Codecov/Coveralls badges), pull-request reports showing coverage of changed lines.',
    analogy:
      'A map of a museum showing which rooms the security guard walked through. Rooms never visited are definitely unchecked; rooms visited might still have been checked carelessly.',
    explanation: [
      {
        heading: 'Reading our report',
        body: 'Total coverage is 97%. The only missing lines are 17–21 in `app/database.py` — the real `get_db` body. That is **expected**: every test overrides `get_db` with the test session, so the real one never runs. Options: accept it, add a small test of `get_db` itself, or mark it `# pragma: no cover`.',
      },
      {
        heading: 'Configuration in pyproject.toml',
        body: '```toml\n[tool.coverage.run]\nsource = ["app"]\nbranch = true\n\n[tool.coverage.report]\nshow_missing = true\nfail_under = 90\nexclude_also = ["if __name__ == .__main__.:"]\n```',
      },
    ],
    examples: [
      {
        id: 'coverage-run',
        title: 'Coverage report for the Todo API',
        language: 'bash',
        code: `pip install pytest-cov
pytest --cov=app --cov-report=term-missing -q`,
        output: `.........................                                                [100%]
================================ tests coverage ================================
_______________ coverage: platform linux, python 3.13.18-final-0 _______________

Name              Stmts   Miss  Cover   Missing
-----------------------------------------------
app/__init__.py       0      0   100%
app/auth.py          22      0   100%
app/config.py        12      0   100%
app/database.py      13      4    69%   17-21
app/logic.py          6      0   100%
app/main.py          55      0   100%
app/models.py         8      0   100%
app/weather.py        7      0   100%
-----------------------------------------------
TOTAL               123      4    97%
25 passed in 1.05s`,
        outputNote: 'Real output with pytest-cov 7.1 / coverage 7.18 (25 tests, before test_settings.py was added). Timing will differ.',
      },
      {
        id: 'coverage-ci',
        title: 'Coverage gate and HTML report',
        language: 'bash',
        code: `# Fail the run if total coverage drops below 90 %
pytest --cov=app --cov-branch --cov-fail-under=90

# Browsable report: open htmlcov/index.html
pytest --cov=app --cov-report=html`,
        outputNote: 'Commands shown for reference; output depends on your project.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Chasing 100% with assert-free tests.',
        why: 'Lines run but nothing is verified; false confidence.',
        fix: 'Write meaningful asserts; use coverage to find untested behaviour.',
      },
      {
        mistake: 'Forgetting `--cov=app` (measuring nothing or the whole venv).',
        why: 'The report is empty or full of library code.',
        fix: 'Point --cov at your package, or set `source` in config.',
      },
    ],
    bestPractices: [
      'Use term-missing locally and an HTML report for deep dives.',
      'Set a realistic fail-under threshold in CI and raise it over time.',
      'Enable branch coverage to see untested if/else paths.',
      'Look at coverage of changed lines in pull requests.',
    ],
    realWorld:
      'A team sets `--cov-fail-under=85` in GitHub Actions. A pull request adding a new payment-refund endpoint without tests drops coverage to 83% and fails CI, prompting tests for the refund edge cases before merging.',
    quiz: [
      {
        question: 'What does "Missing 17-21" mean in a coverage report?',
        options: ['Lines 17–21 have syntax errors', 'Lines 17–21 never executed during the test run', 'Lines 17–21 were deleted', 'Tests 17–21 failed'],
        answer: 1,
        explanation: 'Missing = not executed.',
      },
      {
        question: 'Why is the real get_db uncovered in our suite?',
        options: ['It is broken', 'Every test overrides it with a test session', 'Coverage ignores generators', 'It is async'],
        answer: 1,
        explanation: 'Overridden dependencies never run.',
      },
      {
        question: 'Does 100% line coverage mean the code is bug-free?',
        options: ['Yes', 'No — executed lines are not necessarily verified by assertions', 'Only with branch coverage', 'Only for unit tests'],
        answer: 1,
        explanation: 'Coverage measures execution, not correctness.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'test-environments',
    moduleId: 'm15',
    groupId: 'm15-quality',
    title: 'Test Environments (settings override, .env.test)',
    summary: 'Run tests with their own settings — test database, test secrets — via environment variables, a .env.test file, monkeypatch, or a get_settings override.',
    kind: 'practice',
    difficulty: 'advanced',
    estimatedMinutes: 25,
    prerequisites: ['configuration-management', 'python-environment-variables', 'pytest-fixtures'],
    related: ['testing-with-dependency-overrides', 'testing-database-operations', 'github-actions-ci'],
    keywords: ['test environment', '.env.test', 'pydantic-settings', 'get_settings', 'lru_cache', 'monkeypatch.setenv', 'ENVIRONMENT=test', '_env_file'],
    learningObjectives: [
      'Keep test configuration separate from development and production',
      'Load a .env.test file with pydantic-settings',
      'Change settings in a single test with monkeypatch + cache_clear or a dependency override',
      'Set environment variables before the app is imported',
    ],
    what:
      'A **test environment** is the configuration your app uses while tests run: a throw-away database, fake API URLs, a test secret key, `ENVIRONMENT=test`. With **pydantic-settings**, settings come from environment variables and `.env` files, so tests can supply their own values without changing code.',
    why:
      'Tests must never use production credentials or databases, must not depend on whatever happens to be in a developer\'s `.env`, and must behave the same on every laptop and in CI. Explicit test settings make runs safe and reproducible.',
    how:
      'Four tools, from broad to narrow:\n1. **Environment variables set before import** (top of `conftest.py`): the app and its engine are created with test values. In CI, set them in the workflow file.\n2. **A `.env.test` file**: `Settings(_env_file=".env.test")` loads it (real environment variables still take priority over the file).\n3. **monkeypatch.setenv** in one test + `get_settings.cache_clear()` because `get_settings` is wrapped in `@lru_cache`.\n4. **`app.dependency_overrides[get_settings]`**: endpoints receive a custom Settings object — simplest for per-test variations.',
    when:
      'Every project with configuration. Combine: env vars/.env.test for the baseline, overrides for special cases.',
    whenNot:
      'Do not scatter `if settings.environment == "test":` branches through app code — tests should exercise the same code paths as production, with different values.',
    where:
      'tests/conftest.py (env vars), `.env.test`, tests/test_settings.py, tests/test_health.py of the Todo API; CI workflow `env:` sections.',
    analogy:
      'A flight simulator uses the same cockpit (code) but a different airport and weather file (configuration) — never real passengers.',
    explanation: [
      {
        heading: 'Order of precedence in pydantic-settings',
        body: 'From highest to lowest: values passed to `Settings(...)` directly → environment variables → the dotenv file → field defaults. That is why env vars set in conftest win over `.env.test`, and why `Settings(environment="staging")` wins over everything.',
      },
      {
        heading: 'Why the import order matters',
        body: '`app/database.py` creates its engine **at import time** from `get_settings().database_url`. If the environment variable is set after `app.main` was imported, the engine already points at `./app.db`. That is why conftest sets `os.environ[...]` *before* `from app.main import app`.',
      },
      {
        heading: 'In CI',
        body: '```yaml\n- name: Run tests\n  env:\n    ENVIRONMENT: test\n    DATABASE_URL: sqlite://\n    SECRET_KEY: ci-only-secret-key-at-least-32-bytes\n  run: pytest --cov=app\n```\n(See m16 for full GitHub Actions workflows.)',
      },
    ],
    examples: [
      {
        id: 'test-env-config',
        title: 'Settings with pydantic-settings and a cached getter',
        language: 'python',
        filename: 'app/config.py',
        code: `from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "Todo API"
    environment: str = "development"
    database_url: str = "sqlite:///./app.db"
    secret_key: str = "change-me"
    weather_api_url: str = "https://api.weather.example.com"


@lru_cache
def get_settings() -> Settings:
    return Settings()`,
        lineByLine: [
          { lines: '7', text: 'Read `.env` by default; ignore unknown variables.' },
          { lines: '9-13', text: 'Each field can be set by an env var of the same name (case-insensitive), e.g. DATABASE_URL.' },
          { lines: '16-18', text: '`@lru_cache` builds Settings once — fast, but tests that change env vars must call `cache_clear()`.' },
        ],
      },
      {
        id: 'test-env-file',
        title: '.env.test',
        language: 'ini',
        filename: '.env.test',
        code: `ENVIRONMENT=test
DATABASE_URL=sqlite://
SECRET_KEY=test-secret-key-that-is-at-least-32-bytes`,
        lineByLine: [
          { lines: '1-3', text: 'Test-only values: in-memory DB and a throw-away secret. Safe to commit (contains no real secrets).' },
        ],
      },
      {
        id: 'test-env-tests',
        title: 'Loading .env.test and changing env vars in a test',
        language: 'python',
        filename: 'tests/test_settings.py',
        code: `from app.config import Settings, get_settings


def test_env_test_file_is_loaded():
    settings = Settings(_env_file=".env.test")
    assert settings.environment == "test"
    assert settings.database_url == "sqlite://"


def test_monkeypatch_env_var(monkeypatch):
    monkeypatch.setenv("ENVIRONMENT", "ci")
    get_settings.cache_clear()  # lru_cache would otherwise return the old object
    try:
        assert get_settings().environment == "ci"
    finally:
        get_settings.cache_clear()`,
        lineByLine: [
          { lines: '5', text: '`_env_file=` tells pydantic-settings which dotenv file to read for this instance.' },
          { lines: '11', text: 'Set an env var for this test only; monkeypatch restores it afterwards.' },
          { lines: '12-16', text: 'Clear the cache before and after, so this test sees the new value and later tests do not see it.' },
        ],
        run: 'pytest tests/test_settings.py -v',
        output: `collecting ... collected 2 items

tests/test_settings.py::test_env_test_file_is_loaded PASSED              [ 50%]
tests/test_settings.py::test_monkeypatch_env_var PASSED                  [100%]

============================== 2 passed in 0.10s ===============================`,
        outputNote: 'Real output, run in a copy of the project without conftest\'s environment variables (so the values really came from .env.test). Header trimmed.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Setting env vars after importing the app.',
        why: 'Module-level objects (engine, settings) were already built with the old values.',
        fix: 'Set them at the very top of conftest.py, or override dependencies instead.',
      },
      {
        mistake: 'Changing env vars without clearing the lru_cache.',
        why: '`get_settings()` keeps returning the cached object.',
        fix: '`get_settings.cache_clear()` (before and after), or override get_settings.',
      },
      {
        mistake: 'Tests reading the developer\'s real `.env`.',
        why: 'Results differ per machine and may hit real services.',
        fix: 'Provide explicit test values (env vars in conftest/CI, `.env.test`).',
      },
    ],
    bestPractices: [
      'Never use production credentials in tests.',
      'Make test configuration explicit and committed (.env.test with fake values).',
      'Prefer dependency overrides for per-test changes.',
      'Mirror the same variables in CI.',
    ],
    realWorld:
      'A team\'s conftest sets `ENVIRONMENT=test`, an in-memory database URL and a dummy Stripe key; CI uses the same values in its workflow. A test overriding `get_settings` checks that the `/docs` page is disabled when `environment="production"`.',
    quiz: [
      {
        question: 'Why must conftest set environment variables before `from app.main import app`?',
        options: ['pytest requires it', 'The app builds settings and the DB engine at import time', 'Env vars cannot change later', 'For coverage'],
        answer: 1,
        explanation: 'Import-time objects capture the values present at import.',
      },
      {
        question: 'Which wins in pydantic-settings: an environment variable or the .env file value?',
        options: ['The .env file', 'The environment variable', 'Whichever is shorter', 'The field default'],
        answer: 1,
        explanation: 'Init args > env vars > dotenv > defaults.',
      },
      {
        question: 'Your test sets ENVIRONMENT=ci with monkeypatch but get_settings() still returns "test". Why?',
        options: ['monkeypatch is broken', '@lru_cache returns the cached Settings; call cache_clear()', 'Env vars are read-only', 'pydantic-settings ignores ENVIRONMENT'],
        answer: 1,
        explanation: 'Clear the cache or override the dependency.',
      },
    ],
  },
];
