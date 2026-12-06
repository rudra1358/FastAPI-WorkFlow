import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'lifespan-events',
    moduleId: 'm14',
    groupId: 'm14-app',
    title: 'Lifespan Events',
    summary: 'Run setup code once before the first request and cleanup code once at shutdown, with a single lifespan function.',
    kind: 'concept',
    difficulty: 'advanced',
    estimatedMinutes: 25,
    prerequisites: ['python-async-await', 'first-endpoint'],
    related: ['startup-shutdown-management', 'loading-models-lifespan', 'scheduled-jobs', 'redis-integration'],
    keywords: ['lifespan', 'startup', 'shutdown', 'asynccontextmanager', 'on_event', 'yield', 'load model once'],
    learningObjectives: [
      'Explain what happens at application startup and shutdown',
      'Write a lifespan function with @asynccontextmanager and yield',
      'Trigger lifespan in tests with `with TestClient(app)`',
      'Know why @app.on_event is deprecated',
    ],
    what:
      'The **lifespan** of an application is the time between the server starting it and stopping it. FastAPI lets you hook into both ends with one function:\n\n```python\n@asynccontextmanager\nasync def lifespan(app: FastAPI):\n    # startup code (runs once)\n    yield\n    # shutdown code (runs once)\n\napp = FastAPI(lifespan=lifespan)\n```\n\nEverything **before** `yield` runs before the first request is accepted; everything **after** `yield` runs when the server shuts down.',
    why:
      'Some things are expensive or must exist exactly once: loading a 500 MB ML model, opening a database connection pool, creating an HTTP client, starting a scheduler. Doing that per request would be slow; doing it at import time is hard to control and test. Shutdown code makes sure connections are closed and data flushed cleanly.',
    how:
      '1. Uvicorn imports your module and creates the app.\n2. It sends the ASGI **lifespan startup** event. FastAPI enters your context manager and runs the code up to `yield`.\n3. Only after startup succeeds does the server start accepting requests. If startup raises an exception, the server does not start.\n4. Requests are served while your function is "paused" at `yield`.\n5. On shutdown (Ctrl+C, SIGTERM from Docker/Kubernetes) the server sends **lifespan shutdown**; FastAPI resumes after `yield` and runs your cleanup.',
    when:
      'Loading ML models, creating DB engines/pools, Redis clients, `httpx.AsyncClient`, warming caches, starting/stopping schedulers or background consumers.',
    whenNot:
      'Per-request resources (a DB session for one request) belong in dependencies with `yield`, not in lifespan. Very slow startups can make health checks fail; keep startup reasonably quick or report readiness separately.',
    where:
      'Every serious FastAPI service: ML inference APIs load the model in lifespan, most apps create their database engine and HTTP clients there.',
    analogy:
      'Opening and closing a shop. Before the doors open you switch on the lights and fill the cash register (startup). During the day you serve customers (requests). After closing you count the money and lock up (shutdown). You do not switch the lights on for every customer.',
    explanation: [
      {
        heading: 'Why a context manager?',
        body: 'Using one function with `yield` keeps setup and cleanup together, and variables created during startup are still available after `yield`. Wrap the `yield` in `try/finally` if cleanup must run even when startup partly failed.',
      },
      {
        heading: 'Lifespan and tests',
        body: '`TestClient(app)` alone does **not** run lifespan. Use it as a context manager: `with TestClient(app) as client:` — startup runs on entering the block, shutdown on leaving. `httpx.AsyncClient` with `ASGITransport` never runs lifespan by itself (see m15).',
      },
      {
        heading: 'Multiple workers',
        body: 'Each worker process (`--workers 4`) runs its own lifespan, so a model is loaded 4 times (4× memory) and a scheduler runs 4 times. Plan memory and singleton jobs accordingly.',
      },
    ],
    visual: {
      type: 'custom',
      title: 'Load once at startup, use on every request',
      caption: 'The lifespan function loads expensive resources before traffic arrives.',
      component: 'lifespan-model-loading',
    },
    syntax: '@asynccontextmanager\nasync def lifespan(app: FastAPI):\n    ...  # startup\n    yield\n    ...  # shutdown\n\napp = FastAPI(lifespan=lifespan)',
    examples: [
      {
        id: 'lifespan-basic',
        title: 'Load a (fake) model at startup, release it at shutdown',
        language: 'python',
        filename: 'main.py',
        code: `from contextlib import asynccontextmanager

from fastapi import FastAPI

fake_model = {}


def load_model() -> dict:
    print("loading model (slow, done once)...")
    return {"name": "sentiment-v1", "threshold": 0.5}


@asynccontextmanager
async def lifespan(app: FastAPI):
    # --- startup: runs once, before the first request ---
    fake_model.update(load_model())
    print("startup complete")
    yield  # the app serves requests while paused here
    # --- shutdown: runs once, when the server stops ---
    fake_model.clear()
    print("shutdown: resources released")


app = FastAPI(lifespan=lifespan)


@app.get("/model")
def model_info():
    return fake_model


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    print("before TestClient block")
    with TestClient(app) as client:  # 'with' triggers startup/shutdown
        print("GET /model ->", client.get("/model").json())
    print("after block, model =", fake_model)`,
        lineByLine: [
          { lines: '1', text: '`asynccontextmanager` turns an async generator function into an async context manager.' },
          { lines: '5', text: 'A module-level dict to hold the loaded "model" (next topic shows the cleaner app.state approach).' },
          { lines: '13-21', text: 'The lifespan function: startup code, `yield`, shutdown code.' },
          { lines: '24', text: 'Register it with `FastAPI(lifespan=lifespan)`.' },
          { lines: '33-36', text: 'The `with` block runs startup on entry and shutdown on exit, so the prints appear in that order.' },
        ],
        executionSteps: [
          'The server (here TestClient) sends the lifespan startup event.',
          'FastAPI runs `lifespan` up to `yield`: the model is loaded and "startup complete" printed.',
          'Requests are served; `/model` returns the loaded dict.',
          'On shutdown FastAPI resumes after `yield`, clears the model and prints the shutdown message.',
        ],
        run: 'python main.py',
        output: `before TestClient block
loading model (slow, done once)...
startup complete
GET /model -> {'name': 'sentiment-v1', 'threshold': 0.5}
shutdown: resources released
after block, model = {}`,
        outputNote: 'Real output from FastAPI 0.165.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Calling `TestClient(app).get(...)` without `with` and wondering why the model is missing.',
        why: 'Lifespan only runs when TestClient is used as a context manager.',
        fix: '`with TestClient(app) as client:`.',
      },
      {
        mistake: 'Loading the model inside the endpoint.',
        why: 'Every request pays the loading cost (seconds) and memory spikes.',
        fix: 'Load once in lifespan; reuse it in requests.',
      },
      {
        mistake: 'Mixing `lifespan=` with `@app.on_event` handlers.',
        why: 'When a lifespan is given, on_event handlers are not used; and on_event is deprecated anyway.',
        fix: 'Move all startup/shutdown code into the lifespan function.',
      },
    ],
    bestPractices: [
      'Put all app-wide resources in lifespan and clean them up after `yield`.',
      'Use `try/finally` around `yield` for guaranteed cleanup.',
      'Store resources on `app.state` (next topic) instead of globals.',
      'Fail fast: let startup raise if a required resource is unavailable.',
    ],
    realWorld:
      'A fraud-detection API loads a 300 MB gradient-boosting model and a feature-store client in lifespan. Kubernetes only routes traffic after the readiness probe passes (i.e. after startup), and on rolling updates SIGTERM triggers the shutdown part, which flushes buffered prediction logs.',
    quiz: [
      {
        question: 'When does the code before `yield` in lifespan run?',
        options: ['On every request', 'Once, before the app accepts requests', 'Once, at shutdown', 'Only in tests'],
        answer: 1,
        explanation: 'It is startup code.',
      },
      {
        question: 'How do you make TestClient run lifespan?',
        options: ['TestClient(app, lifespan=True)', 'with TestClient(app) as client:', 'app.startup()', 'It always runs'],
        answer: 1,
        explanation: 'Entering the context runs startup; leaving runs shutdown.',
      },
      {
        question: 'With `uvicorn --workers 4`, how many times does lifespan startup run?',
        options: ['1', '4', '0', 'Once per request'],
        answer: 1,
        explanation: 'Each worker is a separate process with its own app and lifespan.',
      },
    ],
    legacyNote:
      'Older code uses `@app.on_event("startup")` and `@app.on_event("shutdown")`. They still work in FastAPI 0.165 but emit a `DeprecationWarning` ("on_event is deprecated, use lifespan event handlers instead"). Lifespan keeps setup and cleanup in one place and shares variables between them.',
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'startup-shutdown-management',
    moduleId: 'm14',
    groupId: 'm14-app',
    title: 'Startup & Shutdown Management with app.state',
    summary: 'Keep shared resources (settings, HTTP clients, pools) on app.state or in lifespan state, and hand them to endpoints through dependencies.',
    kind: 'pattern',
    difficulty: 'advanced',
    estimatedMinutes: 25,
    prerequisites: ['lifespan-events', 'depends'],
    related: ['external-api-integrations', 'redis-integration', 'configuration-management', 'testing-with-dependency-overrides'],
    keywords: ['app.state', 'request.app.state', 'lifespan state', 'shared resources', 'graceful shutdown', 'on_event'],
    learningObjectives: [
      'Store resources on app.state during startup and read them in requests',
      'Wrap access in a dependency so tests can override it',
      'Use lifespan state (yield a dict) and request.state',
      'Close resources reliably with try/finally and understand graceful shutdown',
    ],
    what:
      '`app.state` is a simple attribute bag on the application object. During startup you can do `app.state.http = httpx.AsyncClient()`, and in any request read it via `request.app.state.http`.\n\nAlternatively the lifespan can `yield` a dict (**lifespan state**); each request then sees those values on `request.state`.',
    why:
      'Global variables make code hard to test and to reason about ("who set this, when?"). Attaching resources to the app ties them to its lifecycle: created at startup, available during requests, closed at shutdown. Wrapping access in a dependency means tests can swap the resource with `app.dependency_overrides`.',
    how:
      '1. In the lifespan startup part, create resources and assign them to `app.state.<name>`.\n2. Write tiny dependencies: `def get_http(request: Request): return request.app.state.http`.\n3. Endpoints declare `http: Annotated[httpx.AsyncClient, Depends(get_http)]`.\n4. After `yield` (inside `finally`), close the resources.\n5. On SIGTERM the server stops accepting new connections, waits for in-flight requests (graceful shutdown), then runs your shutdown code.',
    when:
      'Any app-wide resource: settings objects, HTTP clients, Redis/DB pools, ML models, feature flags clients.',
    whenNot:
      'Per-request data (current user, DB session) → dependencies. Mutable shared data written by requests (counters, caches) → be careful: it is per-process and not shared between workers.',
    where:
      'Production FastAPI services almost always have a `lifespan` that fills `app.state` with an engine, an HTTP client and settings.',
    analogy:
      'The shop\'s back office: tools (the card machine, the phone) are set up when the shop opens and placed in a known drawer (`app.state`). Staff (endpoints) take them from the drawer when needed rather than buying a new phone per customer.',
    explanation: [
      {
        heading: 'Graceful shutdown in production',
        body: 'Docker/Kubernetes send **SIGTERM** before killing a container. Uvicorn then stops accepting new connections, lets running requests finish (`--timeout-graceful-shutdown` seconds), and runs the lifespan shutdown. Keep shutdown fast (closing pools, flushing logs) — the orchestrator will **SIGKILL** after its grace period (30 s by default in Kubernetes).',
      },
      {
        heading: 'Lifespan state vs app.state',
        body: '- `app.state.x = ...`: simple, accessible anywhere you have the app (`request.app.state.x`).\n- `yield {"x": ...}`: values are copied into each request\'s `request.state` (a shallow copy of the dict, so the objects themselves are shared). Keeps state scoped to the lifespan; FastAPI/Starlette recommend it for new code.\n\nBoth are fine; pick one style per project.',
      },
    ],
    examples: [
      {
        id: 'app-state-http',
        title: 'Settings and a shared HTTP client on app.state',
        language: 'python',
        filename: 'state.py',
        code: `from contextlib import asynccontextmanager
from typing import Annotated

import httpx
from fastapi import Depends, FastAPI, Request


class Settings:
    app_name = "Orders API"
    db_url = "sqlite:///./app.db"


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.settings = Settings()
    app.state.http = httpx.AsyncClient(timeout=5.0)  # one shared client
    print("startup: client open =", not app.state.http.is_closed)
    try:
        yield
    finally:
        await app.state.http.aclose()
        print("shutdown: client closed =", app.state.http.is_closed)


app = FastAPI(lifespan=lifespan)


def get_http(request: Request) -> httpx.AsyncClient:
    return request.app.state.http


@app.get("/info")
async def info(request: Request, http: Annotated[httpx.AsyncClient, Depends(get_http)]):
    return {"app": request.app.state.settings.app_name, "client_timeout": http.timeout.read}


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    with TestClient(app) as client:
        print(client.get("/info").json())`,
        lineByLine: [
          { lines: '8-10', text: 'A stand-in settings class (real projects use pydantic-settings).' },
          { lines: '15-16', text: 'Create resources once and attach them to app.state.' },
          { lines: '18-22', text: '`try/finally` guarantees the client is closed even if something fails while serving.' },
          { lines: '28-29', text: 'A dependency that hands out the shared client — tests can override it.' },
          { lines: '32-34', text: 'The endpoint uses the dependency and reads settings from `request.app.state`.' },
        ],
        run: 'python state.py',
        output: `startup: client open = True
{'app': 'Orders API', 'client_timeout': 5.0}
shutdown: client closed = True`,
        outputNote: 'Real output from FastAPI 0.165 and httpx 0.29.',
      },
      {
        id: 'lifespan-state-dict',
        title: 'Lifespan state: yield a dict, read request.state',
        language: 'python',
        filename: 'lifespan_state.py',
        code: `from contextlib import asynccontextmanager

from fastapi import FastAPI, Request


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield {"greeting": "hello from lifespan state"}


app = FastAPI(lifespan=lifespan)


@app.get("/")
def root(request: Request):
    return {"greeting": request.state.greeting}


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    with TestClient(app) as c:
        print(c.get("/").json())`,
        lineByLine: [
          { lines: '8', text: 'Yield a dict instead of nothing; its keys become attributes of `request.state` for every request.' },
          { lines: '16', text: 'Read the value per request.' },
        ],
        run: 'python lifespan_state.py',
        output: `{'greeting': 'hello from lifespan state'}`,
        outputNote: 'Real output.',
      },
      {
        id: 'on-event-legacy',
        title: 'Legacy style (deprecated): @app.on_event',
        language: 'python',
        filename: 'legacy.py',
        description: 'You will still see this in older tutorials and codebases. It works, but FastAPI 0.165 warns about it.',
        code: `from fastapi import FastAPI

app = FastAPI()


@app.on_event("startup")
async def startup():
    print("old-style startup")`,
        output: `DeprecationWarning:
        on_event is deprecated, use lifespan event handlers instead.

        Read more about it in the
        [FastAPI docs for Lifespan Events](https://fastapi.tiangolo.com/advanced/events/).
old-style startup`,
        outputNote: 'Real warning text from FastAPI 0.165 (file path prefix removed), shown with warnings enabled.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Creating a new `httpx.AsyncClient()` inside every request.',
        why: 'No connection reuse: every call does a new TCP + TLS handshake, which is slow and can exhaust sockets.',
        fix: 'Create one client in lifespan, share it via app.state.',
      },
      {
        mistake: 'Accessing `app.state.x` directly everywhere.',
        why: 'Hard to replace in tests.',
        fix: 'Access through a small dependency function and override it in tests.',
      },
      {
        mistake: 'Very slow shutdown (waiting minutes for tasks).',
        why: 'The orchestrator kills the process after its grace period; cleanup is cut off.',
        fix: 'Keep shutdown short; move long work to a durable queue.',
      },
    ],
    bestPractices: [
      'One lifespan, one place for all shared resources.',
      'Always close what you open (`try/finally`).',
      'Expose resources via dependencies.',
      'Treat app.state as read-mostly; do not store per-user data there.',
    ],
    realWorld:
      'A payments service creates a SQLAlchemy async engine, a Redis pool and an `httpx.AsyncClient` (for the card processor) in lifespan, stores them on app.state, and exposes `get_db`, `get_redis`, `get_processor_client` dependencies. Integration tests override `get_processor_client` with a client using `httpx.MockTransport`.',
    quiz: [
      {
        question: 'How does an endpoint reach `app.state.http`?',
        options: ['import app.state', 'request.app.state.http (via a Request parameter or dependency)', 'Depends(app.state)', 'It cannot'],
        answer: 1,
        explanation: 'The Request object knows its app.',
      },
      {
        question: 'Why wrap app.state access in a dependency?',
        options: ['It is faster', 'Tests can replace it with app.dependency_overrides', 'It is required by FastAPI', 'To make it async'],
        answer: 1,
        explanation: 'Dependencies are the seam for test overrides.',
      },
      {
        question: 'What does a container orchestrator send first when stopping your app?',
        options: ['SIGKILL', 'SIGTERM', 'HTTP DELETE /', 'Nothing'],
        answer: 1,
        explanation: 'SIGTERM triggers graceful shutdown and your lifespan cleanup; SIGKILL comes later if it takes too long.',
      },
    ],
    legacyNote:
      '`@app.on_event("startup")` / `@app.on_event("shutdown")` are deprecated in favour of `lifespan`. With on_event, setup and teardown were two unrelated functions that had to communicate through globals.',
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'custom-openapi-docs',
    moduleId: 'm14',
    groupId: 'm14-app',
    title: 'Custom OpenAPI Documentation',
    summary: 'Give your API a proper title, description, version and grouped tags, move or hide /docs, and post-process the OpenAPI schema.',
    kind: 'practice',
    difficulty: 'advanced',
    estimatedMinutes: 25,
    prerequisites: ['automatic-docs', 'apirouter'],
    related: ['api-versioning', 'swagger-ui'],
    keywords: ['openapi', 'swagger', 'redoc', 'docs_url', 'openapi_tags', 'summary', 'description', 'deprecated', 'include_in_schema', 'get_openapi'],
    learningObjectives: [
      'Set API metadata: title, summary, description, version, contact, license',
      'Group endpoints with tags and describe them with openapi_tags',
      'Document individual endpoints (summary, description, deprecated, hide from schema)',
      'Move or disable docs URLs and customise the schema with app.openapi',
    ],
    what:
      'FastAPI generates an **OpenAPI schema** (a JSON description of all your endpoints) at `/openapi.json` and two documentation UIs: **Swagger UI** at `/docs` and **ReDoc** at `/redoc`. Everything in them can be customised: app metadata, tag groups, per-endpoint texts, URLs, and the raw schema itself.',
    why:
      'Your docs are the first thing other developers (frontend team, partners, future you) see. Clear titles, descriptions and grouped tags make an API self-explanatory. Client SDK generators also read the schema, so good metadata means better generated code. In production you may want to hide or protect the docs.',
    how:
      '1. **App metadata** → arguments of `FastAPI(title=..., summary=..., description=..., version=..., contact=..., license_info=...)`. The description supports Markdown.\n2. **Tags** → `tags=["users"]` on routes/routers; `openapi_tags=[{"name": "users", "description": ...}]` describes them and fixes their order.\n3. **Per endpoint** → `summary=`, `description=` (or the function docstring), `deprecated=True`, `include_in_schema=False`, `response_description=`.\n4. **URLs** → `docs_url="/documentation"`, `redoc_url=None` (disable), `openapi_url=None` (disables everything).\n5. **Custom schema** → replace `app.openapi` with a function that calls `get_openapi(...)`, edits the dict, and caches it in `app.openapi_schema`.',
    when:
      'Every API that other people use. Custom schema post-processing when you need vendor extensions (`x-logo`), extra servers, or to fix something generated.',
    whenNot:
      'Do not leave docs open on a private production API if your security policy forbids exposing the schema; disable them (`openapi_url=None`) or protect them with auth.',
    where:
      'Public APIs, internal platform APIs consumed by other teams, generating TypeScript clients (openapi-typescript, orval) for frontends.',
    analogy:
      'The menu of a restaurant. Same kitchen, but a good menu has a name, sections (starters, mains = tags), a clear description for each dish, and marks the dishes that are being discontinued.',
    explanation: [
      {
        heading: 'Disabling docs in production',
        body: '```python\nsettings = get_settings()\napp = FastAPI(\n    docs_url="/docs" if settings.show_docs else None,\n    redoc_url=None,\n    openapi_url="/openapi.json" if settings.show_docs else None,\n)\n```',
      },
      {
        heading: 'Docstrings as descriptions',
        body: 'If you do not pass `description=`, FastAPI uses the function\'s docstring (Markdown allowed). `summary=` sets the short line shown next to the path; without it FastAPI derives one from the function name (`list_users` → "List Users").',
      },
      {
        heading: 'Cache your custom schema',
        body: 'FastAPI calls `app.openapi()` whenever `/openapi.json` is requested. Store the result in `app.openapi_schema` and return it early, so the schema is built only once. When you build it yourself, pass every field you want to keep (contact, license, tags) — `get_openapi` only includes what you give it.',
      },
    ],
    examples: [
      {
        id: 'openapi-custom',
        title: 'Metadata, tags, endpoint docs, moved docs URL and a custom schema',
        language: 'python',
        filename: 'main.py',
        code: `from fastapi import FastAPI
from fastapi.openapi.utils import get_openapi

tags_metadata = [
    {"name": "users", "description": "Create and manage **users**."},
    {"name": "items", "description": "Products in the catalogue.",
     "externalDocs": {"description": "Item guide", "url": "https://example.com/items"}},
]

app = FastAPI(
    title="Shop API",
    summary="Backend for the demo shop.",
    description="Use this API to manage users and items.\\n\\n## Auth\\nSend a Bearer token.",
    version="2.3.0",
    contact={"name": "API team", "email": "api@example.com"},
    license_info={"name": "MIT", "identifier": "MIT"},
    openapi_tags=tags_metadata,
    docs_url="/documentation",   # Swagger UI moved here
    redoc_url=None,              # ReDoc disabled
)


@app.get("/users", tags=["users"], summary="List users",
         description="Returns every user. Supports no filters yet.")
def list_users():
    return []


@app.get("/items", tags=["items"], deprecated=True)
def list_items():
    """Old endpoint — use /v2/items instead."""
    return []


@app.get("/internal/health", include_in_schema=False)
def health():
    return {"ok": True}


def custom_openapi():
    if app.openapi_schema:          # cache: build only once
        return app.openapi_schema
    schema = get_openapi(
        title=app.title,
        version=app.version,
        summary=app.summary,
        description=app.description,
        routes=app.routes,
        tags=app.openapi_tags,
        contact=app.contact,
        license_info=app.license_info,
    )
    schema["info"]["x-logo"] = {"url": "https://example.com/logo.png"}
    app.openapi_schema = schema
    return app.openapi_schema


app.openapi = custom_openapi

if __name__ == "__main__":
    import json
    from fastapi.testclient import TestClient
    client = TestClient(app)
    spec = client.get("/openapi.json").json()
    print(json.dumps(spec["info"], indent=2))
    print("openapi:", spec["openapi"])
    print("paths:", list(spec["paths"]))
    print("items deprecated:", spec["paths"]["/items"]["get"]["deprecated"])
    print("users summary:", spec["paths"]["/users"]["get"]["summary"])
    print("tags:", [t["name"] for t in spec["tags"]])
    print("/docs ->", client.get("/docs").status_code, "| /documentation ->", client.get("/documentation").status_code, "| /redoc ->", client.get("/redoc").status_code)`,
        lineByLine: [
          { lines: '4-8', text: 'Tag descriptions (Markdown allowed) and an external docs link. The list order is the order in the UI.' },
          { lines: '10-20', text: 'App-level metadata, tag list, Swagger UI moved to /documentation, ReDoc disabled.' },
          { lines: '23-26', text: 'Explicit summary and description for one endpoint.' },
          { lines: '29-32', text: '`deprecated=True` shows the endpoint struck through; the docstring becomes its description.' },
          { lines: '35-37', text: '`include_in_schema=False` hides an internal route from the docs (it still works).' },
          { lines: '40-56', text: 'Custom schema: build it with get_openapi, add a vendor extension, cache it.' },
          { lines: '59', text: 'Replace the method FastAPI calls to produce /openapi.json.' },
        ],
        run: 'python main.py',
        output: `{
  "title": "Shop API",
  "summary": "Backend for the demo shop.",
  "description": "Use this API to manage users and items.\\n\\n## Auth\\nSend a Bearer token.",
  "contact": {
    "name": "API team",
    "email": "api@example.com"
  },
  "license": {
    "name": "MIT",
    "identifier": "MIT"
  },
  "version": "2.3.0",
  "x-logo": {
    "url": "https://example.com/logo.png"
  }
}
openapi: 3.1.0
paths: ['/users', '/items']
items deprecated: True
users summary: List users
tags: ['users', 'items']
/docs -> 404 | /documentation -> 200 | /redoc -> 404`,
        outputNote: 'Real output from FastAPI 0.165. /internal/health is missing from paths because it is excluded from the schema.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Building a custom schema without caching it.',
        why: 'It is regenerated on every /openapi.json request.',
        fix: 'Store it in `app.openapi_schema` and return early.',
      },
      {
        mistake: 'Calling `get_openapi` without contact/license/tags and losing them.',
        why: 'get_openapi only includes what you pass in.',
        fix: 'Pass `tags=app.openapi_tags`, `contact=app.contact`, `license_info=app.license_info`, etc.',
      },
      {
        mistake: 'Thinking `include_in_schema=False` protects an endpoint.',
        why: 'It only hides it from docs; anyone who knows the URL can call it.',
        fix: 'Protect sensitive routes with authentication.',
      },
    ],
    bestPractices: [
      'Use semantic versioning in `version` and update it on releases.',
      'Tag every router; describe tags in openapi_tags.',
      'Mark endpoints `deprecated=True` before removing them.',
      'Disable or protect docs on private production deployments.',
    ],
    realWorld:
      'A platform team publishes its OpenAPI schema in CI; the frontend repo runs `openapi-typescript` on it to regenerate typed API clients. Good tags and summaries turn directly into well-named client functions.',
    quiz: [
      {
        question: 'How do you disable ReDoc but keep Swagger UI?',
        options: ['docs_url=None', 'redoc_url=None', 'openapi_url=None', 'include_in_schema=False'],
        answer: 1,
        explanation: 'redoc_url=None removes only ReDoc. openapi_url=None would remove all docs.',
      },
      {
        question: 'What does `deprecated=True` on a route do?',
        options: ['Removes the route', 'Marks it as deprecated in the docs; it still works', 'Returns 410 Gone', 'Hides it'],
        answer: 1,
        explanation: 'It is documentation only.',
      },
      {
        question: 'Where does FastAPI take an endpoint description from if `description=` is not set?',
        options: ['The function name', 'The function docstring', 'The tag', 'Nowhere'],
        answer: 1,
        explanation: 'Docstrings become descriptions (Markdown supported).',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'api-versioning',
    moduleId: 'm14',
    groupId: 'm14-app',
    title: 'API Versioning',
    summary: 'Change your API without breaking existing clients: /v1 and /v2 routers, or a version header — and the trade-offs.',
    kind: 'decision',
    difficulty: 'advanced',
    estimatedMinutes: 20,
    prerequisites: ['apirouter', 'fastapi-headers'],
    related: ['custom-openapi-docs', 'project-structure'],
    keywords: ['versioning', '/v1', '/v2', 'breaking change', 'header versioning', 'Api-Version', 'deprecation', 'Sunset'],
    learningObjectives: [
      'Recognise breaking vs non-breaking changes',
      'Implement URL-prefix versioning with APIRouter',
      'Implement header-based versioning and compare the trade-offs',
      'Plan deprecation of an old version',
    ],
    what:
      '**API versioning** means running more than one version of your API contract at the same time, so old clients keep working while new clients use the improved one.\n\nCommon styles:\n- **URL prefix**: `/v1/users/1`, `/v2/users/1` (most common, easiest).\n- **Header**: `Api-Version: 2` (or a media type like `Accept: application/vnd.shop.v2+json`).\n- **Query parameter**: `/users/1?version=2` (rare).',
    why:
      'Mobile apps stay installed for months; partners integrate once and do not update often. If you rename a field (`name` → `first_name` + `last_name`), every old client breaks. Versioning lets you ship the change as v2 while v1 keeps answering the old way until clients migrate.',
    how:
      'URL versioning in FastAPI:\n1. Create one `APIRouter(prefix="/v1")` and one `APIRouter(prefix="/v2")`, usually in `app/api/v1/` and `app/api/v2/` packages.\n2. Implement endpoints per version (v2 can reuse v1 code and only change what differs).\n3. `app.include_router(v1)` and `app.include_router(v2)`.\n\nHeader versioning: read `api_version: Annotated[str, Header()]` and dispatch to the right implementation.',
    when:
      'Version only for **breaking** changes: removing/renaming fields or endpoints, changing types or meaning, changing required inputs. Adding an optional field or a new endpoint is not breaking — no new version needed.',
    whenNot:
      'Internal APIs where you control and deploy all clients together can often evolve without versions. Do not create a new version for every small change; each live version is code you must maintain and test.',
    where:
      'Stripe uses dated versions in a header (`Stripe-Version: 2024-06-20`); GitHub uses `X-GitHub-Api-Version`; many public APIs use `/v1` URLs (Twilio, OpenAI `/v1/...`).',
    analogy:
      'A bus company changing its route numbers: it keeps the old timetable running for a while (v1), prints the new one (v2), and announces when the old routes stop.',
    explanation: [
      {
        heading: 'URL prefix vs header: trade-offs',
        body: '**URL prefix (`/v2/...`)**\n- + Visible, easy to test in a browser/curl, easy to route in proxies, separate sections in /docs.\n- − The "same resource" has several URLs; clients must change URLs to upgrade.\n\n**Header (`Api-Version: 2`)**\n- + Clean, stable URLs; can default to a version per API key (Stripe style).\n- − Invisible in links/logs, harder to try in a browser, caches must vary on the header (`Vary: Api-Version`), OpenAPI shows one path with several behaviours.',
      },
      {
        heading: 'Deprecating an old version',
        body: '1. Mark old routes `deprecated=True` in OpenAPI.\n2. Add response headers such as `Deprecation: true` and `Sunset: <date>` (RFC 8594) so clients get warned.\n3. Log usage of v1 per client/API key and contact heavy users.\n4. Remove it after the announced date.',
      },
      {
        heading: 'Folder structure',
        body: '```text\napp/\n  api/\n    v1/\n      users.py   # router = APIRouter(prefix="/v1")\n    v2/\n      users.py   # router = APIRouter(prefix="/v2")\n  services/      # shared business logic used by both versions\n  main.py\n```\nKeep business logic in shared services; versions should differ only in the API layer (schemas and routes).',
      },
    ],
    examples: [
      {
        id: 'versioning-routers',
        title: 'v1/v2 routers plus header-based version selection',
        language: 'python',
        filename: 'main.py',
        code: `from typing import Annotated

from fastapi import APIRouter, FastAPI, Header, HTTPException

app = FastAPI(title="Users API")

v1 = APIRouter(prefix="/v1", tags=["v1"])
v2 = APIRouter(prefix="/v2", tags=["v2"])

USERS = {1: {"first": "Ada", "last": "Lovelace"}}


@v1.get("/users/{user_id}")
def get_user_v1(user_id: int):
    u = USERS[user_id]
    return {"id": user_id, "name": f"{u['first']} {u['last']}"}


@v2.get("/users/{user_id}")
def get_user_v2(user_id: int):
    u = USERS[user_id]
    return {"id": user_id, "first_name": u["first"], "last_name": u["last"]}


app.include_router(v1)
app.include_router(v2)


# Alternative: version chosen by a request header
@app.get("/users/{user_id}")
def get_user_by_header(user_id: int, api_version: Annotated[str, Header()] = "1"):
    if api_version == "1":
        return get_user_v1(user_id)
    if api_version == "2":
        return get_user_v2(user_id)
    raise HTTPException(400, f"Unknown API version {api_version}")


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    c = TestClient(app)
    print("GET /v1/users/1 ->", c.get("/v1/users/1").json())
    print("GET /v2/users/1 ->", c.get("/v2/users/1").json())
    print("GET /users/1 (Api-Version: 2) ->", c.get("/users/1", headers={"Api-Version": "2"}).json())
    print("GET /users/1 (no header) ->", c.get("/users/1").json())
    print("GET /users/1 (Api-Version: 9) ->", c.get("/users/1", headers={"Api-Version": "9"}).json())`,
        lineByLine: [
          { lines: '7-8', text: 'One router per version, each with its own prefix and docs tag.' },
          { lines: '13-16', text: 'v1 returns a single `name` field.' },
          { lines: '19-22', text: 'v2 splits it into `first_name` and `last_name` — a breaking change, hence a new version.' },
          { lines: '25-26', text: 'Both versions are mounted on the same app.' },
          { lines: '30-36', text: 'Header style: the `api_version` parameter reads the `Api-Version` header (underscores become hyphens), defaulting to 1.' },
        ],
        run: 'python main.py',
        output: `GET /v1/users/1 -> {'id': 1, 'name': 'Ada Lovelace'}
GET /v2/users/1 -> {'id': 1, 'first_name': 'Ada', 'last_name': 'Lovelace'}
GET /users/1 (Api-Version: 2) -> {'id': 1, 'first_name': 'Ada', 'last_name': 'Lovelace'}
GET /users/1 (no header) -> {'id': 1, 'name': 'Ada Lovelace'}
GET /users/1 (Api-Version: 9) -> {'detail': 'Unknown API version 9'}`,
        outputNote: 'Real output from FastAPI 0.165.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Creating v2 for a non-breaking change (adding an optional field).',
        why: 'Every live version doubles maintenance and testing.',
        fix: 'Only version breaking changes; add fields compatibly.',
      },
      {
        mistake: 'Copy-pasting all business logic into v2.',
        why: 'Bug fixes must then be applied twice.',
        fix: 'Share services; let versions differ only in schemas/routes.',
      },
      {
        mistake: 'Removing v1 without warning.',
        why: 'Clients break in production.',
        fix: 'Announce, add Deprecation/Sunset headers, monitor usage, then remove.',
      },
    ],
    bestPractices: [
      'Start with `/v1` from day one for public APIs.',
      'Prefer URL versioning unless you have a reason for headers.',
      'Keep at most two or three versions alive.',
      'Document changes in a changelog.',
    ],
    realWorld:
      'A delivery company changes its tracking response format. It launches `/v2/shipments/{id}`, keeps `/v1` for 12 months with `Sunset` headers, emails the partners still calling v1 (found via API-key logs), then removes v1.',
    quiz: [
      {
        question: 'Which change is breaking?',
        options: ['Adding an optional response field', 'Adding a new endpoint', 'Renaming `name` to `full_name`', 'Improving performance'],
        answer: 2,
        explanation: 'Clients reading `name` would break.',
      },
      {
        question: 'A disadvantage of header versioning?',
        options: ['URLs change', 'It is invisible in links and harder to test in a browser; caches must vary on the header', 'It cannot be implemented in FastAPI', 'It breaks HTTPS'],
        answer: 1,
        explanation: 'Headers are hidden from URLs and need cache awareness.',
      },
      {
        question: 'How do you implement /v1 and /v2 in FastAPI most simply?',
        options: ['Two separate servers', 'Two APIRouters with prefix="/v1" and prefix="/v2"', 'Middleware only', 'A query parameter'],
        answer: 1,
        explanation: 'Routers with prefixes, both included in the app.',
      },
    ],
  },
];
