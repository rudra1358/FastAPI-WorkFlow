import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'configuration-management',
    moduleId: 'm07',
    groupId: 'm07-config',
    title: 'Configuration Management (pydantic-settings)',
    summary: 'Load settings like database URLs and secret keys from environment variables into a validated, typed Settings object — cached with lru_cache and injected with Depends.',
    kind: 'tool',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['python-environment-variables', 'pydantic-basemodel', 'core-folder'],
    related: ['environment-files', 'application-factory', 'pydantic-model-config', 'dependency-overrides'],
    keywords: ['settings', 'configuration', 'BaseSettings', 'pydantic-settings', 'SettingsConfigDict', 'lru_cache', 'get_settings', 'SecretStr', '12-factor'],
    learningObjectives: [
      'Define a Settings class with pydantic-settings',
      'Explain where values come from and in which priority',
      'Cache settings with lru_cache and inject them with Depends(get_settings)',
      'Protect secrets with SecretStr',
    ],
    what:
      '**Configuration** is every value that changes between environments (your laptop, CI, staging, production) but not between requests: database URL, secret keys, debug flag, allowed CORS origins, external API keys. **pydantic-settings** provides `BaseSettings` — a Pydantic model that fills its fields from **environment variables** and `.env` files, and validates them.',
    why: '- **Never hard-code secrets** — code is shared, copied and committed; secrets must not be.\n- **Same code, different environments** — production uses PostgreSQL, tests use SQLite; only configuration changes (the "12-factor app" principle).\n- **Fail fast** — a missing or malformed setting stops the app at startup with a clear error, instead of crashing on the first request that needs it.\n- **Typed** — `settings.debug` is a real `bool`, `access_token_minutes` a real `int`.',
    how:
      '1. `pip install pydantic-settings` (included in `fastapi[standard]`).\n2. `class Settings(BaseSettings)` with typed fields and defaults; fields without defaults are required.\n3. When `Settings()` is created, each field is looked up (highest priority first): **arguments passed to `Settings(...)`** → **environment variables** (case-insensitive, `database_url` ← `DATABASE_URL`) → **`.env` file(s)** → **field default**.\n4. Values are validated like any Pydantic model (`"true"` → True, `"60"` → 60, JSON lists for `list[str]`).\n5. A function `get_settings()` decorated with `@lru_cache` creates `Settings()` once and returns the same object afterwards.\n6. Endpoints/dependencies receive it with `Depends(get_settings)` — which also lets tests override it.',
    when: 'In every project, from the first secret or environment-specific value.',
    whenNot: 'Values that are not environment-specific (e.g. business constants like "max 4 guests per room") belong in code, not in config.',
    where: '`app/core/config.py` in the shop project and in the FastAPI full-stack template; FastAPI’s official "Settings and Environment Variables" docs use exactly this `lru_cache` + `Depends` pattern.',
    analogy: 'Settings are like the control panel of a washing machine. The machine (your code) is identical in every home; each home sets the temperature and program (configuration) for its own needs.',
    explanation: [
      {
        heading: 'Why lru_cache?',
        body: '`Settings()` reads the environment and parses `.env` from disk — not something you want on every request. `@lru_cache` on `get_settings()` remembers the first result, so every later call returns the **same object** instantly. It also gives you one consistent configuration for the whole process.',
      },
      {
        heading: 'Why Depends(get_settings) instead of a global?',
        body: 'You *can* do `settings = get_settings()` at module level (the shop’s `db/session.py` does this because the engine must exist at import time). For endpoints, `SettingsDep = Annotated[Settings, Depends(get_settings)]` is better: tests can use `app.dependency_overrides[get_settings] = lambda: Settings(...)` to swap configuration without touching environment variables (Module 8).',
      },
      {
        heading: 'Secrets: SecretStr',
        body: 'Type secret fields as `SecretStr`. Printing or logging the settings shows `**********`; you get the real value only by calling `.get_secret_value()`. This prevents accidental leaks into logs and error pages.',
      },
      {
        heading: 'Useful SettingsConfigDict options',
        body: '- `env_file=".env"` (or a tuple of files)\n- `env_prefix="APP_"` — read only `APP_*` variables\n- `case_sensitive=False` (default)\n- `env_nested_delimiter="__"` — fill nested models from `DB__HOST`\n- `extra="ignore"` — ignore unrelated variables in .env',
      },
    ],
    examples: [
      {
        id: 'settings-demo',
        title: 'Typed settings with validation, secrets and caching',
        language: 'python',
        filename: 'config.py',
        description: 'The Settings class and a cached getter (the print shows when the environment is actually read).',
        code: `from functools import lru_cache

from pydantic import Field, PostgresDsn, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "Shop API"
    debug: bool = False
    database_url: PostgresDsn
    secret_key: SecretStr
    access_token_minutes: int = Field(default=30, gt=0)
    allowed_origins: list[str] = ["http://localhost:3000"]


@lru_cache
def get_settings() -> Settings:
    print("  (reading settings from environment / .env)")
    return Settings()`,
        lineByLine: [
          { lines: '8', text: 'Also read a `.env` file in the current directory; ignore unknown keys in it.' },
          { lines: '10-11', text: 'Optional settings with defaults.' },
          { lines: '12', text: 'Required, and must be a valid PostgreSQL URL.' },
          { lines: '13', text: 'Required secret, hidden when printed.' },
          { lines: '14', text: 'Constraints work as in any Pydantic model.' },
          { lines: '15', text: 'Lists are read from JSON in the environment.' },
          { lines: '18-21', text: 'Cached getter: Settings() runs only once per process.' },
        ],
      },
      {
        id: 'settings-usage',
        title: 'Using the settings',
        language: 'python',
        filename: 'demo_config.py',
        description: 'With this .env next to the script:\n\nDEBUG=true · DATABASE_URL=postgresql://shop:shop@localhost:5432/shop · SECRET_KEY=super-secret-dev-key · ALLOWED_ORIGINS=["http://localhost:3000","http://localhost:5173"]',
        code: `import os

from config import Settings, get_settings

s = get_settings()
print(s.app_name, s.debug, s.access_token_minutes)
print(s.database_url)
print(s.secret_key)                       # hidden when printed
print(s.secret_key.get_secret_value())    # the real value, only when you ask
print(s.allowed_origins)
print(get_settings() is s)                # cached: same object, .env read only once

# Real environment variables win over the .env file
os.environ["APP_NAME"] = "Shop API (staging)"
os.environ["ACCESS_TOKEN_MINUTES"] = "60"
print(Settings().app_name, Settings().access_token_minutes)

# Invalid configuration fails at startup, not in the middle of a request
os.environ["ACCESS_TOKEN_MINUTES"] = "-5"
os.environ["DATABASE_URL"] = "mysql://oops"
try:
    Settings()
except Exception as e:
    print(type(e).__name__)
    for err in e.errors():
        print(" ", err["loc"], err["msg"])`,
        lineByLine: [
          { lines: '5-10', text: 'Values from .env, converted: "true" → True, JSON text → list.' },
          { lines: '8-9', text: 'SecretStr hides the value unless you explicitly ask for it.' },
          { lines: '11', text: 'The second call returns the cached object — the "reading settings" line printed only once.' },
          { lines: '14-16', text: 'Environment variables override .env values.' },
          { lines: '19-26', text: 'Bad config raises a ValidationError listing every problem.' },
        ],
        output: `  (reading settings from environment / .env)
Shop API True 30
postgresql://shop:shop@localhost:5432/shop
**********
super-secret-dev-key
['http://localhost:3000', 'http://localhost:5173']
True
Shop API (staging) 60
ValidationError
  ('database_url',) URL scheme should be 'postgres', 'postgresql', 'postgresql+asyncpg', 'postgresql+pg8000', 'postgresql+psycopg', 'postgresql+psycopg2', 'postgresql+psycopg2cffi', 'postgresql+py-postgresql' or 'postgresql+pygresql'
  ('access_token_minutes',) Input should be greater than 0`,
        outputNote: 'Real output with pydantic-settings 2.16.',
      },
      {
        id: 'settings-in-endpoint',
        title: 'Injecting settings into endpoints',
        language: 'python',
        filename: 'app/dependencies.py (excerpt) + app/routers/health.py',
        description: 'The shop project defines an Annotated alias once and uses it anywhere.',
        code: `from typing import Annotated

from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings

SettingsDep = Annotated[Settings, Depends(get_settings)]

router = APIRouter(tags=["health"])


@router.get("/health")
def health(settings: SettingsDep):
    return {"status": "ok", "app": settings.app_name, "environment": settings.environment}`,
        output: `{'status': 'ok', 'app': 'Shop API (local)', 'environment': 'development'}`,
        outputNote: 'APP_NAME="Shop API (local)" came from the shop project’s .env file.',
      },
    ],
    commonMistakes: [
      { mistake: '`from pydantic import BaseSettings`', why: 'Removed in Pydantic v2 — it moved to a separate package.', fix: '`pip install pydantic-settings`; `from pydantic_settings import BaseSettings`.' },
      { mistake: 'Calling `Settings()` inside every request.', why: 'Re-reads files and the environment each time; slow and inconsistent.', fix: 'Use the cached `get_settings()`.' },
      { mistake: 'Giving secrets real-looking defaults in code (`secret_key: str = "abc123"`).', why: 'Production may silently run with the default secret.', fix: 'No default for secrets → the app refuses to start without them.' },
      { mistake: 'Changing env vars in tests and wondering why nothing changes.', why: '`get_settings()` is cached.', fix: 'Call `get_settings.cache_clear()`, or better, override the dependency.' },
    ],
    bestPractices: [
      'One Settings class in `core/config.py`; access it via `get_settings()`.',
      'Required (no default) for anything secret or environment-specific.',
      'Use `SecretStr` for secrets and specific types (`PostgresDsn`, `HttpUrl`, `int` with bounds) for validation.',
      'In production, inject real environment variables (Docker/Kubernetes/cloud secrets), not a .env file baked into the image.',
    ],
    realWorld: 'A SaaS backend runs the same Docker image in staging and production. Kubernetes injects `DATABASE_URL`, `SECRET_KEY` and `STRIPE_API_KEY` as environment variables; a missing `STRIPE_API_KEY` in a new region made the pod fail at startup with a clear ValidationError rather than failing the first customer payment.',
    quiz: [
      { question: 'Which source wins if DEBUG is set both in .env and as a real environment variable?', options: ['.env', 'The environment variable', 'The default in code', 'Whichever is True'], answer: 1, explanation: 'Real environment variables have higher priority than .env files.' },
      { question: 'Why decorate get_settings() with @lru_cache?', options: ['To make it async', 'So Settings is created once and reused', 'To hide secrets', 'Required by FastAPI'], answer: 1, explanation: 'Caching avoids re-reading the environment and gives one consistent object.' },
      { question: 'What does printing a SecretStr show?', options: ['The secret', '**********', 'None', 'An error'], answer: 1, explanation: 'Use .get_secret_value() to read the real value.' },
      { question: 'A required setting (no default) is missing. When do you find out?', options: ['When the first request uses it', 'When Settings() is created — typically at startup', 'Never', 'Only in production'], answer: 1, explanation: 'Validation runs when the Settings object is created.' },
    ],
    legacyNote: 'In Pydantic v1, `BaseSettings` lived in `pydantic` and used an inner `class Config: env_file = ".env"`. In v2 use the `pydantic-settings` package and `model_config = SettingsConfigDict(env_file=".env")`.',
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'environment-files',
    moduleId: 'm07',
    groupId: 'm07-config',
    title: 'Environment Files (.env)',
    summary: 'A .env file stores local configuration as KEY=value lines; commit a .env.example template, never the real .env.',
    kind: 'practice',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['configuration-management'],
    related: ['python-environment-variables', 'docker-compose', 'application-entry-point'],
    keywords: ['.env', 'dotenv', '.env.example', 'gitignore', 'env_prefix', 'multiple env files', 'python-dotenv'],
    learningObjectives: [
      'Write a correct .env file',
      'Use .env.example and .gitignore properly',
      'Load multiple env files and use prefixes',
    ],
    what: 'A **.env file** ("dot-env") is a plain text file of `KEY=value` lines placed in the project root. pydantic-settings (using the `python-dotenv` format) reads it and treats its entries like environment variables with **lower** priority than real ones.',
    why: 'Setting ten environment variables by hand every time you open a terminal is tedious. A .env file gives each developer a local configuration that is loaded automatically — while real deployments keep using real environment variables.',
    how:
      '1. Create `.env` in the project root (where you run the app).\n2. Add `.env` to `.gitignore` — it contains secrets.\n3. Commit `.env.example` with the same keys and dummy values, so teammates know what to set.\n4. Point the settings at it: `SettingsConfigDict(env_file=".env")`.\n5. Optional: several files `env_file=(".env", ".env.prod")` — later files override earlier ones; `env_prefix="APP_"` to namespace variables.\n6. Real environment variables always override values from files.',
    when: 'Local development and simple single-server deployments. Docker Compose can also read .env files (`env_file:` in compose).',
    whenNot: 'Do not bake `.env` into Docker images or commit it. In the cloud, use the platform’s secret manager / environment variables.',
    where: 'Every project root; also read by Docker Compose, VS Code’s Python extension and many other tools.',
    explanation: [
      {
        heading: 'Syntax rules',
        body: '- One `KEY=value` per line, no spaces around `=`.\n- Quotes are optional; use them for values with spaces: `APP_NAME="Shop API"`.\n- `# comments` are allowed.\n- Lists/dicts for pydantic-settings are written as JSON: `ALLOWED_ORIGINS=["http://a","http://b"]`.\n- Booleans: `true/false`, `1/0`, `yes/no`, `on/off` all work.',
      },
      {
        heading: 'Where is .env looked up?',
        body: 'A relative `env_file=".env"` is resolved from the **current working directory** — the folder you start the server in, not the folder of config.py. Run commands from the project root, or build an absolute path: `Path(__file__).resolve().parents[2] / ".env"`.',
      },
    ],
    examples: [
      {
        id: 'env-files-shop',
        title: 'The shop project’s .env.example and .gitignore',
        language: 'ini',
        filename: '.env.example',
        description: 'Committed to Git. Each developer copies it to `.env` (which is ignored) and fills in real values.',
        code: `# Copy to .env and fill in real values. Never commit .env!
APP_NAME="Shop API"
ENVIRONMENT=development
DEBUG=true
DATABASE_URL=sqlite:///./shop.db
API_KEY=change-me

# --- .gitignore (separate file) ---
# .env
# __pycache__/
# .venv/`,
        run: 'cp .env.example .env   # then edit .env',
      },
      {
        id: 'env-files-multiple',
        title: 'Multiple files, a prefix and precedence',
        language: 'python',
        filename: 'env_demo.py',
        description: 'With `.env` containing APP_DEBUG=true, APP_DATABASE_URL=sqlite:///./dev.db, APP_LOG_LEVEL=DEBUG and `.env.prod` containing APP_DEBUG=false, APP_DATABASE_URL=postgresql://shop@db/shop.',
        code: `import os

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="APP_",                 # only read variables starting with APP_
        env_file=(".env", ".env.prod"),    # later files override earlier ones
        extra="ignore",
    )

    debug: bool = False
    database_url: str = "sqlite:///./local.db"
    log_level: str = "INFO"


print(Settings().model_dump())

os.environ["APP_LOG_LEVEL"] = "WARNING"     # a real environment variable...
print(Settings().model_dump())              # ...beats both .env files

print(Settings(_env_file=".env").model_dump())  # choose the file at runtime`,
        lineByLine: [
          { lines: '8', text: 'Field `debug` is read from APP_DEBUG, etc.' },
          { lines: '9', text: '.env.prod values override .env values.' },
          { lines: '18', text: 'debug and database_url come from .env.prod; log_level only exists in .env.' },
          { lines: '20-21', text: 'The real environment variable wins.' },
          { lines: '23', text: '`_env_file=` picks the file(s) when creating the object (handy for scripts/tests).' },
        ],
        output: `{'debug': False, 'database_url': 'postgresql://shop@db/shop', 'log_level': 'DEBUG'}
{'debug': False, 'database_url': 'postgresql://shop@db/shop', 'log_level': 'WARNING'}
{'debug': True, 'database_url': 'sqlite:///./dev.db', 'log_level': 'WARNING'}`,
      },
    ],
    commonMistakes: [
      { mistake: 'Committing .env.', why: 'Secrets end up in Git history permanently (removing the file later does not remove it from history).', fix: 'Add to .gitignore from day one; rotate any leaked secret immediately.' },
      { mistake: 'Spaces around `=` (`DEBUG = true`).', why: 'Some parsers include the spaces in the key or value.', fix: 'Write `DEBUG=true`.' },
      { mistake: 'Starting the app from another folder and the .env "is ignored".', why: 'The relative path is resolved from the current working directory.', fix: 'Run from the project root, or use an absolute path.' },
    ],
    bestPractices: [
      'Keep .env.example complete and up to date — it is documentation.',
      'Use one prefix per app when several apps share an environment.',
      'Do not rely on .env in production containers; use real env vars/secrets.',
    ],
    realWorld: 'New developers clone the repo, run `cp .env.example .env`, paste a test Stripe key, and `fastapi dev` works. Production on the cloud never sees a .env file — values come from the secret manager.',
    quiz: [
      { question: 'Which file is committed to Git?', options: ['.env', '.env.example', 'both', 'neither'], answer: 1, explanation: '.env.example documents keys with dummy values.' },
      { question: 'With env_file=(".env", ".env.prod"), a key in both files takes its value from…', options: ['.env', '.env.prod', 'the default', 'error'], answer: 1, explanation: 'Later files override earlier ones.' },
      { question: 'How do you write a list setting in .env for pydantic-settings?', options: ['ORIGINS=a,b', 'ORIGINS=["a","b"]', 'ORIGINS=a b', 'ORIGINS[]=a'], answer: 1, explanation: 'Complex types are parsed from JSON.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'application-entry-point',
    moduleId: 'm07',
    groupId: 'm07-config',
    title: 'The Application Entry Point (main.py)',
    summary: 'main.py is where the app object is created and assembled — the import string (app.main:app) that FastAPI CLI, Uvicorn and Docker use to start it.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['project-structure', 'run-dev-server'],
    related: ['application-factory', 'uvicorn', 'lifespan-events', 'production-servers'],
    keywords: ['entry point', 'main.py', 'import string', 'app.main:app', 'fastapi run', 'uvicorn', '[tool.fastapi] entrypoint', '__main__'],
    learningObjectives: [
      'Explain what an entry point is and what belongs in main.py',
      'Start the app with fastapi dev/run and uvicorn',
      'Configure the entrypoint in pyproject.toml',
    ],
    what: 'The **entry point** is the module where the ASGI server finds your application object. In a structured project it is `app/main.py`, and the server refers to it with an **import string**: `app.main:app` (module path `app.main`, variable `app`).',
    why: 'Every way of running the app — `fastapi dev`, `fastapi run`, `uvicorn`, Gunicorn, Docker `CMD`, cloud platforms — needs to know exactly one place to load the app from. Keeping that place small (just assembly) makes startup predictable.',
    how:
      '`main.py` should only:\n1. Import routers and core pieces.\n2. Define the lifespan (startup/shutdown work — Module 14).\n3. Build the app (ideally via `create_app()`), add middleware, include routers.\n4. Expose `app = create_app()` at module level so servers can import it.\n\nStarting the app:\n- `fastapi dev app/main.py` — development, auto-reload.\n- `fastapi run app/main.py` — production mode (no reload, listens on 0.0.0.0).\n- `uvicorn app.main:app --reload` — Uvicorn directly.\n- With `[tool.fastapi] entrypoint = "app.main:app"` in `pyproject.toml`, plain `fastapi dev` / `fastapi run` need no path.',
    when: 'Every project has exactly one entry point per application.',
    whenNot: 'Do not put endpoints, models or settings classes in main.py once the project is structured.',
    where: '`app/main.py`; Docker: `CMD ["fastapi", "run", "app/main.py", "--port", "80"]`.',
    explanation: [
      {
        heading: 'What about `if __name__ == "__main__": uvicorn.run(...)`?',
        body: 'You may see:\n\n```python\nif __name__ == "__main__":\n    import uvicorn\n    uvicorn.run("app.main:app", reload=True)\n```\n\nIt lets you start with `python -m app.main` (useful for debuggers). It is optional; the FastAPI CLI is the recommended way today.',
      },
      {
        heading: 'Auto-discovery',
        body: 'Without a path, `fastapi dev` looks for `main.py`, `app.py`, `api.py`, `app/main.py`, `app/app.py`… in that kind of order, and then for a FastAPI object inside. When it had to guess, it suggests pinning `[tool.fastapi] entrypoint` in pyproject.toml — do that so everybody runs the same thing.',
      },
    ],
    examples: [
      {
        id: 'shop-main',
        title: 'app/main.py of the shop project',
        language: 'python',
        filename: 'app/main.py',
        description: 'Only assembly: lifespan, factory, routers. The last line is what servers import.',
        code: `from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.core.config import Settings, get_settings
from app.db.base import Base
from app.db.session import engine
from app.routers import health, items


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)   # dev convenience; use Alembic in production
    yield


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()

    app = FastAPI(title=settings.app_name, debug=settings.debug, lifespan=lifespan)

    if settings is not get_settings():
        # make every Depends(get_settings) inside the app see these settings too
        app.dependency_overrides[get_settings] = lambda: settings

    app.include_router(health.router)
    app.include_router(items.router, prefix=settings.api_prefix)
    return app


app = create_app()`,
        lineByLine: [
          { lines: '8', text: 'Import router modules — main.py is the only file that knows all of them.' },
          { lines: '11-14', text: 'Lifespan: create tables at startup (Alembic replaces this in Module 9).' },
          { lines: '17-29', text: 'The application factory (next topic).' },
          { lines: '32', text: 'The module-level `app` that `app.main:app` refers to.' },
        ],
      },
      {
        id: 'entrypoint-pyproject',
        title: 'Pinning the entry point in pyproject.toml',
        language: 'toml',
        filename: 'pyproject.toml',
        description: 'After this, `fastapi dev` and `fastapi run` work without arguments.',
        code: `[project]
name = "shop"
version = "0.1.0"
requires-python = ">=3.10"
dependencies = ["fastapi[standard]", "sqlalchemy>=2.0", "pydantic-settings"]

[tool.fastapi]
entrypoint = "app.main:app"`,
        run: 'fastapi dev',
        output: ` ⚡️ Starting FastAPI in development mode

 🐍 Using import string: app.main:app

 🌐 Server started at http://127.0.0.1:8000
    Documentation at http://127.0.0.1:8000/docs

  Logs:

INFO:     Will watch for changes in these directories: ['/home/you/shop']
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
INFO:     Started reloader process [28817] using WatchFiles
INFO:     Started server process [28822]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     127.0.0.1:41790 - "GET /health HTTP/1.1" 200 OK`,
        outputNote: 'Real fastapi-cli output (we used another port; path shortened). The last line is our curl to /health.',
      },
    ],
    commonMistakes: [
      { mistake: 'Wrong import string: `uvicorn main:app` when the file is app/main.py.', why: 'Uvicorn cannot import a module named `main` from the project root.', fix: '`uvicorn app.main:app`.' },
      { mistake: 'Heavy work at import time in main.py (loading ML models, connecting to services).', why: 'Slows every import (including tests) and runs in every reload worker.', fix: 'Do it in the lifespan (Module 14).' },
    ],
    bestPractices: [
      'Keep main.py short — assembly only.',
      'Pin the entrypoint in pyproject.toml.',
      'Use `fastapi dev` locally and `fastapi run` (or a production server setup) in containers.',
    ],
    realWorld: 'The Dockerfile of a typical FastAPI service ends with `CMD ["fastapi", "run", "app/main.py", "--port", "80"]` — the same entry point developers use locally with `fastapi dev`.',
    quiz: [
      { question: 'In `app.main:app`, what is the part after the colon?', options: ['The folder', 'The module', 'The variable holding the FastAPI object', 'The port'], answer: 2, explanation: 'module path : variable name.' },
      { question: 'Which command is meant for production?', options: ['fastapi dev', 'fastapi run', 'python main.py', 'pytest'], answer: 1, explanation: 'fastapi run disables reload and binds to 0.0.0.0.' },
      { question: 'What should NOT be in main.py of a structured app?', options: ['include_router calls', 'create_app()', 'SQL queries and endpoint logic', 'The lifespan'], answer: 2, explanation: 'Those live in repositories/services/routers.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'application-factory',
    moduleId: 'm07',
    groupId: 'm07-config',
    title: 'The Application Factory Pattern (create_app)',
    summary: 'A create_app() function builds and returns a fresh, configured FastAPI app — so tests, scripts and production can each create the app they need.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['application-entry-point', 'configuration-management'],
    related: ['dependency-overrides', 'testclient', 'including-routers', 'lifespan-events'],
    keywords: ['application factory', 'create_app', 'factory function', 'uvicorn --factory', 'testing config', 'app.state'],
    learningObjectives: [
      'Write a create_app(settings) function',
      'Create differently configured apps (prod vs test)',
      'Run a factory with uvicorn --factory',
    ],
    what: 'The **application factory** pattern means you never create the app at import time in an uncontrolled way; instead a function — conventionally `create_app()` — creates a new `FastAPI` instance, configures it (title, docs, middleware, routers, dependency overrides) from settings, and returns it.',
    why:
      '- **Tests** can create an app with test settings (SQLite, fake API keys) — and a fresh one per test, with no state leaking between tests.\n- **Different deployments** (public API vs internal admin API) can be built from the same code with different options (e.g. docs disabled in production).\n- **No import-time side effects:** configuration is applied when you call the function, not when Python imports a module.',
    how:
      '1. `def create_app(settings: Settings | None = None) -> FastAPI:`\n2. Use given settings or fall back to `get_settings()`.\n3. Create `FastAPI(...)` with settings (title, debug, `docs_url=None` to hide docs…).\n4. Add middleware, include routers, register exception handlers.\n5. Make dependencies see the same settings (`app.dependency_overrides[get_settings] = lambda: settings`, or store them on `app.state.settings`).\n6. Return the app. In main.py keep `app = create_app()` for servers — or run `uvicorn app.main:create_app --factory`.',
    when: 'Projects with tests and more than one environment — i.e. almost every real project.',
    whenNot: 'Tiny scripts and tutorials: `app = FastAPI()` at module level is fine.',
    where: 'Flask popularised the pattern; many FastAPI codebases use `create_app()`. Uvicorn supports it natively with `--factory`.',
    analogy: 'A car factory can build the same model with different options — city edition, sport edition. You order the configuration; the factory returns a complete car. create_app() is that factory for your API.',
    explanation: [
      {
        heading: 'Factory + dependency override = consistent settings',
        body: 'The shop factory passes settings to `FastAPI(...)`, but endpoints read settings via `Depends(get_settings)`, which is cached from the environment. To make both agree, the factory registers `app.dependency_overrides[get_settings] = lambda: settings` when custom settings were given. The test below proves the health endpoint then reports the test settings.',
      },
      {
        heading: 'Limits to keep in mind',
        body: 'Objects created at import time (like the shop’s SQLAlchemy `engine` in db/session.py) are not rebuilt by the factory. For full isolation, either create such resources in the lifespan / factory, or override the `get_db` dependency in tests (Module 8 & 15).',
      },
    ],
    examples: [
      {
        id: 'factory-two-apps',
        title: 'Two differently configured apps from one factory',
        language: 'python',
        filename: 'factory_demo.py',
        description: 'Production hides the docs; the test app enables debug and a different title. Both are independent objects.',
        code: `from fastapi import APIRouter, FastAPI
from fastapi.testclient import TestClient
from pydantic import BaseModel


class Settings(BaseModel):          # (pydantic-settings in a real project)
    app_name: str = "Shop API"
    debug: bool = False
    enable_docs: bool = True


router = APIRouter()


@router.get("/info")
def info():
    return {"ok": True}


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings()
    app = FastAPI(
        title=settings.app_name,
        debug=settings.debug,
        docs_url="/docs" if settings.enable_docs else None,
    )
    app.state.settings = settings
    app.include_router(router)
    return app


prod = create_app(Settings(enable_docs=False))
test = create_app(Settings(app_name="Shop API (test)", debug=True))

for name, app in [("prod", prod), ("test", test)]:
    client = TestClient(app)
    print(name, app.title, app.debug, "docs:", client.get("/docs").status_code,
          "info:", client.get("/info").json())
print(prod is test)`,
        lineByLine: [
          { lines: '20-29', text: 'The factory: build, configure, include routers, return.' },
          { lines: '24', text: '`docs_url=None` disables Swagger UI.' },
          { lines: '26', text: '`app.state` is a place to keep app-wide objects.' },
          { lines: '32-33', text: 'Two independent apps with different configuration.' },
          { lines: '37-38', text: '/docs returns 404 on prod and 200 on test.' },
        ],
        output: `prod Shop API False docs: 404 info: {'ok': True}
test Shop API (test) True docs: 200 info: {'ok': True}
False`,
      },
      {
        id: 'factory-pytest',
        title: 'Using the shop factory in pytest',
        language: 'python',
        filename: 'tests/test_items.py',
        description: 'Each test builds its own app with test settings. The health endpoint reports the test configuration because the factory overrides get_settings.',
        code: `from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app


def make_client() -> TestClient:
    settings = Settings(app_name="Shop API (test)", environment="test", api_key="test-key")
    return TestClient(create_app(settings))


def test_health_uses_test_settings():
    with make_client() as client:
        assert client.get("/health").json() == {
            "status": "ok", "app": "Shop API (test)", "environment": "test",
        }


def test_create_item_requires_api_key():
    with make_client() as client:
        r = client.post("/api/v1/items/", json={"name": "Ink", "price": 5})
        assert r.status_code == 401
        r = client.post("/api/v1/items/", json={"name": "Ink", "price": 5},
                        headers={"X-API-Key": "test-key"})
        assert r.status_code in (201, 409)`,
        run: 'pytest -v',
        output: `tests/test_items.py::test_health_uses_test_settings PASSED               [ 50%]
tests/test_items.py::test_create_item_requires_api_key PASSED            [100%]
============================== 2 passed in 0.47s ===============================`,
        outputNote: 'Real pytest output (timing will differ).',
      },
      {
        id: 'factory-uvicorn',
        title: 'Running a factory directly with Uvicorn',
        language: 'bash',
        description: 'Uvicorn calls create_app() itself when you pass --factory.',
        code: 'uvicorn app.main:create_app --factory --reload',
        output: `INFO:     Started server process [28911]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)`,
        outputNote: 'Real Uvicorn output from the shop project (we ran it on another port, without --reload). The FastAPI CLI has no --factory flag; it needs a module-level app object.',
      },
    ],
    commonMistakes: [
      { mistake: 'Creating the app at module level AND in the factory with different settings, and testing the wrong one.', why: 'Tests import `app.main.app` (env settings) instead of calling the factory.', fix: 'In tests, always call `create_app(test_settings)`.' },
      { mistake: 'Settings passed to the factory but endpoints still read cached env settings.', why: '`Depends(get_settings)` is independent of the factory argument.', fix: 'Override get_settings in the factory (as the shop does) or read from `request.app.state.settings`.' },
    ],
    bestPractices: [
      'Accept an optional Settings argument; default to get_settings().',
      'Keep `app = create_app()` in main.py so CLI tools keep working.',
      'Create one app per test (or per test module) for isolation.',
    ],
    realWorld: 'A company builds two deployments from one codebase: `create_app(Settings(enable_admin=False))` for the public API and `create_app(Settings(enable_admin=True, enable_docs=True))` for the internal admin API behind the VPN.',
    quiz: [
      { question: 'Main benefit of create_app() for testing?', options: ['Faster JSON', 'Each test can build an app with test configuration', 'It removes the need for TestClient', 'It enables async'], answer: 1, explanation: 'You control configuration per app instance.' },
      { question: 'How do you tell Uvicorn that the target is a factory function?', options: ['--app-factory', '--factory', '--create', 'It detects it automatically'], answer: 1, explanation: '`uvicorn app.main:create_app --factory`.' },
      { question: 'What does `docs_url=None` do?', options: ['Moves docs to /', 'Disables Swagger UI', 'Hides the OpenAPI schema', 'Nothing'], answer: 1, explanation: 'Swagger UI is not served; (openapi_url=None would hide the schema too).' },
    ],
  },
];
