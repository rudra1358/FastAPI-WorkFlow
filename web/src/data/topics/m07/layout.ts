import type { Topic } from '../../../types/content';

const TREE = `shop/                              ← project root (run commands from here)
├── app/                           ← the Python package with all application code
│   ├── __init__.py                ← makes "app" a package (empty)
│   ├── main.py                    ← entry point: create_app() + app = create_app()
│   ├── dependencies.py            ← shared Depends(): DB session, services, API-key check
│   ├── core/                      ← cross-cutting building blocks
│   │   ├── __init__.py
│   │   ├── config.py              ← Settings (pydantic-settings) + get_settings()
│   │   └── security.py            ← (Module 10) password hashing, JWT helpers
│   ├── db/                        ← database plumbing
│   │   ├── __init__.py
│   │   ├── base.py                ← DeclarativeBase for all ORM models
│   │   └── session.py             ← engine, SessionLocal, get_db()
│   ├── models/                    ← database tables (SQLAlchemy ORM classes)
│   │   ├── __init__.py            ← imports every model (so metadata knows them)
│   │   └── item.py
│   ├── schemas/                   ← API data shapes (Pydantic models)
│   │   ├── __init__.py
│   │   └── item.py                ← ItemCreate, ItemRead
│   ├── repositories/              ← data access: the only place with SQL queries
│   │   ├── __init__.py
│   │   └── item_repository.py
│   ├── services/                  ← business rules, no HTTP knowledge
│   │   ├── __init__.py
│   │   └── item_service.py
│   └── routers/                   ← HTTP layer: one APIRouter per resource
│       ├── __init__.py
│       ├── health.py
│       └── items.py
├── tests/                         ← pytest tests (Module 15)
│   ├── __init__.py
│   └── test_items.py
├── alembic/                       ← (Module 9) database migrations
├── .env                           ← local secrets/config — NEVER committed
├── .env.example                   ← template of .env with dummy values — committed
├── .gitignore                     ← contains .env, __pycache__/, .venv/
├── pyproject.toml                 ← dependencies & tool config (or requirements.txt)
├── Dockerfile                     ← (Module 16) container image
└── README.md                      ← how to run, test and deploy`;

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'project-structure',
    moduleId: 'm07',
    groupId: 'm07-layout',
    title: 'A Production-Style Project Structure',
    summary: 'The complete folder layout of a real FastAPI service — every folder and file explained, built and tested as a working package.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 30,
    prerequisites: ['why-project-structure', 'apirouter', 'pydantic-creating-schemas'],
    related: ['separating-business-logic', 'routes-folder', 'schemas-folder', 'models-folder', 'services-folder', 'core-folder', 'database-folder', 'application-factory', 'layered-architecture'],
    keywords: ['folder structure', 'project layout', 'app package', 'routers', 'schemas', 'models', 'services', 'repositories', 'core', 'db', 'tests'],
    learningObjectives: [
      'Draw the standard FastAPI project layout from memory',
      'Explain the responsibility of every folder and key file',
      'Follow one request through all layers of the project',
    ],
    what:
      'A **production-style structure** is a widely used layout where each folder is a *layer* with one responsibility. The example below — the "shop" project — is a real package we built and tested with TestClient and `fastapi dev`. Later modules plug into it: databases (Module 9), security (Module 10), tests (Module 15), Docker (Module 16).',
    why: 'A shared, predictable layout means anyone on the team (or a future you) knows where code lives: "the bug is in the discount rule" → `services/`; "add a field to the response" → `schemas/`; "the query is slow" → `repositories/`.',
    how:
      'Dependency direction (who may import whom):\n\n`routers` → `services` → `repositories` → `db` / `models`\n\n- `schemas` are used by routers and services (data in/out).\n- `core` (config, security) can be used by everyone.\n- Nothing imports `main.py`; `main.py` imports routers and assembles the app.\n\nThis one-way flow prevents circular imports and keeps HTTP details out of business rules.',
    when: 'Any API with a database and more than one resource — i.e. almost every real backend.',
    whenNot: 'Very small services can merge layers (e.g. no repositories/ — services use the session directly). Very large systems often switch to feature folders (`app/orders/{router,service,schemas}.py`) or separate services (Module 17).',
    where: 'This mirrors the FastAPI docs "Bigger Applications" chapter and the official full-stack FastAPI template (which uses `app/api/routes/` instead of `app/routers/` and `app/crud.py` instead of repositories).',
    explanation: [
      {
        heading: 'The complete tree',
        body: '```text\n' + TREE + '\n```',
      },
      {
        heading: 'Every folder in one sentence',
        body: '- **routers/** — receive HTTP requests, validate input with schemas, call services, translate errors into HTTP status codes.\n- **schemas/** — Pydantic models: the *public* shape of data in requests and responses.\n- **models/** — SQLAlchemy classes: the *stored* shape of data (tables, columns).\n- **services/** — business rules ("names are unique", "cannot cancel a shipped order"); plain Python, no FastAPI.\n- **repositories/** — database queries; the only layer that writes SQL/`select()`.\n- **db/** — engine, session factory, `get_db` dependency, declarative Base.\n- **core/** — configuration (`config.py`), security helpers, logging setup.\n- **dependencies.py** — reusable `Depends()` providers that wire layers together.\n- **main.py** — entry point that builds the app.\n- **tests/** — automated tests.',
      },
      {
        heading: 'Following one request',
        body: '`POST /api/v1/items/` with `{"name": "  blue pen ", "price": 10, "stock": 5}`:\n1. **main.py** — the app includes `routers/items.py` under `/api/v1`.\n2. **routers/items.py** — matches `POST /items/`, runs `verify_api_key`, validates the body as `ItemCreate`, gets an `ItemService` via `dependencies.py`.\n3. **services/item_service.py** — normalises the name to "Blue Pen", checks it is unique.\n4. **repositories/item_repository.py** — `INSERT` through the session from **db/session.py**, using the **models/item.py** table.\n5. **schemas/item.py** — the ORM object is turned into `ItemRead`.\n6. FastAPI sends `201 {"id": 1, "name": "Blue Pen", "price": 10.0, "stock": 5}`.',
      },
    ],
    visual: {
      type: 'sequence',
      title: 'POST /api/v1/items/ through the layers',
      actors: [
        { id: 'client', label: 'Client', icon: 'Globe', color: 'sky' },
        { id: 'router', label: 'routers/items.py', icon: 'Route', color: 'emerald' },
        { id: 'service', label: 'services/', icon: 'Briefcase', color: 'violet' },
        { id: 'repo', label: 'repositories/', icon: 'Database', color: 'orange' },
        { id: 'db', label: 'SQLite (db/)', icon: 'HardDrive', color: 'slate' },
      ],
      steps: [
        { from: 'client', to: 'router', label: 'POST /api/v1/items/', detail: 'Body validated against schemas/item.py ItemCreate; verify_api_key checks the X-API-Key header.', payload: '{"name": "  blue pen ", "price": 10, "stock": 5}' },
        { from: 'router', to: 'service', label: 'create_item(data)', detail: 'The router calls the service with a validated ItemCreate object.' },
        { from: 'service', to: 'repo', label: 'get_by_name("Blue Pen")', detail: 'Business rule: names are normalised and must be unique.' },
        { from: 'repo', to: 'db', label: 'SELECT … / INSERT …', detail: 'The repository runs SQL through the Session from get_db().' },
        { from: 'db', to: 'repo', label: 'row id=1', detail: 'The new row is returned as an Item ORM object.' },
        { from: 'repo', to: 'service', label: 'Item', detail: 'Repository returns the ORM object.' },
        { from: 'service', to: 'router', label: 'Item', detail: 'Service returns it; no HTTP code in the service.' },
        { from: 'router', to: 'client', label: '201 Created', detail: 'response_model=ItemRead turns the ORM object into JSON.', payload: '{"id":1,"name":"Blue Pen","price":10.0,"stock":5}' },
      ],
    },
    examples: [
      {
        id: 'shop-tree',
        title: 'The shop project layout',
        language: 'text',
        description: 'Folders with ← comments. Items marked with a module number are added in later modules.',
        code: TREE,
      },
      {
        id: 'shop-demo-run',
        title: 'Testing the whole package',
        language: 'python',
        filename: 'demo.py',
        description: 'Placed next to app/ and run from the project root. It exercises every layer through HTTP using TestClient.',
        code: `from fastapi.testclient import TestClient

from app.main import app

with TestClient(app) as client:   # "with" runs the lifespan (creates tables)
    print(client.get("/health").json())
    print(client.post("/api/v1/items/", json={"name": "  blue pen ", "price": 10, "stock": 5},
                      headers={"X-API-Key": "dev-secret-123"}).json())
    print(client.post("/api/v1/items/", json={"name": "Blue Pen", "price": 12},
                      headers={"X-API-Key": "dev-secret-123"}).json())
    r = client.post("/api/v1/items/", json={"name": "Ink", "price": 5})
    print(r.status_code, r.json())
    print(client.get("/api/v1/items/").json())
    r = client.get("/api/v1/items/99")
    print(r.status_code, r.json())
    print(list(app.openapi()["paths"]))`,
        lineByLine: [
          { lines: '5', text: 'Using TestClient as a context manager runs startup/shutdown (the lifespan creates the tables).' },
          { lines: '6', text: 'Health endpoint shows APP_NAME loaded from .env.' },
          { lines: '7-8', text: 'Create: the service normalises "  blue pen " to "Blue Pen".' },
          { lines: '9-10', text: 'Same name again → the service raises ItemAlreadyExists → router answers 409.' },
          { lines: '11-12', text: 'No API key → router dependency answers 401.' },
          { lines: '15-16', text: 'Unknown id → service raises ItemNotFound → router answers 404.' },
        ],
        run: 'python demo.py',
        output: `{'status': 'ok', 'app': 'Shop API (local)', 'environment': 'development'}
{'id': 1, 'name': 'Blue Pen', 'price': 10.0, 'stock': 5}
{'detail': 'Item with this name already exists'}
401 {'detail': 'Invalid or missing API key'}
[{'id': 1, 'name': 'Blue Pen', 'price': 10.0, 'stock': 5}]
404 {'detail': 'Item not found'}
['/health', '/api/v1/items/', '/api/v1/items/{item_id}']`,
        outputNote: 'Real output from a fresh shop.db with FastAPI 0.165, SQLAlchemy 2.1 and pydantic-settings 2.16. The pytest suite in tests/ also passed (2 passed).',
      },
    ],
    commonMistakes: [
      { mistake: 'Putting SQL queries and business rules directly in router functions.', why: 'They cannot be reused or unit-tested, and routers grow huge.', fix: 'Routers call services; services call repositories.' },
      { mistake: 'Confusing `models/` (database tables) with `schemas/` (API shapes).', why: 'Returning ORM models directly can leak columns; mixing them couples the API to the table design.', fix: 'Keep both, and convert with `response_model` + `from_attributes=True`.' },
      { mistake: 'Committing `.env` to Git.', why: 'Secrets leak to everyone with repository access — forever, in history.', fix: 'Add `.env` to `.gitignore`; commit `.env.example` instead.' },
    ],
    bestPractices: [
      'Imports flow one way: routers → services → repositories → db.',
      'Name files after the resource in every layer (`item.py`, `item_service.py`, `items.py`) so related code is easy to find.',
      'Keep a README explaining how to run, test and configure the project.',
    ],
    realWorld: 'A logistics company runs 14 FastAPI services that all share this layout. Engineers move between teams and are productive on day one because `routers/`, `services/` and `repositories/` always mean the same thing.',
    quiz: [
      { question: 'Which folder holds the Pydantic models used in requests and responses?', options: ['models/', 'schemas/', 'core/', 'db/'], answer: 1, explanation: 'schemas/ = API shapes; models/ = database tables.' },
      { question: 'Which import direction is correct?', options: ['services → routers', 'repositories → services', 'routers → services → repositories', 'db → routers'], answer: 2, explanation: 'Outer layers depend on inner layers, never the reverse.' },
      { question: 'Where should "an item name must be unique" be enforced?', options: ['routers/', 'services/ (business rule), backed by a DB unique constraint', 'schemas/', 'main.py'], answer: 1, explanation: 'It is a business rule; the DB constraint is the safety net.' },
      { question: 'What is committed to Git: .env or .env.example?', options: ['.env', '.env.example', 'Both', 'Neither'], answer: 1, explanation: 'Only the template with dummy values.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'separating-business-logic',
    moduleId: 'm07',
    groupId: 'm07-layout',
    title: 'Separating Business Logic',
    summary: 'Keep route functions thin: they translate HTTP to Python and back, while business rules live in plain-Python services you can test and reuse.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['project-structure'],
    related: ['services-folder', 'service-layer', 'repository-pattern', 'layered-architecture'],
    keywords: ['business logic', 'thin controllers', 'fat services', 'domain exceptions', 'HTTPException', 'separation of concerns'],
    learningObjectives: [
      'Identify business logic vs HTTP handling in an endpoint',
      'Move rules into a service that raises domain exceptions',
      'Translate domain exceptions into HTTP responses in the router',
    ],
    what:
      '**Business logic** is the set of rules that make your application *your* application: prices, permissions, limits, workflows ("a shipped order cannot be cancelled"). **Separating** it means it lives in its own functions/classes (services), not inside route functions, and does not import FastAPI.',
    why:
      '- **Reuse:** the same rule is needed by the API, a CLI script, a background job and a scheduled task.\n- **Testability:** test `ItemService.create_item` with a fake repository — no HTTP server, no database.\n- **Clarity:** routers show *what* the API offers; services show *how* the business works.\n- **Change safety:** switching from REST to GraphQL or a message queue does not touch the rules.',
    how:
      '1. The router validates input (schemas) and gets dependencies (DB session, service).\n2. It calls one service method with plain Python values/objects.\n3. The service applies rules and raises **domain exceptions** (`ItemAlreadyExists`, `ItemNotFound`) when something is wrong — never `HTTPException`.\n4. The router catches domain exceptions and maps them to HTTP status codes (409, 404). (Module 12 shows how to do this mapping globally with exception handlers.)',
    when: 'As soon as an endpoint does more than "read and return".',
    whenNot: 'Trivial CRUD endpoints with no rules may call the repository directly — do not create empty pass-through services just for symmetry.',
    where: '`app/services/` in layered FastAPI apps; "use cases" in clean architecture.',
    analogy: 'A waiter (router) takes your order and brings the food; the chef (service) decides how dishes are made. You could replace the waiter with a delivery app — the chef’s recipes stay the same.',
    explanation: [
      {
        heading: 'Fat endpoint vs thin endpoint',
        body: 'Fat (everything inline):\n\n```python\n@router.post("/items")\ndef create_item(payload: ItemCreate, db: SessionDep):\n    name = payload.name.strip().title()\n    if db.scalar(select(Item).where(Item.name == name)):\n        raise HTTPException(409, "exists")\n    item = Item(name=name, price=payload.price)\n    db.add(item); db.commit(); db.refresh(item)\n    return item\n```\n\nThin (delegates):\n\n```python\n@router.post("/items")\ndef create_item(payload: ItemCreate, service: ItemServiceDep):\n    try:\n        return service.create_item(payload)\n    except ItemAlreadyExists:\n        raise HTTPException(409, "Item with this name already exists")\n```',
      },
    ],
    examples: [
      {
        id: 'service-unit-test',
        title: 'Testing a business rule without HTTP or a database',
        language: 'python',
        filename: 'test_item_service.py',
        description: 'Because ItemService only needs "something with get_by_name and add", a tiny fake repository is enough to test the rules.',
        code: `from app.schemas.item import ItemCreate
from app.services.item_service import ItemAlreadyExists, ItemService


class FakeRepo:
    def __init__(self):
        self.items = {}

    def get_by_name(self, name):
        return self.items.get(name)

    def add(self, item):
        item.id = len(self.items) + 1
        self.items[item.name] = item
        return item


service = ItemService(FakeRepo())
item = service.create_item(ItemCreate(name="  blue pen ", price=10))
print(item.id, item.name)

try:
    service.create_item(ItemCreate(name="BLUE PEN", price=12))
except ItemAlreadyExists as e:
    print("rejected duplicate:", e)`,
        lineByLine: [
          { lines: '5-15', text: 'An in-memory stand-in for ItemRepository.' },
          { lines: '18-20', text: 'The service normalises the name — no FastAPI, no database involved.' },
          { lines: '22-25', text: '"BLUE PEN" normalises to the same name → domain exception.' },
        ],
        run: 'python test_item_service.py   # from the shop project root',
        output: `1 Blue Pen
rejected duplicate: Blue Pen`,
        outputNote: 'Run against the shop project’s real app/services/item_service.py.',
      },
    ],
    commonMistakes: [
      { mistake: 'Raising HTTPException inside services.', why: 'Ties business code to HTTP; a CLI or background job using the service gets meaningless HTTP errors.', fix: 'Raise domain exceptions; map them to HTTP in routers or exception handlers.' },
      { mistake: 'Passing `Request` objects into services.', why: 'Services become untestable without a fake HTTP request.', fix: 'Pass only the plain values the service needs.' },
    ],
    bestPractices: [
      'Routers: validate → call service → map errors → return schema.',
      'Services: plain Python, domain exceptions, no FastAPI imports.',
      'Unit-test services directly; integration-test routers with TestClient.',
    ],
    realWorld: 'A subscription platform’s "change plan" rule (prorating, limits, downgrade checks) lives in `SubscriptionService`. It is called by the REST API, by the Stripe webhook handler and by a nightly job — one implementation, tested once.',
    quiz: [
      { question: 'Which belongs in a service?', options: ['Reading the X-API-Key header', 'Choosing status code 409', '"Names must be unique and title-cased"', 'Declaring the URL path'], answer: 2, explanation: 'That is a business rule. Headers, status codes and paths are HTTP concerns.' },
      { question: 'What should a service raise when a rule is broken?', options: ['HTTPException', 'A domain exception like ItemAlreadyExists', 'SystemExit', 'Nothing, return None'], answer: 1, explanation: 'Domain exceptions keep services independent of HTTP.' },
      { question: 'Main benefit of thin routers?', options: ['Faster JSON parsing', 'Business logic can be reused and tested without HTTP', 'Fewer imports', 'Smaller Docker images'], answer: 1, explanation: 'Logic in services is reusable and unit-testable.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'routes-folder',
    moduleId: 'm07',
    groupId: 'm07-layout',
    title: 'The Routes (Routers) Folder',
    summary: 'routers/ (also called routes/ or api/endpoints/) holds one APIRouter module per resource — the HTTP layer of your app.',
    kind: 'pattern',
    difficulty: 'beginner',
    estimatedMinutes: 12,
    prerequisites: ['apirouter', 'project-structure'],
    related: ['router-prefixes', 'router-dependencies', 'separating-business-logic'],
    keywords: ['routers folder', 'routes folder', 'endpoints', 'api/v1/endpoints', 'controllers'],
    learningObjectives: [
      'Explain what belongs in a router module and what does not',
      'Read a complete, real router file',
    ],
    what: 'The **routes folder** contains the HTTP layer: modules that each create an `APIRouter` and declare endpoints for one resource. Common names: `app/routers/`, `app/routes/`, `app/api/routes/`, `app/api/v1/endpoints/`. (In other frameworks this layer is called *controllers*.)',
    why: 'It is the "front desk" of your API. Keeping it in one place makes the public surface of the API easy to review, and keeping it thin keeps HTTP details out of the rest of the code.',
    how: 'A router module typically:\n1. Creates `router = APIRouter(prefix=..., tags=[...])`.\n2. Declares endpoints with schemas for input/output and dependencies for DB/services/auth.\n3. Calls a service and maps domain exceptions to `HTTPException`.\n4. Is imported and included in `main.py` (or a parent api router).',
    when: 'For every group of endpoints.',
    whenNot: 'No database queries or business rules here.',
    where: '`app/routers/items.py`, `app/routers/users.py`, `app/routers/health.py`.',
    examples: [
      {
        id: 'shop-router-items',
        title: 'app/routers/items.py',
        language: 'python',
        filename: 'app/routers/items.py',
        description: 'The real items router of the shop project: prefix + tags, a protected POST, services injected via dependencies.',
        code: `from fastapi import APIRouter, Depends, HTTPException, status

from app.dependencies import ItemServiceDep, verify_api_key
from app.schemas.item import ItemCreate, ItemRead
from app.services.item_service import ItemAlreadyExists, ItemNotFound

router = APIRouter(prefix="/items", tags=["items"])


@router.get("/", response_model=list[ItemRead])
def list_items(service: ItemServiceDep):
    return service.list_items()


@router.get("/{item_id}", response_model=ItemRead)
def read_item(item_id: int, service: ItemServiceDep):
    try:
        return service.get_item(item_id)
    except ItemNotFound:
        raise HTTPException(status_code=404, detail="Item not found")


@router.post(
    "/",
    response_model=ItemRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(verify_api_key)],
)
def create_item(payload: ItemCreate, service: ItemServiceDep):
    try:
        return service.create_item(payload)
    except ItemAlreadyExists:
        raise HTTPException(status_code=409, detail="Item with this name already exists")`,
        lineByLine: [
          { lines: '3-5', text: 'Imports go "inward": dependencies, schemas, services. Never main.py.' },
          { lines: '7', text: 'Prefix and tag for the whole file.' },
          { lines: '10-12', text: '`ItemServiceDep` is an Annotated dependency (Module 8) that builds the service with a DB session.' },
          { lines: '15-20', text: 'Domain exception → 404.' },
          { lines: '23-28', text: 'Only creating requires the API key (route-level dependency).' },
          { lines: '29-33', text: 'Domain exception → 409 Conflict.' },
        ],
      },
      {
        id: 'shop-router-health',
        title: 'app/routers/health.py',
        language: 'python',
        filename: 'app/routers/health.py',
        description: 'A tiny router without a prefix, reading settings through a dependency.',
        code: `from fastapi import APIRouter

from app.dependencies import SettingsDep

router = APIRouter(tags=["health"])


@router.get("/health")
def health(settings: SettingsDep):
    return {"status": "ok", "app": settings.app_name, "environment": settings.environment}`,
        output: `{'status': 'ok', 'app': 'Shop API (local)', 'environment': 'development'}`,
        outputNote: 'GET /health response, captured with TestClient.',
      },
    ],
    commonMistakes: [
      { mistake: 'One giant `routes.py` with every endpoint.', why: 'Same problems as a single main.py.', fix: 'One module per resource.' },
      { mistake: 'Routers importing each other.', why: 'Creates hidden coupling and circular imports.', fix: 'Share code through services or dependencies.py.' },
    ],
    bestPractices: [
      'Export the router under the same name (`router`) in every module.',
      'Keep each endpoint to a few lines.',
    ],
    realWorld: 'Code reviewers in many teams start a review by reading the routers folder diff — it shows exactly which public endpoints changed.',
    quiz: [
      { question: 'Which is another common name for the routers folder?', options: ['app/api/routes/', 'app/models/', 'app/core/', 'app/db/'], answer: 0, explanation: 'routes/, routers/ and api/v1/endpoints/ are all common.' },
      { question: 'What should NOT be in a router module?', options: ['APIRouter()', 'response_model', 'SQL queries and business rules', 'HTTPException'], answer: 2, explanation: 'Those belong to repositories and services.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'schemas-folder',
    moduleId: 'm07',
    groupId: 'm07-layout',
    title: 'The Schemas Folder',
    summary: 'schemas/ holds the Pydantic models that define what your API accepts and returns — the public contract of the API.',
    kind: 'pattern',
    difficulty: 'beginner',
    estimatedMinutes: 10,
    prerequisites: ['pydantic-creating-schemas', 'project-structure'],
    related: ['models-folder', 'pydantic-model-config', 'pydantic-response-validation'],
    keywords: ['schemas', 'pydantic models', 'DTO', 'request schema', 'response schema', 'contract'],
    learningObjectives: [
      'Explain what goes in schemas/ and why it is separate from models/',
      'Read a real schema module',
    ],
    what: '`app/schemas/` contains Pydantic models (`ItemCreate`, `ItemRead`, `UserUpdate`…) — the shapes of data **at the API boundary**. Some projects call these *DTOs* (data transfer objects).',
    why: 'Your API contract (what clients send and receive) should be able to differ from how you store data. Keeping schemas separate lets you hide columns, rename fields, add computed values and version the API without changing tables.',
    how: '- One module per resource: `schemas/item.py`, `schemas/user.py`.\n- Create/Update/Read schemas per resource (see *Creating Schemas*).\n- Read schemas use `model_config = ConfigDict(from_attributes=True)` so they can be built from ORM objects.\n- Routers use them as body types and `response_model`; services may accept them as input.',
    when: 'Always, for every resource exposed by the API.',
    where: '`app/schemas/item.py` in the shop project; `app/models.py` in SQLModel-based templates (where one class can be both table and schema).',
    explanation: [
      {
        heading: 'schemas vs models — the two "models"',
        body: 'The word *model* is overloaded:\n- **Pydantic model** (schema) → validation & serialization at the API edge → `schemas/`\n- **SQLAlchemy model** (ORM) → a database table → `models/`\n\nThey often look similar but have different jobs. SQLModel merges them into one class for simple cases.',
      },
    ],
    examples: [
      {
        id: 'shop-schemas-item',
        title: 'app/schemas/item.py',
        language: 'python',
        filename: 'app/schemas/item.py',
        description: 'Input rules live on ItemCreate; ItemRead can be built from the ORM Item object.',
        code: `from pydantic import BaseModel, ConfigDict, Field


class ItemCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    price: float = Field(gt=0)
    stock: int = Field(default=0, ge=0)


class ItemRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    price: float
    stock: int`,
        lineByLine: [
          { lines: '4-7', text: 'What a client may send, with validation rules.' },
          { lines: '10-16', text: 'What the API returns; from_attributes lets it read the ORM object’s attributes.' },
        ],
      },
    ],
    commonMistakes: [
      { mistake: 'Importing SQLAlchemy models into schemas or vice versa.', why: 'Couples API contract and storage, invites circular imports.', fix: 'Keep them independent; convert in routers/services.' },
    ],
    bestPractices: ['Name schemas by purpose (Create/Update/Read).', 'Keep validation rules in schemas, not in routers.'],
    realWorld: 'A mobile team generates Swift/Kotlin types from the OpenAPI schema produced by `schemas/`. Changing a schema is reviewed carefully because it changes the public contract.',
    quiz: [
      { question: 'What does schemas/ contain?', options: ['SQLAlchemy tables', 'Pydantic models for the API boundary', 'Settings', 'Routers'], answer: 1, explanation: 'Schemas define the request/response shapes.' },
      { question: 'Why is ItemRead configured with from_attributes=True?', options: ['To allow extra fields', 'So it can be created from an ORM object', 'To make it immutable', 'For speed'], answer: 1, explanation: 'ORM objects expose attributes, not dict keys.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'models-folder',
    moduleId: 'm07',
    groupId: 'm07-layout',
    title: 'The Models Folder',
    summary: 'models/ holds the database table definitions (SQLAlchemy ORM classes) — how data is stored, not how it is shown.',
    kind: 'pattern',
    difficulty: 'beginner',
    estimatedMinutes: 10,
    prerequisites: ['project-structure'],
    related: ['schemas-folder', 'database-folder', 'sqlalchemy-models'],
    keywords: ['models', 'ORM models', 'SQLAlchemy', 'tables', 'Mapped', 'mapped_column', 'DeclarativeBase'],
    learningObjectives: [
      'Explain what goes in models/',
      'Read a SQLAlchemy 2.0-style model',
      'Know why models/__init__.py imports every model',
    ],
    what: '`app/models/` contains ORM classes — Python classes that map to database tables. Each class attribute declared with `Mapped[...]` is a column. (Full details in Module 9.)',
    why: 'Having all table definitions in one place makes the database design visible, and lets migration tools (Alembic) discover every table through the shared `Base.metadata`.',
    how: '- Every model inherits from the project’s `Base` (in `db/base.py`).\n- `__tablename__` sets the table name; `Mapped[int]` + `mapped_column(...)` define columns.\n- `models/__init__.py` imports all model modules so that `Base.metadata` knows every table before `create_all()` or Alembic runs.',
    when: 'Whenever you persist data with an ORM.',
    whenNot: 'Never return ORM models as API responses without a schema; never put business rules here beyond simple column defaults.',
    where: '`app/models/item.py`, `app/models/user.py`.',
    examples: [
      {
        id: 'shop-models-item',
        title: 'app/models/item.py and app/models/__init__.py',
        language: 'python',
        filename: 'app/models/item.py',
        description: 'A SQLAlchemy 2.x model, followed (as a comment) by the package __init__ that registers it.',
        code: `from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class Item(Base):
    __tablename__ = "items"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100), unique=True)
    price: Mapped[float]
    stock: Mapped[int] = mapped_column(default=0)


# app/models/__init__.py
# from app.models.item import Item
#
# __all__ = ["Item"]`,
        lineByLine: [
          { lines: '4', text: 'The shared declarative base from the db folder.' },
          { lines: '8', text: 'Table name in the database.' },
          { lines: '10-13', text: 'Columns: primary key, a unique name (max 100 chars), price, stock with default 0.' },
          { lines: '16-19', text: 'The package __init__ imports models so Base.metadata contains them.' },
        ],
      },
    ],
    commonMistakes: [
      { mistake: 'Tables missing after create_all().', why: 'The model module was never imported, so Base.metadata did not know it.', fix: 'Import all models in models/__init__.py and import that package before create_all/Alembic.' },
    ],
    bestPractices: ['One module per table/aggregate.', 'Database constraints (unique, not null) as a safety net for service rules.'],
    realWorld: 'When the DBA asks "what does the orders table look like?", the answer is `app/models/order.py` — the single source of truth that Alembic migrations are generated from.',
    quiz: [
      { question: 'models/ contains…', options: ['Pydantic request models', 'Database table classes (ORM)', 'Business rules', 'Routers'], answer: 1, explanation: 'ORM models map to tables.' },
      { question: 'Why does models/__init__.py import every model?', options: ['Style only', 'So Base.metadata knows all tables', 'To speed up queries', 'For the docs'], answer: 1, explanation: 'Unimported models are unknown to metadata, create_all and Alembic.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'services-folder',
    moduleId: 'm07',
    groupId: 'm07-layout',
    title: 'The Services Folder',
    summary: 'services/ holds business logic as plain Python classes/functions that routers call and that know nothing about HTTP.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 12,
    prerequisites: ['separating-business-logic'],
    related: ['service-layer', 'repository-pattern', 'database-folder'],
    keywords: ['services', 'service layer', 'use cases', 'business rules', 'domain exceptions'],
    learningObjectives: [
      'Explain what a service is responsible for',
      'Read a real service with domain exceptions',
    ],
    what: '`app/services/` contains service classes or functions that implement **use cases**: "create an item", "place an order", "reset a password". They receive validated data, apply rules and use repositories to read/write data.',
    why: 'Business logic in one testable, reusable place — independent of HTTP, independent of the exact database code.',
    how: '- A service receives its collaborators (a repository, other services, settings) in `__init__` — this is *dependency injection* (Module 8).\n- Methods raise domain exceptions on rule violations.\n- Routers obtain a service through a dependency such as `get_item_service`.',
    when: 'Whenever there are rules beyond plain CRUD.',
    whenNot: 'Do not wrap every repository method in a service that adds nothing.',
    where: '`app/services/item_service.py`; deeper discussion in Module 17 (Service Layer).',
    examples: [
      {
        id: 'shop-service-item',
        title: 'app/services/item_service.py',
        language: 'python',
        filename: 'app/services/item_service.py',
        description: 'Two rules (normalise names, names are unique) and domain exceptions — no FastAPI import anywhere.',
        code: `from app.models.item import Item
from app.repositories.item_repository import ItemRepository
from app.schemas.item import ItemCreate


class ItemAlreadyExists(Exception):
    pass


class ItemNotFound(Exception):
    pass


class ItemService:
    """Business rules. Knows nothing about HTTP (no Request, no HTTPException)."""

    def __init__(self, repo: ItemRepository):
        self.repo = repo

    def list_items(self) -> list[Item]:
        return self.repo.list()

    def get_item(self, item_id: int) -> Item:
        item = self.repo.get(item_id)
        if item is None:
            raise ItemNotFound(item_id)
        return item

    def create_item(self, data: ItemCreate) -> Item:
        name = data.name.strip().title()          # business rule: normalise names
        if self.repo.get_by_name(name):
            raise ItemAlreadyExists(name)         # business rule: names are unique
        return self.repo.add(Item(name=name, price=data.price, stock=data.stock))`,
        lineByLine: [
          { lines: '6-11', text: 'Domain exceptions describe what went wrong in business terms.' },
          { lines: '17-18', text: 'The repository is passed in — easy to replace with a fake in tests.' },
          { lines: '29-33', text: 'The rules of creating an item.' },
        ],
      },
    ],
    commonMistakes: [
      { mistake: 'Importing fastapi in services.', why: 'Couples business logic to the web framework.', fix: 'Only plain Python + your own modules.' },
    ],
    bestPractices: ['Constructor injection of repositories/clients.', 'One service per aggregate/feature.'],
    realWorld: 'A payment service class validates amounts, calls the payment provider client and records the transaction through a repository; the same class is used by the HTTP API and by a retry worker.',
    quiz: [
      { question: 'What should a service know about?', options: ['HTTP status codes', 'Business rules and repositories', 'Swagger UI', 'Uvicorn'], answer: 1, explanation: 'Services implement rules using repositories.' },
      { question: 'Why pass the repository into the service constructor?', options: ['Required by Python', 'So tests can pass a fake repository', 'For speed', 'FastAPI requires it'], answer: 1, explanation: 'Constructor injection makes services easy to test.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'core-folder',
    moduleId: 'm07',
    groupId: 'm07-layout',
    title: 'The Core Folder',
    summary: 'core/ holds application-wide building blocks: configuration, security helpers, logging — things every layer may need.',
    kind: 'pattern',
    difficulty: 'beginner',
    estimatedMinutes: 8,
    prerequisites: ['project-structure'],
    related: ['configuration-management', 'password-hashing', 'jwt'],
    keywords: ['core', 'config.py', 'security.py', 'logging', 'cross-cutting'],
    learningObjectives: ['Know what typically lives in core/', 'Avoid turning core/ into a junk drawer'],
    what: '`app/core/` contains **cross-cutting** code — code used by many layers that does not belong to one resource: `config.py` (settings), `security.py` (password hashing, token creation — Module 10), `logging.py` (log format setup).',
    why: 'These pieces are imported from everywhere. A dedicated folder gives them a stable home and keeps import paths predictable (`from app.core.config import get_settings`).',
    how: '- `core/config.py`: the `Settings` class and cached `get_settings()`.\n- `core/security.py`: `hash_password`, `verify_password`, `create_access_token`.\n- core modules should depend on almost nothing else in the app (they sit at the bottom of the import graph).',
    when: 'From the first moment you have settings or security helpers.',
    whenNot: 'Do not dump unrelated helpers here ("utils" that only one router uses) — put them next to their user.',
    where: 'FastAPI full-stack template: `app/core/config.py`, `app/core/security.py`, `app/core/db.py`.',
    examples: [
      {
        id: 'shop-core-config',
        title: 'app/core/config.py',
        language: 'python',
        filename: 'app/core/config.py',
        description: 'The shop project’s settings. Explained in detail in *Configuration Management*.',
        code: `from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "Shop API"
    environment: str = "development"
    debug: bool = False
    api_prefix: str = "/api/v1"
    database_url: str = "sqlite:///./shop.db"
    api_key: str  # required: no default, must come from env or .env


@lru_cache
def get_settings() -> Settings:
    return Settings()`,
      },
    ],
    commonMistakes: [
      { mistake: 'core/ importing routers or services.', why: 'Core sits at the bottom; upward imports cause cycles.', fix: 'Core depends only on libraries.' },
    ],
    bestPractices: ['Keep core small and stable.', 'Name files by concern: config, security, logging.'],
    realWorld: 'In most FastAPI codebases you will find `app/core/config.py` and `app/core/security.py` — knowing this convention helps you navigate unfamiliar projects quickly.',
    quiz: [
      { question: 'Which file belongs in core/?', options: ['items router', 'Settings/config', 'Item ORM model', 'ItemCreate schema'], answer: 1, explanation: 'Configuration is cross-cutting.' },
      { question: 'Should core/ import from routers/?', options: ['Yes', 'No', 'Only in tests', 'Only config.py'], answer: 1, explanation: 'Core is the bottom layer.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'database-folder',
    moduleId: 'm07',
    groupId: 'm07-layout',
    title: 'The Database Folder (db/ and repositories/)',
    summary: 'db/ sets up the engine, sessions and declarative Base; repositories/ hold the actual queries — together they are the data-access layer.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['project-structure', 'models-folder'],
    related: ['database-sessions', 'repository-pattern', 'database-session-dependency', 'services-folder'],
    keywords: ['db folder', 'database.py', 'session.py', 'engine', 'SessionLocal', 'get_db', 'repository'],
    learningObjectives: [
      'Know what db/base.py and db/session.py contain',
      'Understand the get_db dependency',
      'See what a repository adds on top',
    ],
    what: '`app/db/` (sometimes a single `app/database.py`) contains database **plumbing**: the engine (connection pool), the session factory, the `get_db` dependency and the declarative `Base`. `app/repositories/` contains classes with the actual queries for each model.',
    why: 'Connection setup should exist exactly once. Queries in repositories keep SQL out of services, so the business rules read like English and the queries can be optimised in one place.',
    how: '1. `db/base.py` — `class Base(DeclarativeBase)`.\n2. `db/session.py` — `engine = create_engine(settings.database_url)`, `SessionLocal = sessionmaker(...)`, and `get_db()` which yields a session and always closes it.\n3. `repositories/item_repository.py` — receives a Session and offers `list()`, `get()`, `get_by_name()`, `add()`.\n4. `dependencies.py` wires them: `get_db` → `ItemRepository(db)` → `ItemService(repo)`.',
    when: 'Any app with a database.',
    whenNot: 'Small apps may skip repositories and let services use the session directly.',
    where: 'Module 9 covers sessions, CRUD and migrations in depth; Module 17 covers the repository pattern.',
    examples: [
      {
        id: 'shop-db-session',
        title: 'app/db/session.py (+ base.py)',
        language: 'python',
        filename: 'app/db/session.py',
        description: 'Engine, session factory and the get_db dependency. base.py is just `class Base(DeclarativeBase): pass`.',
        code: `from collections.abc import Iterator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings

settings = get_settings()

engine = create_engine(
    settings.database_url,
    connect_args={"check_same_thread": False} if settings.database_url.startswith("sqlite") else {},
)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def get_db() -> Iterator[Session]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()`,
        lineByLine: [
          { lines: '8', text: 'Settings come from core/config.py.' },
          { lines: '10-13', text: 'One engine (connection pool) per process. SQLite needs check_same_thread=False because FastAPI may use threads.' },
          { lines: '14', text: 'A factory that creates sessions.' },
          { lines: '17-22', text: 'A yield dependency: one session per request, always closed afterwards (Module 8).' },
        ],
      },
      {
        id: 'shop-repository-item',
        title: 'app/repositories/item_repository.py',
        language: 'python',
        filename: 'app/repositories/item_repository.py',
        description: 'The only place that knows how items are queried.',
        code: `from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.item import Item


class ItemRepository:
    """The only place that knows how items are stored (SQL lives here)."""

    def __init__(self, db: Session):
        self.db = db

    def list(self) -> list[Item]:
        return list(self.db.scalars(select(Item).order_by(Item.id)))

    def get(self, item_id: int) -> Item | None:
        return self.db.get(Item, item_id)

    def get_by_name(self, name: str) -> Item | None:
        return self.db.scalar(select(Item).where(Item.name == name))

    def add(self, item: Item) -> Item:
        self.db.add(item)
        self.db.commit()
        self.db.refresh(item)
        return item`,
      },
    ],
    commonMistakes: [
      { mistake: 'Creating a new engine per request.', why: 'Destroys connection pooling and is very slow.', fix: 'Create the engine once at module level (or in lifespan).' },
      { mistake: 'Forgetting to close sessions.', why: 'Connections leak until the pool is exhausted and requests hang.', fix: 'Use the yield dependency with try/finally.' },
    ],
    bestPractices: ['One engine per process.', 'One session per request via get_db.', 'Queries only in repositories (or a crud module).'],
    realWorld: 'When a slow query was found in production, the fix (adding `selectinload` and an index) touched only `repositories/order_repository.py` and a migration — no router or service changed.',
    quiz: [
      { question: 'What does get_db() do?', options: ['Creates the database', 'Yields one session per request and closes it after', 'Runs migrations', 'Returns the engine'], answer: 1, explanation: 'It is a yield dependency managing a session’s lifetime.' },
      { question: 'Where do SELECT queries for items live in the shop project?', options: ['routers/items.py', 'repositories/item_repository.py', 'schemas/item.py', 'core/config.py'], answer: 1, explanation: 'Repositories own data access.' },
    ],
  },
];
