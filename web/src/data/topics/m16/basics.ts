import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'dev-vs-production',
    moduleId: 'm16',
    groupId: 'm16-basics',
    title: 'Development vs Production',
    summary: 'Your laptop is a workshop; production is the shop floor. Learn exactly what changes when real users arrive.',
    kind: 'concept',
    difficulty: 'advanced',
    estimatedMinutes: 15,
    prerequisites: ['run-dev-server', 'localhost-and-ports'],
    related: ['env-vars-in-production', 'production-configuration', 'production-servers', 'environment-separation'],
    keywords: ['production environment', 'dev environment', 'fastapi dev', 'fastapi run', 'reload', 'debug mode'],
    learningObjectives: [
      'Define "environment", "development" and "production"',
      'List the concrete differences between `fastapi dev` and `fastapi run`',
      'Explain why debug features must be off in production',
      'Name the extra pieces production needs (HTTPS, a process manager, logs, backups)',
    ],
    what:
      'An **environment** is a place where your app runs, together with its settings. The two you meet first are:\n\n- **Development (dev)**: your own computer. Only you use it. Things may break, data is fake, and convenience matters most (auto-reload, detailed errors).\n- **Production (prod)**: the real server that real users talk to. It must be **always on, fast, secure and correct**. Data is real and mistakes cost money or trust.\n\nThe *same code* runs in both; what changes is the **configuration** (settings like database address, debug flag, allowed origins) and the **infrastructure** around it (servers, HTTPS, monitoring).',
    why:
      'Habits that are great on a laptop are dangerous in production. Auto-reload watches files and restarts the server (wasted CPU, and a half-written file can crash it). Detailed error pages can leak code and passwords. A SQLite file on a laptop is fine; on a cloud server whose disk is wiped at every redeploy, your data disappears. Knowing the differences up front prevents the classic "it worked on my machine" disasters.',
    how:
      'Side by side:\n\n- **Start command**: dev uses `fastapi dev main.py` (reload on, listens on `127.0.0.1` only). Prod uses `fastapi run main.py` (no reload, listens on `0.0.0.0` so other machines can reach it), often with `--workers`.\n- **Config**: dev reads a local `.env` file; prod gets environment variables from the platform (Render dashboard, Kubernetes secrets, AWS Secrets Manager…).\n- **Database**: dev may use SQLite or a local Postgres in Docker; prod uses a managed PostgreSQL with backups.\n- **Network**: dev is plain `http://localhost:8000`; prod is `https://api.example.com` behind a reverse proxy or load balancer.\n- **Errors**: dev shows tracebacks in your terminal; prod returns a generic 500 to the client and sends the traceback to logs/monitoring.\n- **Docs**: dev keeps `/docs` open; prod may keep it (public API) or hide it (internal API).\n- **Who restarts it after a crash?** dev: you. Prod: Docker, systemd or the cloud platform, automatically.',
    when:
      'Think "production" the moment anyone other than you will use the app, even a few friends testing a portfolio project. Most teams also add a **staging** environment between the two: a copy of production used for a final check (see m17 *Environment separation*).',
    whenNot:
      'Do not try to make your laptop *identical* to production. Keep dev convenient. The goal is that the **code** is the same and only **configuration** differs, which is exactly what environment variables and Docker give you.',
    where:
      'Every real company: a developer runs `fastapi dev` locally, pushes to GitHub, CI tests it, and the platform runs `fastapi run --workers 4` inside a container behind HTTPS.',
    analogy:
      'A restaurant kitchen at home vs. a real restaurant. At home you can taste from the pot and leave the fridge open. In the restaurant there are hygiene rules, fixed opening hours, a fire alarm and a manager watching the numbers. Same recipes, very different rules.',
    explanation: [
      {
        heading: 'The "twelve-factor" idea in one sentence',
        body: 'The widely used *Twelve-Factor App* guidelines say: keep **one codebase**, put **config in the environment**, treat databases and caches as **attached resources** (just a URL), keep processes **stateless**, and make **dev and prod as similar as practical**. Most of this module is applying those rules to FastAPI.',
      },
      {
        heading: 'Production checklist (preview of this module)',
        body: '- Config and secrets from environment variables, never hard-coded\n- A production server command (`fastapi run`, workers)\n- Packaged in a Docker image so it runs the same everywhere\n- HTTPS + a domain, usually through a reverse proxy or the platform\n- Automatic tests on every push (CI) and repeatable deploys (CD)\n- Structured logs, metrics, health checks and alerts\n- Database backups you have actually restored once\n- Security hardening: CORS, rate limits, security headers, updated dependencies',
      },
    ],
    examples: [
      {
        id: 'dev-vs-prod-commands',
        title: 'The two start commands',
        language: 'bash',
        description: 'Same file, two very different modes. `fastapi run` was executed for real to capture the banner below.',
        code: `# Development: auto-reload, only reachable from this computer
fastapi dev main.py

# Production: no reload, listens on all network interfaces, 2 worker processes
fastapi run main.py --port 8000 --workers 2`,
        output: ` ⚡️ Starting FastAPI in production mode

 🐍 Using import string: main:app

 🌐 Server started at http://0.0.0.0:8103
    Documentation at http://0.0.0.0:8103/docs

  Logs:

INFO:     Uvicorn running on http://0.0.0.0:8103 (Press CTRL+C to quit)
INFO:     Started parent process [9993]
INFO:     Started server process [9995]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Started server process [9996]
INFO:     Waiting for application startup.
INFO:     Application startup complete.`,
        outputNote: 'Real output of `fastapi run main.py --port 8103 --workers 2` (FastAPI CLI 0.0.34). Process ids differ on every run.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Deploying with `fastapi dev` or `uvicorn --reload`.',
        why: 'Reload mode watches files, uses extra CPU, runs a single process and is not designed for real traffic.',
        fix: 'Use `fastapi run` (or `uvicorn main:app --host 0.0.0.0 --workers N`) in production.',
      },
      {
        mistake: 'Using SQLite on a cloud platform with an ephemeral (temporary) disk.',
        why: 'Many platforms wipe the container’s file system at every deploy or restart, so the database file vanishes.',
        fix: 'Use a managed PostgreSQL (or attach a persistent volume and accept its limits).',
      },
      {
        mistake: 'Having `if os.getenv("ENV") == "prod":` branches scattered across the code.',
        why: 'Behaviour becomes hard to predict and test; one forgotten branch leaks debug features.',
        fix: 'Keep one settings object (pydantic-settings) and let configuration values, not code paths, differ.',
      },
    ],
    bestPractices: [
      'Same code everywhere; only configuration changes between environments.',
      'Bind to `127.0.0.1` in dev, `0.0.0.0` inside containers/servers.',
      'Let a supervisor (Docker, systemd, the platform) restart crashed processes.',
      'Add a staging environment before your first real users arrive.',
    ],
    realWorld:
      'A startup’s API runs `fastapi dev` on each developer laptop with a local Postgres in Docker. On merge to `main`, GitHub Actions builds an image that Google Cloud Run starts with `fastapi run --workers 2`, reading `DATABASE_URL` from Secret Manager and serving `https://api.startup.io`.',
    quiz: [
      {
        question: 'Which statement about `fastapi run` is true?',
        options: ['It enables auto-reload', 'It listens on 0.0.0.0 by default and disables reload', 'It only works inside Docker', 'It shows tracebacks to clients'],
        answer: 1,
        explanation: '`fastapi run` is production mode: no reload and host 0.0.0.0 so it is reachable from outside the machine/container.',
      },
      {
        question: 'What should differ between dev and production?',
        options: ['The Python code', 'Configuration values such as DATABASE_URL and DEBUG', 'The FastAPI version', 'Nothing at all'],
        answer: 1,
        explanation: 'Twelve-factor: same codebase, config in the environment.',
      },
      {
        question: 'Why is SQLite on many PaaS platforms risky?',
        options: ['SQLite is not SQL', 'The container disk may be wiped on redeploy, losing the data file', 'SQLite cannot be used with FastAPI', 'It needs a GPU'],
        answer: 1,
        explanation: 'Ephemeral file systems lose local files. Use a managed database or a persistent volume.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'env-vars-in-production',
    moduleId: 'm16',
    groupId: 'm16-basics',
    title: 'Environment Variables in Production',
    summary: 'Pass settings like DATABASE_URL into the app from outside, so one build runs in every environment.',
    kind: 'practice',
    difficulty: 'advanced',
    estimatedMinutes: 15,
    prerequisites: ['python-environment-variables', 'dev-vs-production'],
    related: ['production-configuration', 'secrets-management', 'docker-compose', 'configuration-management'],
    keywords: ['env vars', 'os.environ', 'getenv', 'export', '.env', 'PORT'],
    learningObjectives: [
      'Read required and optional environment variables safely',
      'Convert string values to bool/int correctly',
      'Know how platforms (Docker, Render, Cloud Run) inject variables, including PORT',
      'Fail fast when a required variable is missing',
    ],
    what:
      'An **environment variable** is a named text value that the operating system gives to a running program, for example `DATABASE_URL=postgresql://...`. Your Python code reads it with `os.environ`. The value is set **outside** the code: in your shell, a `.env` file, a Docker Compose file, or a cloud dashboard.',
    why:
      'If the database password is written in `main.py`, then (1) everyone who can read the code can read the password, and (2) you need a different build for dev, staging and prod. With environment variables, the **same image** is started with different values in each place, and secrets never enter Git.',
    how:
      '1. Something sets the variable before the process starts: `export DEBUG=true` in a shell, `environment:` / `env_file:` in Docker Compose, or the "Environment" page of a platform.\n2. The process inherits a copy of those variables.\n3. Your code reads them: `os.environ["X"]` (crash if missing) or `os.environ.get("X", "default")`.\n4. **Every value is a string.** `"false"` is a non-empty string and therefore truthy in Python. You must convert values yourself, or let pydantic-settings do it (next topic).',
    when:
      'For anything that differs between environments or is secret: database URLs, API keys, JWT secret, allowed CORS origins, log level, feature flags, the port to listen on.',
    whenNot:
      'Not for big structured data (use a config file or database) and not for values that never change between environments (plain constants in code are fine).',
    where:
      'Platforms inject variables for you: Render, Railway, Heroku-style hosts and Google Cloud Run all set **`PORT`** and expect your server to listen on it. Docker Compose reads `env_file: .env`. Kubernetes uses ConfigMaps and Secrets.',
    analogy:
      'A rental car. The car (your image) is the same for every customer; the seat position and radio station (environment variables) are adjusted per driver without rebuilding the car.',
    explanation: [
      {
        heading: 'Setting variables in different places',
        body: '```bash\n# Linux / macOS shell (current session only)\nexport DATABASE_URL="postgresql://app:pw@localhost/app"\n\n# One command only\nDEBUG=true fastapi dev main.py\n\n# Windows PowerShell\n$env:DATABASE_URL = "postgresql://app:pw@localhost/app"\n\n# Docker\ndocker run -e DEBUG=false --env-file .env myapi\n```',
      },
      {
        heading: 'The PORT convention',
        body: 'Many hosting platforms decide the port for you and pass it as `PORT`. Your start command must use it, e.g. `fastapi run app/main.py --port $PORT`. In a Dockerfile, exec-form `CMD ["..."]` does **not** expand `$PORT`, so use a shell: `CMD ["sh", "-c", "exec fastapi run app/main.py --port ${PORT:-8000}"]` (`${PORT:-8000}` means "PORT, or 8000 if unset").',
      },
    ],
    examples: [
      {
        id: 'envvars-read',
        title: 'Reading and converting environment variables',
        language: 'python',
        filename: 'envvars.py',
        description: 'Required vs optional variables, and the string-to-bool/int trap.',
        code: `import os

# Read a required variable: crash early if it is missing
database_url = os.environ.get("DATABASE_URL")
if database_url is None:
    raise SystemExit("DATABASE_URL is not set!")

# Read optional variables with safe defaults (always strings!)
debug = os.environ.get("DEBUG", "false").lower() == "true"
workers = int(os.environ.get("WORKERS", "1"))

print(f"database_url={database_url}")
print(f"debug={debug} ({type(debug).__name__})")
print(f"workers={workers} ({type(workers).__name__})")`,
        lineByLine: [
          { lines: '1', text: '`os` gives access to the process environment via `os.environ` (a dict-like object).' },
          { lines: '4-6', text: 'A required setting. If it is missing we stop immediately with a clear message instead of failing later with a confusing database error ("fail fast").' },
          { lines: '9', text: 'Turn the text "true"/"True" into a real boolean. `bool("false")` would be `True`, so never use `bool()` on env strings.' },
          { lines: '10', text: 'Convert text to an integer, with "1" as the default.' },
          { lines: '12-14', text: 'Print the values and their real Python types.' },
        ],
        run: 'python envvars.py\nDATABASE_URL=postgresql://app@db/appdb DEBUG=True WORKERS=4 python envvars.py',
        output: `$ python envvars.py
DATABASE_URL is not set!          (exit code 1)

$ DATABASE_URL=postgresql://app@db/appdb DEBUG=True WORKERS=4 python envvars.py
database_url=postgresql://app@db/appdb
debug=True (bool)
workers=4 (int)`,
        outputNote: 'Real output from Python 3.13.',
      },
    ],
    commonMistakes: [
      {
        mistake: '`DEBUG = bool(os.getenv("DEBUG"))`',
        why: 'Any non-empty string is truthy, so `DEBUG=false` becomes `True`, and debug mode is on in production.',
        fix: 'Compare explicitly (`== "true"`) or use pydantic-settings, which parses `false/0/no` correctly.',
      },
      {
        mistake: 'Hard-coding port 8000 on a platform that sets `PORT`.',
        why: 'The platform routes traffic to `$PORT`; your app listens elsewhere, so health checks fail and the deploy is marked broken.',
        fix: 'Start with `--port $PORT` (shell form) or read it in code.',
      },
      {
        mistake: 'Printing all environment variables in logs for debugging.',
        why: 'Secrets end up in log storage that many people and tools can read.',
        fix: 'Log only the names of settings, or masked values.',
      },
    ],
    bestPractices: [
      'Fail fast at startup if a required variable is missing.',
      'Use UPPER_SNAKE_CASE names, prefixed per app if many apps share a host (e.g. `SHOP_DATABASE_URL`).',
      'Commit a `.env.example` listing every variable with fake values, never the real `.env`.',
      'Centralise reading in one settings module instead of calling `os.getenv` everywhere.',
    ],
    realWorld:
      'The same Docker image `ghcr.io/acme/api:1.8.0` runs in staging with `DATABASE_URL` pointing to the staging database and in production with the production URL. Nothing is rebuilt; only the variables in the platform settings differ.',
    quiz: [
      {
        question: 'What is the type of `os.environ.get("WORKERS")` when WORKERS=4?',
        options: ['int', 'str', 'float', 'bool'],
        answer: 1,
        explanation: 'Environment variables are always strings; convert with `int()`.',
      },
      {
        question: 'Why use `${PORT:-8000}` in a shell start command?',
        options: ['It doubles the port', 'It uses PORT if set, otherwise 8000', 'It disables the port', 'It is required by FastAPI'],
        answer: 1,
        explanation: 'Shell parameter expansion with a default value.',
      },
      {
        question: 'Where should the real production DATABASE_URL live?',
        options: ['In main.py', 'In a committed .env file', 'In the platform’s environment/secret settings', 'In the README'],
        answer: 2,
        explanation: 'Production values are injected by the platform or a secret manager, never committed.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'production-configuration',
    moduleId: 'm16',
    groupId: 'm16-basics',
    title: 'Configuration Management for Production',
    summary: 'One typed Settings class (pydantic-settings) that validates every environment variable at startup.',
    kind: 'pattern',
    difficulty: 'advanced',
    estimatedMinutes: 20,
    prerequisites: ['configuration-management', 'env-vars-in-production', 'depends'],
    related: ['secrets-management', 'environment-config-architecture', 'dependency-overrides'],
    keywords: ['pydantic-settings', 'BaseSettings', 'SettingsConfigDict', 'lru_cache', 'get_settings', 'SecretStr'],
    learningObjectives: [
      'Define a Settings class that reads and validates environment variables',
      'Cache it with `lru_cache` and inject it with `Depends`',
      'Use `SecretStr` so secrets are masked when printed',
      'See a typo in production config fail at startup instead of at 3 a.m.',
    ],
    what:
      'Module 7 (*Configuration management*) introduced **pydantic-settings**. For production we use the same tool with stricter rules: every setting is a **typed field**, required secrets have **no default**, allowed values are restricted with `Literal`, and secrets use `SecretStr`. When the app starts, the whole configuration is validated in one go.',
    why:
      'Wrong configuration is one of the most common causes of outages: a typo like `ENVIRONMENT=prod` instead of `production`, a missing secret, a port given as text. A validated settings class turns these into a **clear error at startup**, before any user request is affected, and the platform keeps the old version running.',
    how:
      '1. `class Settings(BaseSettings)` lists fields with types and defaults.\n2. When `Settings()` is created, pydantic-settings looks up each field in **environment variables** (case-insensitive), then in the `.env` file if configured, then uses the default.\n3. Values are converted (`"false"` → `False`, JSON text → `list[str]`) and validated.\n4. `@lru_cache` on `get_settings()` makes sure the object is built **once** per process.\n5. Endpoints receive it with `Depends(get_settings)`; tests can replace it with `app.dependency_overrides`.',
    when:
      'In every app that is deployed anywhere. It costs a few lines and removes a whole class of bugs.',
    whenNot:
      'Do not put values that change at runtime (feature toggles flipped by admins, prices) in Settings: those belong in a database or a feature-flag service.',
    where:
      'FastAPI’s official "Settings and Environment Variables" guide uses exactly this pattern; most production FastAPI templates have an `app/core/config.py` with a `Settings` class.',
    explanation: [
      {
        heading: 'Where values come from (priority order)',
        body: '1. Arguments passed to `Settings(...)` directly (mainly tests)\n2. Real environment variables\n3. The `.env` file (`env_file=".env"`), useful in dev; in production the file usually does not exist and the platform sets real variables\n4. Field defaults',
      },
      {
        heading: 'Complex types',
        body: 'Lists and dicts are read as **JSON**: `ALLOWED_ORIGINS=["https://myapp.com","https://admin.myapp.com"]`. Booleans accept `true/false/1/0/yes/no`.',
      },
      {
        heading: 'Architecture view',
        body: 'How to organise settings for dev, test, staging and prod (per-environment files, guard-rails that reject unsafe production values) is covered in m17 *Per-Environment Configuration Architecture*.',
      },
    ],
    examples: [
      {
        id: 'prod-settings',
        title: 'Validated production settings',
        language: 'python',
        filename: 'settings_prod.py',
        description: 'A settings class with a restricted environment name, a required secret and a JSON list, injected into an endpoint.',
        code: `from functools import lru_cache
from typing import Annotated, Literal

from fastapi import Depends, FastAPI
from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    environment: Literal["development", "staging", "production"] = "development"
    debug: bool = False
    database_url: str
    secret_key: SecretStr
    allowed_origins: list[str] = ["http://localhost:5173"]


@lru_cache
def get_settings() -> Settings:
    return Settings()


app = FastAPI()


@app.get("/info")
def info(settings: Annotated[Settings, Depends(get_settings)]):
    return {
        "environment": settings.environment,
        "debug": settings.debug,
        "allowed_origins": settings.allowed_origins,
        "secret_key": str(settings.secret_key),
    }`,
        lineByLine: [
          { lines: '5-6', text: '`SecretStr` hides its value when printed; `BaseSettings` reads fields from the environment.' },
          { lines: '10', text: 'Also read a local `.env` file if it exists (handy in development; ignored if missing).' },
          { lines: '12', text: '`Literal[...]`: only these three words are accepted. A typo fails validation.' },
          { lines: '13', text: '`DEBUG=false` in the environment becomes the Python boolean `False`.' },
          { lines: '14-15', text: 'No default → **required**. If DATABASE_URL or SECRET_KEY is missing, the app refuses to start.' },
          { lines: '16', text: 'A list read from JSON text in the variable `ALLOWED_ORIGINS`.' },
          { lines: '19-21', text: '`lru_cache` builds Settings once and reuses the same object for every request.' },
          { lines: '27-34', text: 'Inject settings with `Depends`. Converting the SecretStr to `str` still shows only stars.' },
        ],
        executionSteps: [
          'At the first request, `get_settings()` runs and creates `Settings()`.',
          'pydantic-settings reads ENVIRONMENT, DEBUG, DATABASE_URL, SECRET_KEY, ALLOWED_ORIGINS from the environment and validates them.',
          'The object is cached; later requests reuse it.',
          'The endpoint returns safe, non-secret values as JSON.',
        ],
        run: 'python settings_prod_test.py   # sets env vars, calls /info with TestClient, then tries a typo',
        output: `{'environment': 'production', 'debug': False, 'allowed_origins': ['https://myapp.com'], 'secret_key': '**********'}
SecretStr('**********')
super-secret-value
Input should be 'development', 'staging' or 'production'`,
        outputNote: 'Real output (pydantic-settings 2.16). Line 3 is `get_secret_value()`, the only way to read the real secret. Line 4 is the validation error when ENVIRONMENT=prod (a typo).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Giving secrets a default value like `secret_key: str = "changeme"`.',
        why: 'If production forgets to set it, the app silently runs with a publicly known secret, so anyone can forge JWTs.',
        fix: 'No default for secrets: a missing value must stop startup.',
      },
      {
        mistake: 'Creating `Settings()` inside every request handler.',
        why: 'It re-reads the environment and `.env` file on every request (slow) and makes overriding in tests harder.',
        fix: 'Use a cached `get_settings()` dependency.',
      },
      {
        mistake: 'Returning the whole settings object from a debug endpoint.',
        why: 'Database passwords inside `database_url` (a plain `str`) leak.',
        fix: 'Return only safe fields; consider `SecretStr`/`PostgresDsn` for URLs containing passwords.',
      },
    ],
    bestPractices: [
      'Validate everything at startup; crash loudly on bad config.',
      'Use `Literal`, `PositiveInt`, `HttpUrl` and similar types to make invalid config impossible.',
      'Keep one settings module; import `get_settings` everywhere.',
      'In tests, override `get_settings` or pass values directly: `Settings(database_url="sqlite://")`.',
    ],
    realWorld:
      'A deploy sets `ENVIRONMENT=prod` by mistake. The new container fails validation at startup, the platform’s health check never passes, and the old version keeps serving users while the team fixes the variable. Without validation, the app would have started with development behaviour.',
    quiz: [
      {
        question: 'A field is declared `secret_key: SecretStr` with no default. What happens if SECRET_KEY is not set?',
        options: ['It becomes an empty string', 'Settings() raises a validation error', 'It becomes None', 'FastAPI generates one'],
        answer: 1,
        explanation: 'Fields without defaults are required; missing values fail validation.',
      },
      {
        question: 'Why decorate `get_settings` with `@lru_cache`?',
        options: ['To encrypt the settings', 'To build the Settings object once and reuse it', 'To make it async', 'To hide it from /docs'],
        answer: 1,
        explanation: 'Caching avoids re-reading the environment on every request.',
      },
      {
        question: 'How do you set `allowed_origins: list[str]` from an environment variable?',
        options: ['ALLOWED_ORIGINS=https://a.com https://b.com', 'ALLOWED_ORIGINS=["https://a.com","https://b.com"]', 'You cannot', 'ALLOWED_ORIGINS=list(a,b)'],
        answer: 1,
        explanation: 'pydantic-settings parses complex types from JSON.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'secrets-management',
    moduleId: 'm16',
    groupId: 'm16-basics',
    title: 'Secrets Management',
    summary: 'Keep passwords, API keys and signing keys out of Git and in a proper secret store.',
    kind: 'practice',
    difficulty: 'advanced',
    estimatedMinutes: 20,
    prerequisites: ['env-vars-in-production', 'production-configuration'],
    related: ['production-security', 'jwt', 'api-keys', 'github-actions-ci'],
    keywords: ['.env', '.gitignore', 'secret manager', 'AWS Secrets Manager', 'GCP Secret Manager', 'Azure Key Vault', 'Vault', 'rotate', 'leaked key'],
    learningObjectives: [
      'Name what counts as a secret',
      'Prevent `.env` from ever being committed and provide a `.env.example` instead',
      'Know where secrets live in production (platform settings, cloud secret managers, CI secrets)',
      'Know what to do when a secret leaks: rotate it',
    ],
    what:
      'A **secret** is any value that gives access or power if someone else learns it: database passwords, `SECRET_KEY` used to sign JWTs, third-party API keys (Stripe, OpenAI, SendGrid), cloud credentials, private TLS keys.\n\n**Secrets management** is the set of habits and tools that keep them out of code and logs, give each environment its own secrets, limit who can read them, and make it easy to change (*rotate*) them.',
    why:
      'Automated bots scan public GitHub repositories for keys within minutes of a push. A leaked cloud key can produce a huge bill overnight; a leaked `SECRET_KEY` lets attackers log in as any user. And deleting the file in a later commit does **not** help: it stays in Git history.',
    how:
      '1. **Local**: keep secrets in `.env`, list `.env` in `.gitignore`, commit `.env.example` with empty/fake values.\n2. **CI**: store them as encrypted repository secrets (GitHub → Settings → Secrets and variables → Actions) and read them as `${{ secrets.NAME }}`.\n3. **Production**: set them in the platform’s environment settings (Render, Railway) or a **secret manager**: AWS Secrets Manager / SSM Parameter Store, Google Secret Manager, Azure Key Vault, HashiCorp Vault, Doppler, Infisical. The platform injects them as environment variables or mounted files when the container starts.\n4. **In code**: read them via your Settings class (`SecretStr`), never log them.\n5. **Rotation**: change secrets periodically and *immediately* when leaked; good stores keep versions so you can roll over without downtime.',
    when:
      'From day one, even for hobby projects: it is far easier to start right than to clean Git history later.',
    whenNot:
      'Do not treat non-secret config (log level, feature flags, public URLs) as secrets: it makes debugging harder. Also do not bake secrets into Docker images (`ENV SECRET_KEY=...` or `COPY .env`): anyone who can pull the image can read them.',
    where:
      'GitHub push protection and secret scanning, tools like `gitleaks` or `trufflehog` in pre-commit hooks, and cloud secret managers wired into ECS task definitions, Cloud Run services and Kubernetes Secrets.',
    analogy:
      'Your house key. You do not engrave it on the front door (code), you do not photocopy it for every visitor (logs), and if you lose it you change the lock (rotation), not just hope nobody finds it.',
    explanation: [
      {
        heading: 'Generating a strong secret',
        body: '```bash\npython -c "import secrets; print(secrets.token_urlsafe(32))"\n# YIBh93fAo4dM0mR1RMjBE-HgyQFNVVH7rNfjp_68fIY   (yours will differ)\n```\n32 random bytes is plenty for an HMAC/JWT signing key. Use a different value per environment.',
      },
      {
        heading: 'If a secret is leaked',
        body: '1. **Revoke/rotate it first** (new DB password, new API key) so the old value is useless.\n2. Check logs/billing for misuse.\n3. Then, if needed, clean history with `git filter-repo` and force-push. Cleaning without rotating is not enough, because copies already exist.',
      },
      {
        heading: 'Cloud secret managers at a glance',
        body: '- **AWS**: Secrets Manager (rotation built in) or SSM Parameter Store; ECS/App Runner/Lambda can inject them.\n- **Google Cloud**: Secret Manager; `gcloud run deploy --set-secrets=SECRET_KEY=my-secret:latest`.\n- **Azure**: Key Vault; Container Apps and App Service can reference Key Vault secrets.\n- **Platform-agnostic**: HashiCorp Vault, Doppler, Infisical, 1Password Secrets Automation.',
      },
    ],
    examples: [
      {
        id: 'gitignore-env',
        title: 'Keep .env out of Git, commit .env.example',
        language: 'bash',
        description: 'A real run in an empty repository: `.env` is ignored, `.env.example` is tracked.',
        code: `# .gitignore
.env
.env.*
!.env.example

# check which rule ignores .env
git status --short
git check-ignore -v .env`,
        output: `?? .env.example
?? .gitignore
?? main.py
.gitignore:1:.env	.env`,
        outputNote: 'Real output (git 2.x). `.env` does not appear in `git status`, and `check-ignore` shows the rule that hides it. `!.env.example` re-includes the template.',
      },
      {
        id: 'secret-env-example',
        title: '.env.example: the template you DO commit',
        language: 'ini',
        filename: '.env.example',
        code: `# Copy to .env and fill in real values. Never commit .env.
ENVIRONMENT=development
DATABASE_URL=postgresql+psycopg://app:CHANGE_ME@localhost:5432/app
SECRET_KEY=
STRIPE_API_KEY=`,
        description: 'New team members copy this file and fill it in. It documents every variable without exposing any real value.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Committing `.env` "just once", then deleting it.',
        why: 'The secret stays in Git history and in any fork or clone.',
        fix: 'Rotate the secret immediately; then clean history if required.',
      },
      {
        mistake: '`COPY . .` in a Dockerfile without a `.dockerignore`.',
        why: 'Your local `.env` is copied into the image and shipped to the registry.',
        fix: 'Add `.env` to `.dockerignore` and pass secrets at runtime.',
      },
      {
        mistake: 'Sharing one secret across dev, staging and prod.',
        why: 'A leak from a developer laptop compromises production.',
        fix: 'Separate secrets per environment, with production secrets readable by as few people as possible.',
      },
    ],
    bestPractices: [
      'Principle of least privilege: each service gets only the secrets it needs.',
      'Turn on GitHub secret scanning / push protection and run `gitleaks` in pre-commit or CI.',
      'Prefer short-lived credentials (OIDC from GitHub Actions to AWS/GCP/Azure) over long-lived keys stored in CI.',
      'Rotate on a schedule and whenever someone with access leaves.',
    ],
    realWorld:
      'A team stores `DATABASE_URL` and `JWT_SECRET` in Google Secret Manager. Cloud Run mounts them as environment variables, GitHub Actions deploys using workload identity federation (no stored key), and developers use their own local `.env` with dev-only values.',
    quiz: [
      {
        question: 'You pushed an API key to a public repo. What is the FIRST thing to do?',
        options: ['Delete the file in a new commit', 'Rotate/revoke the key', 'Make the repo private', 'Rename the variable'],
        answer: 1,
        explanation: 'Assume it is already copied. Making the old key useless is the only real fix.',
      },
      {
        question: 'Which file should be committed?',
        options: ['.env', '.env.production', '.env.example with fake values', 'secrets.json'],
        answer: 2,
        explanation: 'The example file documents variables without real values.',
      },
      {
        question: 'Why not put `ENV SECRET_KEY=...` in a Dockerfile?',
        options: ['Docker forbids it', 'Anyone who can pull the image can read it from the image layers/config', 'It slows the build', 'FastAPI cannot read it'],
        answer: 1,
        explanation: 'Image layers and metadata are readable. Inject secrets at runtime.',
      },
    ],
  },
];
