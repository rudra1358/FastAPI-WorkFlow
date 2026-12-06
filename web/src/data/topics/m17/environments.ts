import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'environment-config-architecture',
    moduleId: 'm17',
    groupId: 'm17-environments',
    title: 'Per-Environment Configuration Architecture',
    summary: 'One Settings class, per-environment files and guard-rails that refuse unsafe production configuration.',
    kind: 'pattern',
    difficulty: 'industry',
    estimatedMinutes: 20,
    prerequisites: ['production-configuration', 'configuration-management'],
    related: ['environment-separation', 'secrets-management', 'pydantic-model-validators'],
    keywords: ['APP_ENV', 'per-environment settings', '.env.development', '.env.staging', 'model_validator', 'guard rails', 'pydantic-settings'],
    learningObjectives: [
      'Select configuration by an APP_ENV variable',
      'Layer sources: real env vars > environment file > defaults',
      'Add validation rules that block dangerous production settings',
    ],
    what:
      'At architecture level, configuration management answers: *how does the same code get the right settings in development, test, staging and production, safely?* A common design:\n\n- One `Settings` class (pydantic-settings) defines **every** setting with types.\n- An `APP_ENV` variable names the environment.\n- Non-secret defaults per environment live in `.env.<APP_ENV>` files (or platform config); **secrets always come from real environment variables / a secret manager**.\n- A validator enforces **guard-rails**: production must not run with debug on or SQLite, for example.',
    why:
      'As teams and environments multiply, configuration mistakes become the top cause of incidents: staging pointing at the production database, debug enabled in prod, test emails sent to real customers. A deliberate design makes the correct configuration easy and the dangerous one impossible.',
    how:
      '1. `APP_ENV` is read first (default `development`).\n2. `SettingsConfigDict(env_file=f".env.{APP_ENV}")` picks the matching file.\n3. pydantic-settings resolves each field: **real environment variable** wins over the file, which wins over the default.\n4. A `@model_validator(mode="after")` checks cross-field rules once all values are known.\n5. `get_settings()` is cached and injected with `Depends`; tests construct `Settings(...)` explicitly or override the dependency.',
    when:
      'Any project with more than one deployed environment.',
    whenNot:
      'Do not encode environment logic in code paths (`if env == "prod": use_real_payments()`); prefer settings values such as `payment_provider="stripe"` vs `"fake"`, so behaviour is explicit and testable.',
    where:
      'Monorepos and service templates in most companies; the pattern also maps to Kubernetes ConfigMaps (non-secret) + Secrets (secret).',
    explanation: [
      {
        heading: 'What goes where',
        body: '- **Code defaults**: safe values for local development.\n- **`.env.development` / `.env.test`** (may be committed if they contain no secrets): local DB URLs, DEBUG=true.\n- **Platform config per environment**: hostnames, feature flags, log level.\n- **Secret manager**: passwords, API keys, signing keys, always injected at runtime.',
      },
      {
        heading: 'Feature flags',
        body: 'Settings are fixed for a process’s lifetime. For toggles you flip at runtime (gradual rollouts, kill switches) use a feature-flag system (a DB table, Unleash, LaunchDarkly, OpenFeature) instead of redeploying with new env vars.',
      },
    ],
    examples: [
      {
        id: 'app-env-settings',
        title: 'APP_ENV-driven settings with production guard-rails',
        language: 'python',
        filename: 'config.py',
        code: `import os
from functools import lru_cache
from typing import Literal

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

APP_ENV = os.getenv("APP_ENV", "development")


class Settings(BaseSettings):
    # 1) real environment variables  2) .env.<APP_ENV> file  3) defaults below
    model_config = SettingsConfigDict(env_file=f".env.{APP_ENV}", extra="ignore")

    app_env: Literal["development", "test", "staging", "production"] = "development"
    debug: bool = False
    database_url: str
    log_level: str = "INFO"
    docs_enabled: bool = True

    @model_validator(mode="after")
    def production_guardrails(self):
        if self.app_env == "production":
            if self.debug:
                raise ValueError("DEBUG must be off in production")
            if self.database_url.startswith("sqlite"):
                raise ValueError("SQLite is not allowed in production")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()`,
        lineByLine: [
          { lines: '8', text: 'Which environment are we in? Read before the class so it can choose the file.' },
          { lines: '13', text: 'Load `.env.development`, `.env.staging`, … Real env vars still take priority. `extra="ignore"` tolerates unrelated keys in the file.' },
          { lines: '15', text: 'The field `app_env` is filled from the `APP_ENV` variable (names are case-insensitive).' },
          { lines: '21-28', text: 'Guard-rails run after all fields are loaded. Unsafe production config stops startup.' },
          { lines: '31-33', text: 'Cached accessor for dependency injection.' },
        ],
        run: `# files: .env.development (DEBUG=true, sqlite, LOG_LEVEL=DEBUG), .env.staging (postgres, INFO)
APP_ENV=development python show.py
APP_ENV=staging python show.py
APP_ENV=production DATABASE_URL=sqlite:///x.db python show.py
APP_ENV=production DATABASE_URL=postgresql+psycopg://app@prod-db/app python show.py`,
        output: `development | debug: True | db: sqlite:///./dev.db | log: DEBUG
staging | debug: False | db: postgresql+psycopg://app@staging-db/app | log: INFO
pydantic_core._pydantic_core.ValidationError: 1 validation error for Settings
  Value error, SQLite is not allowed in production [type=value_error, ...]
production | debug: False | db: postgresql+psycopg://app@prod-db/app | log: INFO`,
        outputNote: 'Real output (pydantic-settings 2.16); `show.py` prints the settings. The validation error line is trimmed. There is no `.env.production` file: production values come only from real environment variables.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Committing `.env.production` with real credentials.',
        why: 'Secrets in Git.',
        fix: 'Production values come from the platform/secret manager only.',
      },
      {
        mistake: 'Staging sharing production’s database or third-party live keys.',
        why: 'Tests corrupt real data or charge real cards.',
        fix: 'Separate resources and sandbox keys per environment.',
      },
    ],
    bestPractices: [
      'Same Settings class everywhere; values differ per environment.',
      'Validate dangerous combinations at startup.',
      'Log the active environment (not secrets) on startup.',
    ],
    realWorld:
      'After an incident where staging used live payment keys, a team added a validator: if `app_env != "production"`, the Stripe key must start with `sk_test_`. The mistake can no longer be deployed.',
    quiz: [
      {
        question: 'With pydantic-settings, which source wins?',
        options: ['The .env file', 'A real environment variable', 'The field default', 'Whichever was read last'],
        answer: 1,
        explanation: 'Environment variables override the env file and defaults.',
      },
      {
        question: 'Where should production secrets come from?',
        options: ['.env.production in Git', 'Real env vars injected by the platform/secret manager', 'Code defaults', 'The README'],
        answer: 1,
        explanation: 'Never from committed files.',
      },
      {
        question: 'What does the model_validator achieve here?',
        options: ['Speeds up startup', 'Refuses unsafe combinations like DEBUG in production', 'Encrypts settings', 'Creates the database'],
        answer: 1,
        explanation: 'Guard-rails fail fast at startup.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'environment-separation',
    moduleId: 'm17',
    groupId: 'm17-environments',
    title: 'Environment Separation: Dev, Staging, Prod',
    summary: 'Separate environments with their own data, secrets and access, and promote the same build from one to the next.',
    kind: 'concept',
    difficulty: 'industry',
    estimatedMinutes: 15,
    prerequisites: ['dev-vs-production', 'ci-cd-basics'],
    related: ['environment-config-architecture', 'github-actions-ci', 'docker-compose'],
    keywords: ['staging', 'production', 'development', 'test environment', 'preview environments', 'promotion', 'compose override', 'parity'],
    learningObjectives: [
      'Describe the purpose of dev, test/CI, staging and production',
      'Explain "build once, promote the same artifact"',
      'Use Compose override files for per-environment differences',
    ],
    what:
      '**Environment separation** means running your system in several isolated copies, each with its own database, secrets, URLs and access rules:\n\n- **Development**: each developer’s machine (or a cloud dev box).\n- **Test / CI**: short-lived environments created by the pipeline to run tests.\n- **Staging** (pre-production): as similar to production as practical; final checks, demos, QA.\n- **Production**: real users and data.\n\nMany teams also create **preview environments** per pull request.',
    why:
      'Testing on production risks real users and data. Without staging, the first time code meets production-like infrastructure (real Postgres version, real proxy, real config) is in front of customers. Isolation also limits blast radius: a developer’s mistake cannot touch production data.',
    how:
      '1. CI builds **one image** per commit (`api:3f9c2e1`).\n2. The *same* image is deployed to staging with staging config; tests and checks run.\n3. If good, the same image is **promoted** to production with production config. Nothing is rebuilt, so what you tested is what you ship.\n4. Each environment has separate databases, buckets, queues and secrets; production access is restricted and audited.\n5. Differences are expressed only as configuration (env vars, Compose override files, Helm values, Terraform workspaces).',
    when:
      'A staging environment is worth it as soon as you have real users. CI test environments: from the first pipeline.',
    whenNot:
      'Do not copy real production personal data into staging/dev without anonymisation (privacy laws, breach risk). Very small projects may use preview environments instead of a permanent staging.',
    where:
      '`staging-api.example.com` vs `api.example.com`; GitHub Actions "environments" with required reviewers for production; separate cloud accounts/projects per environment in larger organisations.',
    explanation: [
      {
        heading: 'Dev/prod parity',
        body: 'Keep environments similar in the things that cause surprises: same database engine and major version (Postgres in Docker locally, not SQLite, if prod is Postgres), same Python version (the Docker image), same proxy behaviour. Differences in scale are fine; differences in kind cause bugs.',
      },
      {
        heading: 'Protecting production',
        body: '- Separate credentials; developers do not have production DB passwords by default.\n- Deployments only through the pipeline; manual approval for prod.\n- Different colour/labels in dashboards and admin UIs so nobody confuses environments.',
      },
    ],
    examples: [
      {
        id: 'compose-override-env',
        title: 'Base Compose file + production override',
        language: 'yaml',
        filename: 'compose.yaml + compose.prod.yaml',
        code: `# compose.yaml (shared base)
services:
  api:
    image: ghcr.io/acme/orders-api:1.4.2
    environment:
      APP_ENV: development
      LOG_LEVEL: DEBUG
    ports:
      - "8000:8000"

# compose.prod.yaml (only the differences)
services:
  api:
    environment:
      APP_ENV: production
      LOG_LEVEL: INFO
    command: ["fastapi", "run", "app/main.py", "--workers", "4"]
    restart: always`,
        description: 'The same image in both files; only configuration differs. `docker compose config` shows the merged result.',
        run: 'docker compose -f compose.yaml -f compose.prod.yaml config',
        output: `name: envsep
services:
  api:
    restart: always
    command:
      - fastapi
      - run
      - app/main.py
      - --workers
      - "4"
    environment:
      APP_ENV: production
      LOG_LEVEL: INFO
    image: ghcr.io/acme/orders-api:1.4.2
    networks:
      default: null
    ports:
      - mode: ingress
        target: 8000
        published: "8000"
        protocol: tcp
networks:
  default:
    name: envsep_default`,
        outputNote: 'Real output (Docker Compose v5.7). Later files override matching keys; the image stays identical.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Rebuilding the image separately for production.',
        why: 'Dependencies may resolve differently; you ship something you never tested.',
        fix: 'Build once, promote the same image tag.',
      },
      {
        mistake: 'Staging that is nothing like production (SQLite, no proxy, different Python).',
        why: 'Bugs only appear in production.',
        fix: 'Keep parity in kind: same engines, versions and topology.',
      },
    ],
    bestPractices: [
      'Promote immutable artifacts through environments.',
      'Isolate data and secrets per environment.',
      'Require approval for production deploys.',
    ],
    realWorld:
      'Each pull request in a team’s repo gets a preview environment at `pr-123.preview.example.com` with a fresh seeded database. Merged code goes to staging automatically, and production deploys of the same image need one approval in GitHub Environments.',
    quiz: [
      {
        question: 'What is "promotion" of a build?',
        options: ['Marketing it', 'Deploying the same tested artifact to the next environment', 'Rebuilding for production', 'Merging branches'],
        answer: 1,
        explanation: 'Build once, deploy many times.',
      },
      {
        question: 'Staging should be…',
        options: ['Identical in scale to production', 'Similar in kind (same engines/versions), possibly smaller', 'Running on SQLite', 'Shared with production data and keys'],
        answer: 1,
        explanation: 'Parity in kind, not necessarily size.',
      },
      {
        question: 'Why avoid copying raw production data into dev?',
        options: ['It is too large', 'Privacy/legal risk and breach exposure', 'Postgres forbids it', 'It slows CI'],
        answer: 1,
        explanation: 'Anonymise or generate test data.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'logging-architecture',
    moduleId: 'm17',
    groupId: 'm17-environments',
    title: 'Logging Architecture and Request IDs',
    summary: 'Attach a correlation ID to every log line of a request, across functions and services, using contextvars.',
    kind: 'pattern',
    difficulty: 'industry',
    estimatedMinutes: 25,
    prerequisites: ['production-logging', 'custom-middleware'],
    related: ['observability-opentelemetry', 'microservices', 'api-gateway', 'production-monitoring'],
    keywords: ['request id', 'correlation id', 'X-Request-ID', 'contextvars', 'ContextVar', 'logging filter', 'centralized logging', 'log aggregation'],
    learningObjectives: [
      'Explain why correlation/request IDs are essential with concurrency and many services',
      'Implement a request-ID middleware with `contextvars` and a logging filter',
      'Propagate the ID to downstream services and back to the client',
      'Describe a centralized logging pipeline',
    ],
    what:
      'A **request ID** (also called **correlation ID**) is a unique string assigned to each incoming request, e.g. `9f2c1a7b3e4d`. Every log line produced while handling that request includes it, every downstream call forwards it (usually as the `X-Request-ID` header), and the response returns it to the client.\n\nA **logging architecture** is the full path: apps write structured logs to stdout → an agent/collector ships them → a central store (Loki, Elasticsearch/OpenSearch, Cloud Logging, CloudWatch, Datadog) → you search by request ID.',
    why:
      'One worker handles hundreds of concurrent requests, so their log lines interleave. Across ten services, one user action produces lines in many places. Without a shared ID you cannot tell which lines belong together. With it, you search `request_id=9f2c1a7b3e4d` and see the whole story. Support teams can also ask users for the ID shown in an error message.',
    how:
      '1. Middleware reads `X-Request-ID` from the incoming request (set by a gateway/load balancer or calling service) or generates a new one.\n2. It stores the ID in a **`ContextVar`**, a variable whose value is local to the current request’s execution context (safe with async and with thread-pool `def` endpoints, because FastAPI copies the context).\n3. A **logging filter** reads the ContextVar and adds `request_id` to every log record automatically, so no function needs the ID passed as an argument.\n4. Outgoing HTTP calls add the header so the next service continues the chain.\n5. The response includes `X-Request-ID`.',
    when:
      'Every production API; essential with more than one instance or service.',
    whenNot:
      'If you adopt OpenTelemetry tracing, the **trace ID** plays this role (and W3C `traceparent` headers propagate it). Many teams log the trace ID instead of, or in addition to, a separate request ID.',
    where:
      'Heroku-style routers, AWS ALB (`X-Amzn-Trace-Id`), Nginx (`$request_id`), API gateways and libraries like `asgi-correlation-id` all generate or forward such IDs.',
    analogy:
      'A parcel tracking number. The parcel passes through many depots (services); each scan (log line) records the same number, so you can follow its whole journey.',
    explanation: [
      {
        heading: 'Why ContextVar and not a global variable',
        body: 'A global would be overwritten by concurrent requests. A `ContextVar` gives each request (each asyncio task, and threads started via the context-copying thread pool) its own value. `reset(token)` restores the previous value after the request.',
      },
      {
        heading: 'Propagating downstream',
        body: '```python\nasync with httpx.AsyncClient() as client:\n    await client.get(url, headers={"X-Request-ID": request_id_var.get()})\n```\nOr set it once with an httpx event hook on a shared client.',
      },
      {
        heading: 'Trust and format',
        body: 'Validate incoming IDs (length, allowed characters) before trusting them so clients cannot inject huge or malicious values into your logs.',
      },
    ],
    visual: {
      type: 'sequence',
      title: 'One request ID across services',
      actors: [
        { id: 'client', label: 'Client', icon: 'Globe', color: 'sky' },
        { id: 'gw', label: 'Gateway', icon: 'Shield', color: 'violet' },
        { id: 'orders', label: 'orders-service', icon: 'Server', color: 'emerald' },
        { id: 'pay', label: 'payments-service', icon: 'CreditCard', color: 'amber' },
        { id: 'logs', label: 'Log store', icon: 'FileText', color: 'slate' },
      ],
      steps: [
        { from: 'client', to: 'gw', label: 'POST /checkout', detail: 'No ID yet.' },
        { from: 'gw', to: 'orders', label: 'X-Request-ID: abc123', detail: 'The gateway generates the ID and forwards it.' },
        { from: 'orders', to: 'logs', label: '[abc123] checkout started', detail: 'Every log line from orders includes the ID automatically.' },
        { from: 'orders', to: 'pay', label: 'X-Request-ID: abc123', detail: 'orders forwards the same header when calling payments.' },
        { from: 'pay', to: 'logs', label: '[abc123] card declined', detail: 'payments logs with the same ID.', error: true },
        { from: 'orders', to: 'client', label: '402 + X-Request-ID: abc123', detail: 'The client (and support) can quote the ID; one search shows both services’ lines.' },
      ],
    },
    examples: [
      {
        id: 'request-id-middleware',
        title: 'Request ID middleware with contextvars',
        language: 'python',
        filename: 'reqid.py',
        code: `import logging
import sys
import uuid
from contextvars import ContextVar

from fastapi import FastAPI, Request

# One "slot" per request context. async-safe: each request sees its own value.
request_id_var: ContextVar[str] = ContextVar("request_id", default="-")


class RequestIdFilter(logging.Filter):
    def filter(self, record: logging.LogRecord) -> bool:
        record.request_id = request_id_var.get()  # stamp every log line
        return True


handler = logging.StreamHandler(sys.stdout)
handler.addFilter(RequestIdFilter())
handler.setFormatter(logging.Formatter("%(levelname)s [%(request_id)s] %(name)s: %(message)s"))
logging.basicConfig(level=logging.INFO, handlers=[handler])
log = logging.getLogger("orders")

app = FastAPI()


@app.middleware("http")
async def request_id_middleware(request: Request, call_next):
    # Reuse the caller's id (from a gateway / other service) or create one
    request_id = request.headers.get("X-Request-ID") or uuid.uuid4().hex[:12]
    token = request_id_var.set(request_id)
    try:
        response = await call_next(request)
    finally:
        request_id_var.reset(token)
    response.headers["X-Request-ID"] = request_id  # give it back to the client
    return response


def charge_card(amount: float) -> None:
    log.info("charging card amount=%.2f", amount)  # no request_id argument needed!


@app.post("/checkout")
def checkout(amount: float):
    log.info("checkout started")
    charge_card(amount)
    log.info("checkout finished")
    return {"ok": True, "request_id": request_id_var.get()}`,
        lineByLine: [
          { lines: '9', text: 'A ContextVar with default "-" for log lines outside any request (startup).' },
          { lines: '12-15', text: 'The filter copies the current request ID onto every LogRecord passing through the handler.' },
          { lines: '18-22', text: 'Configure the root logger with that filter and a format that prints `[request_id]`. In production use the JSON formatter from m16 and add `request_id` as a field.' },
          { lines: '27-37', text: 'Middleware: take the incoming header or generate an ID, set the ContextVar for the duration of the request, always reset it, and echo it in the response.' },
          { lines: '40-41', text: 'A deep helper function logs without knowing anything about requests, yet its line carries the ID.' },
          { lines: '44-49', text: 'A sync endpoint (runs in the thread pool); the context is copied there, so the ID is still visible.' },
        ],
        executionSteps: [
          'A request arrives with or without X-Request-ID.',
          'The middleware sets request_id_var for this request’s context.',
          'checkout and charge_card log; the filter stamps each record with the ID.',
          'The response gets an X-Request-ID header; the ContextVar is reset.',
        ],
        run: 'python reqid_test.py   # one call with X-Request-ID: abc123, one without',
        output: `INFO [abc123] orders: checkout started
INFO [abc123] orders: charging card amount=25.00
INFO [abc123] orders: checkout finished
response header: abc123
INFO [948a7b460bb5] orders: checkout started
INFO [948a7b460bb5] orders: charging card amount=10.00
INFO [948a7b460bb5] orders: checkout finished
response header: 948a7b460bb5`,
        outputNote: 'Real output; the generated ID differs per run. TestClient’s own httpx INFO lines were filtered out of this listing.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Storing the request ID in a global variable or on the app object.',
        why: 'Concurrent requests overwrite each other; logs get the wrong IDs.',
        fix: 'Use a ContextVar (or request.state for code that has the request).',
      },
      {
        mistake: 'Generating a new ID in every service.',
        why: 'The chain breaks; you cannot follow a request across services.',
        fix: 'Reuse the incoming header; generate only at the edge.',
      },
    ],
    bestPractices: [
      'Generate IDs at the edge (gateway/load balancer or first service).',
      'Include the ID in error responses so users can report it.',
      'Log in JSON with `request_id`, `service`, `env` fields; ship to one central store.',
    ],
    realWorld:
      'A customer reports "checkout failed" with the ID shown on the error page. Support searches the log store for it and immediately sees the payments-service line "card declined: insufficient funds", without involving engineers.',
    quiz: [
      {
        question: 'Why use a ContextVar for the request ID?',
        options: ['It is faster than a dict', 'Each concurrent request context sees its own value', 'It persists across restarts', 'It encrypts the value'],
        answer: 1,
        explanation: 'Context-local storage avoids cross-request leaks.',
      },
      {
        question: 'What should a service do with an incoming X-Request-ID?',
        options: ['Ignore it', 'Reuse it (after validation) and forward it downstream', 'Replace it always', 'Return 400'],
        answer: 1,
        explanation: 'Keep one ID for the whole chain.',
      },
      {
        question: 'How do deep helper functions get the ID into logs?',
        options: ['Every function takes a request_id parameter', 'A logging filter reads the ContextVar automatically', 'They query the database', 'They cannot'],
        answer: 1,
        explanation: 'That is the point of the filter.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'observability-opentelemetry',
    moduleId: 'm17',
    groupId: 'm17-environments',
    title: 'Observability: Logs, Metrics, Traces and OpenTelemetry',
    summary: 'The three signals that let you understand a running system, and OpenTelemetry as the standard way to produce them.',
    kind: 'concept',
    difficulty: 'industry',
    estimatedMinutes: 25,
    prerequisites: ['production-logging', 'production-monitoring', 'logging-architecture'],
    related: ['microservices', 'distributed-systems-fundamentals', 'performance-optimization'],
    keywords: ['observability', 'opentelemetry', 'otel', 'tracing', 'span', 'trace id', 'jaeger', 'tempo', 'OTLP', 'collector', 'three pillars'],
    learningObjectives: [
      'Distinguish logs, metrics and traces and what question each answers',
      'Explain traces and spans',
      'Instrument FastAPI with OpenTelemetry (auto + manual spans)',
      'Describe the OTel collector/exporter pipeline',
    ],
    what:
      '**Observability** is how well you can understand what is happening inside a system from the data it emits, including problems you did not predict. Three main signals:\n\n- **Logs**: detailed events ("payment declined for order 42").\n- **Metrics**: numbers over time ("p95 latency = 320 ms", "5xx rate = 0.4 %").\n- **Traces**: the path of **one request** through the system as a tree of timed **spans** (HTTP handler → DB query → call to another service), all sharing a **trace ID**.\n\n**OpenTelemetry (OTel)** is the open, vendor-neutral standard (CNCF project) with APIs, SDKs and a wire protocol (**OTLP**) for producing all three, sendable to any backend (Jaeger, Grafana Tempo, Honeycomb, Datadog, cloud monitoring).',
    why:
      'Metrics tell you *something* is wrong (latency spiked), traces tell you *where* (the `db.load_order` span takes 900 ms in service B), and logs tell you *why* (the error message). In microservices, traces are often the only practical way to see where time goes across many hops. OTel avoids lock-in: instrument once, switch backends by configuration.',
    how:
      '1. At startup configure a **TracerProvider** with a resource (`service.name`) and an **exporter** (OTLP to a collector in production).\n2. **Auto-instrumentation** (`FastAPIInstrumentor`, plus SQLAlchemy, httpx, Redis instrumentors) creates spans for every request/query/call.\n3. **Manual spans** (`tracer.start_as_current_span("pricing.calculate")`) mark interesting business steps, with attributes like `order.id`.\n4. **Context propagation**: instrumented HTTP clients add the W3C `traceparent` header; the next service continues the same trace.\n5. An **OTel Collector** receives, batches, samples and forwards data to backends.\n6. Correlate: put the trace ID into log records so you can jump from a log line to its trace.',
    when:
      'Traces become very valuable with several services or complex request paths; metrics and logs from day one.',
    whenNot:
      'Recording 100 % of traces at high traffic is expensive; use **sampling** (e.g. keep 10 %, plus all errors). Do not put personal data or secrets in span attributes.',
    where:
      'Most observability vendors now accept OTLP natively; cloud platforms (Azure Monitor, Google Cloud Trace, AWS X-Ray via ADOT) support OTel.',
    analogy:
      'A hospital: metrics are vital signs on the monitor (heart rate, temperature), logs are the nurses’ notes, and a trace is the patient’s timeline through reception → triage → X-ray → doctor, with how long each step took.',
    explanation: [
      {
        heading: 'Production configuration sketch',
        body: '```python\nfrom opentelemetry.exporter.otlp.proto.http.trace_exporter import OTLPSpanExporter\nfrom opentelemetry.sdk.trace.export import BatchSpanProcessor\n\nprovider.add_span_processor(BatchSpanProcessor(OTLPSpanExporter()))\n# endpoint via env: OTEL_EXPORTER_OTLP_ENDPOINT=http://otel-collector:4318\n```\n`BatchSpanProcessor` sends spans in the background; the in-memory exporter in the example below is only for demonstrations and tests. Zero-code alternative: `opentelemetry-instrument fastapi run app/main.py` with environment variables.',
      },
      {
        heading: 'Spans and trace trees',
        body: 'A **span** has a name, start/end time, attributes and a parent. The root span is usually the incoming HTTP request; children are DB queries, outgoing calls and manual spans. Backends draw them as a waterfall so the slowest part is obvious.',
      },
    ],
    visual: {
      type: 'pipeline',
      title: 'Telemetry pipeline with OpenTelemetry',
      stages: [
        { id: 'app', label: 'FastAPI + OTel SDK', icon: 'Server', color: 'emerald', detail: 'Instrumentation creates spans, metrics and logs; resource attributes identify the service.' },
        { id: 'export', label: 'OTLP exporter', icon: 'Send', color: 'sky', detail: 'Batches telemetry and sends it over OTLP (HTTP/gRPC).' },
        { id: 'collector', label: 'OTel Collector', icon: 'Filter', color: 'violet', detail: 'Receives from many services; batches, samples, removes sensitive attributes, routes.' },
        { id: 'backends', label: 'Backends', icon: 'Database', color: 'orange', detail: 'Traces → Jaeger/Tempo; metrics → Prometheus; logs → Loki; or one vendor for all.' },
        { id: 'ui', label: 'Dashboards & alerts', icon: 'Activity', color: 'rose', detail: 'Grafana or vendor UI: jump from an alert to a trace to its logs.' },
      ],
    },
    examples: [
      {
        id: 'otel-fastapi',
        title: 'Auto-instrumented FastAPI with manual child spans',
        language: 'python',
        filename: 'otel_app.py',
        code: `import time

from fastapi import FastAPI
from opentelemetry import trace
from opentelemetry.instrumentation.fastapi import FastAPIInstrumentor
from opentelemetry.sdk.resources import Resource
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import SimpleSpanProcessor
from opentelemetry.sdk.trace.export.in_memory_span_exporter import InMemorySpanExporter

# 1) Configure the SDK once at startup. In production you would use an
#    OTLPSpanExporter that sends spans to a collector (Jaeger, Tempo, Honeycomb...).
exporter = InMemorySpanExporter()
provider = TracerProvider(resource=Resource.create({"service.name": "orders-api"}))
provider.add_span_processor(SimpleSpanProcessor(exporter))
trace.set_tracer_provider(provider)
tracer = trace.get_tracer("orders")

app = FastAPI()


@app.get("/orders/{order_id}")
def get_order(order_id: int):
    # 2) Manual child spans around interesting work
    with tracer.start_as_current_span("db.load_order") as span:
        span.set_attribute("order.id", order_id)
        time.sleep(0.02)  # pretend SQL query
    with tracer.start_as_current_span("pricing.calculate"):
        time.sleep(0.01)
    return {"order_id": order_id}


# 3) Automatic span for every HTTP request
FastAPIInstrumentor.instrument_app(app)`,
        lineByLine: [
          { lines: '4-9', text: 'OTel API + SDK + the FastAPI instrumentation (`pip install opentelemetry-sdk opentelemetry-instrumentation-fastapi`).' },
          { lines: '13-17', text: 'Set up a tracer provider named `orders-api`. The in-memory exporter lets us print spans; production uses OTLP + BatchSpanProcessor.' },
          { lines: '25-27', text: 'A manual span with an attribute, nested under the current request span automatically.' },
          { lines: '28-29', text: 'Another child span for business logic.' },
          { lines: '34', text: 'Instrument the app: each request gets a root server span (plus small internal ASGI send spans).' },
        ],
        run: 'python otel_test.py   # one request, then prints finished spans sorted by start time',
        output: `spans in this trace: 5 | distinct trace ids: 1
GET /orders/{order_id}         36.2 ms  parent=root
db.load_order                  24.0 ms  parent=yes
pricing.calculate              10.1 ms  parent=yes
GET /orders/{order_id} http send    0.0 ms  parent=yes
GET /orders/{order_id} http send    0.0 ms  parent=yes`,
        outputNote: 'Real output (opentelemetry-sdk 1.46, instrumentation 0.67b1). All spans share one trace ID; the waterfall shows the DB step takes most of the time. Durations vary per run.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using raw URLs (with ids) as span names.',
        why: 'High-cardinality names break grouping in backends.',
        fix: 'Use route templates (the FastAPI instrumentor does) and put ids in attributes.',
      },
      {
        mistake: 'Not propagating context in outgoing calls.',
        why: 'Each service starts a new trace; the end-to-end picture is lost.',
        fix: 'Instrument httpx/requests or forward `traceparent`.',
      },
      {
        mistake: 'SimpleSpanProcessor in production.',
        why: 'It exports synchronously on the request path, adding latency.',
        fix: 'Use BatchSpanProcessor.',
      },
    ],
    bestPractices: [
      'Name services consistently (`service.name`, `deployment.environment`).',
      'Sample intelligently; always keep error traces.',
      'Link logs and traces via the trace ID.',
      'Instrument the database and HTTP clients, not only the framework.',
    ],
    realWorld:
      'p95 latency of `/checkout` doubles. The trace waterfall shows the inventory-service call now takes 600 ms; its own spans reveal an N+1 query introduced that morning. Logs linked to the trace show the exact SQL.',
    quiz: [
      {
        question: 'Which signal shows the path and timing of one request across services?',
        options: ['Metrics', 'Logs', 'Traces', 'Backups'],
        answer: 2,
        explanation: 'Traces are trees of spans for a single request.',
      },
      {
        question: 'What is OpenTelemetry?',
        options: ['A database', 'A vendor-neutral standard and SDKs for logs, metrics and traces', 'A cloud provider', 'A Python web framework'],
        answer: 1,
        explanation: 'Instrument once, export anywhere.',
      },
      {
        question: 'In the demo, how many trace IDs did the five spans have?',
        options: ['5', '2', '1', '0'],
        answer: 2,
        explanation: 'All spans of one request belong to one trace.',
      },
    ],
  },
];
