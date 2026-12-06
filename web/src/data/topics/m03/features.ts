import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: 'fastapi-features',
    moduleId: 'm03',
    groupId: 'm03-features',
    title: 'Features of FastAPI',
    summary: 'A guided tour of what you get out of the box: typed parameters, validation, docs, dependency injection, async, security helpers and more.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['what-is-fastapi'],
    related: ['automatic-docs', 'fastapi-type-validation', 'fastapi-serialization', 'fastapi-performance', 'dependency-injection'],
    keywords: ['features', 'capabilities', 'overview', 'what can fastapi do'],
    learningObjectives: [
      'List FastAPI’s main built-in features',
      'Recognise each feature in a small but realistic app',
      'Know which later module teaches each feature in depth',
    ],
    what:
      'FastAPI’s feature set is small but well-chosen. The core ones:\n- **Typed parameters** from path, query, headers, cookies, body, forms and files.\n- **Automatic validation** with clear `422` errors.\n- **Serialization** of return values (dicts, lists, Pydantic models, dates, UUIDs…) to JSON.\n- **Response models** that filter and document output.\n- **Automatic docs**: OpenAPI schema, Swagger UI (`/docs`), ReDoc (`/redoc`).\n- **Dependency injection** with `Depends` for shared logic (DB sessions, auth, pagination).\n- **Async support**: `async def` and `def` endpoints both work.\n- **Security helpers**: OAuth2, API keys, HTTP Basic, JWT-ready building blocks.\n- **Starlette extras**: middleware, CORS, WebSockets, background tasks, static files, streaming, lifespan events.\n- **Testing** with `TestClient` (httpx-based).',
    why:
      'Seeing the whole map early helps you know what exists, so you do not reinvent features FastAPI already provides.',
    how:
      'Almost every feature is driven by **declarations**: you annotate types, add a `Depends`, set `response_model`/return type or `status_code`, and FastAPI wires it together at startup by inspecting your function signatures.',
    when:
      'Use this topic as an index. Each bullet maps to a later module: validation & models → M6, structure & routers → M7, dependencies → M8, databases → M9, security → M10, middleware/CORS → M11, errors → M12, async → M13, advanced features → M14, testing → M15.',
    where:
      'The example below is a realistic mini to-do API using six features at once.',
    analogy:
      'FastAPI is a Swiss Army knife where each blade is activated by a label (type hint) rather than by hand.',
    explanation: [
      {
        heading: 'What FastAPI deliberately does NOT include',
        body: '- No ORM / database layer (use SQLAlchemy, SQLModel…).\n- No admin panel.\n- No user model or registration flow.\n- No template engine by default (Jinja2 can be plugged in).\n\nThis keeps the core small and lets you choose the best tool for each job.',
      },
    ],
    syntax: '@app.post("/things", status_code=201)\nasync def create(thing: ThingIn, user: Annotated[User, Depends(get_user)]) -> ThingOut:\n    ...',
    examples: [
      {
        id: 'feature-tour-todos',
        title: 'Six features in one small app',
        language: 'python',
        filename: 'main.py',
        description: 'Pydantic body validation, a return-type response model, a custom status code, a dependency with query validation, an async endpoint, and automatic docs.',
        code: `from typing import Annotated

from fastapi import Depends, FastAPI, Query
from pydantic import BaseModel

app = FastAPI(title="Feature Tour")


class TodoIn(BaseModel):
    title: str


class TodoOut(BaseModel):
    id: int
    title: str
    done: bool = False


todos: list[TodoOut] = []


def pagination(limit: Annotated[int, Query(ge=1, le=50)] = 10):
    return limit


@app.post("/todos", status_code=201)
def create_todo(todo: TodoIn) -> TodoOut:
    new = TodoOut(id=len(todos) + 1, title=todo.title)
    todos.append(new)
    return new


@app.get("/todos")
async def list_todos(limit: Annotated[int, Depends(pagination)]) -> list[TodoOut]:
    return todos[:limit]`,
        lineByLine: [
          { lines: '6', text: 'App metadata (title) appears in the docs.' },
          { lines: '9-16', text: 'Separate input and output models (feature: Pydantic models).' },
          { lines: '22-23', text: 'A dependency that validates `limit` between 1 and 50 (features: Depends + Query validation).' },
          { lines: '26', text: '`status_code=201` for creation (feature: status codes).' },
          { lines: '27', text: 'Body validated as TodoIn; return type `-> TodoOut` documents and filters output.' },
          { lines: '33-35', text: 'An `async def` endpoint using the dependency (features: async + DI).' },
        ],
        executionSteps: [
          'POST /todos with {"title": "..."}: body validated → TodoOut created → 201.',
          'GET /todos?limit=1: FastAPI runs pagination() first, validates limit, injects it into list_todos.',
          'GET /todos?limit=500: Query(le=50) fails → 422, list_todos never runs.',
        ],
        run: 'fastapi dev main.py',
        request: 'POST /todos {"title": "Learn FastAPI"}\nPOST /todos {"title": "Build an API"}\nGET /todos?limit=1\nGET /todos?limit=500',
        output: `POST /todos → 201
POST /todos → 201 {"id":2,"title":"Build an API","done":false}
GET /todos?limit=1   → 200 [{"id":1,"title":"Learn FastAPI","done":false}]
GET /todos?limit=500 → 422 {"detail":[{"type":"less_than_equal","loc":["query","limit"],"msg":"Input should be less than or equal to 50","input":"500","ctx":{"le":50}}]}`,
        outputNote: 'Real responses captured with FastAPI 0.165 TestClient.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Looking for a built-in database or admin in FastAPI.',
        why: 'They are intentionally not included.',
        fix: 'Add SQLAlchemy/SQLModel (Module 9) and build admin features or use a third-party package.',
      },
      {
        mistake: 'Re-implementing validation or pagination by hand in every endpoint.',
        why: 'Duplicated code drifts and hides bugs.',
        fix: 'Use Pydantic models and dependencies.',
      },
    ],
    bestPractices: [
      'Learn the features in the order of this course: routing → Pydantic → structure → DI → DB → auth.',
      'Prefer declarations (types, Depends, status_code) over manual code.',
    ],
    realWorld:
      'A ride-sharing company’s pricing microservice uses Pydantic models for trip requests, `Depends` for API-key authentication, `async def` for calls to a maps API, and its `/docs` page for partner integrations.',
    quiz: [
      {
        question: 'Which of these is NOT built into FastAPI?',
        options: ['Swagger UI', 'Dependency injection', 'An ORM', 'Request validation'],
        answer: 2,
        explanation: 'FastAPI has no ORM; you add one.',
      },
      {
        question: 'What does `-> TodoOut` on an endpoint do?',
        options: ['Nothing at runtime', 'Validates/filters the output and documents it', 'Makes the endpoint async', 'Sets the status code'],
        answer: 1,
        explanation: 'FastAPI uses the return annotation as the response model.',
      },
      {
        question: 'How does FastAPI know what a function needs?',
        options: ['A config file', 'It inspects the function signature (type hints, defaults, Depends)', 'Comments', 'Decorator order'],
        answer: 1,
        explanation: 'Everything is read from the signature at startup.',
      },
    ],
  },
  {
    id: 'automatic-docs',
    moduleId: 'm03',
    groupId: 'm03-features',
    title: 'Automatic API Documentation',
    summary: 'FastAPI generates an OpenAPI schema from your code and serves it as interactive Swagger UI and ReDoc pages.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['what-is-fastapi', 'pydantic-role'],
    related: ['swagger-ui', 'redoc', 'openapi-schema', 'fastapi-type-validation'],
    keywords: ['openapi', 'swagger', 'redoc', 'docs', 'api documentation', '/docs'],
    learningObjectives: [
      'Explain what OpenAPI is and how FastAPI builds it',
      'Add titles, descriptions, tags and examples to improve docs',
      'Turn the docs pages off when needed',
    ],
    what:
      '**API documentation** tells clients which URLs exist, what to send, and what comes back. FastAPI writes it for you:\n- **OpenAPI schema** at `/openapi.json` — a machine-readable JSON description of the whole API (OpenAPI is an industry standard).\n- **Swagger UI** at `/docs` — an interactive page where you can try every endpoint.\n- **ReDoc** at `/redoc` — a clean, read-only reference page.',
    why:
      'Hand-written docs go out of date the moment code changes. Generated docs are *always* in sync because they come from the same type hints that validate requests. Tools can also read the OpenAPI file to generate client code (TypeScript, Java, …) and tests.',
    how:
      '1. At startup FastAPI inspects every route: path, method, parameters, body model, response model, status codes.\n2. It converts Pydantic models to **JSON Schema**.\n3. It assembles everything into one OpenAPI 3.1 document, served at `/openapi.json`.\n4. `/docs` and `/redoc` are small HTML pages that load that JSON in the browser and render it.\n5. Your docstrings, `summary`, `description`, `tags` and field `examples` are copied into the schema.',
    when:
      'Always during development. In production, keep docs for internal/partner APIs; consider hiding them for private APIs.',
    whenNot:
      'If an API must not reveal its surface publicly, disable the pages with `docs_url=None, redoc_url=None` (or `openapi_url=None` to remove the schema too) — but remember: hiding docs is not security; protect endpoints with authentication.',
    where:
      'Frontend teams read `/docs` to integrate; QA uses "Try it out"; companies generate SDKs from `/openapi.json`.',
    analogy:
      'Like a restaurant menu printed automatically from the kitchen’s recipe book — whenever a recipe changes, the menu updates itself.',
    explanation: [
      {
        heading: 'Making docs richer',
        body: '- `FastAPI(title=..., description=..., version=...)` — header of the docs.\n- `@app.post(..., tags=["books"], summary="...")` — group and name operations.\n- Function **docstring** → operation description.\n- `Field(description=..., examples=[...])` on models → field docs and sample values.',
      },
      {
        heading: 'Turning docs off',
        body: '```python\napp = FastAPI(docs_url=None, redoc_url=None)   # pages gone, /openapi.json still served\napp = FastAPI(openapi_url=None)                 # schema gone -> docs gone too\n```',
      },
    ],
    syntax: 'app = FastAPI(title="My API", description="...", version="1.0.0")\n\n@app.get("/path", tags=["group"], summary="Short name")\ndef handler():\n    """Longer description shown in the docs."""',
    examples: [
      {
        id: 'docs-metadata',
        title: 'Metadata, tags and field descriptions in the OpenAPI schema',
        language: 'python',
        filename: 'main.py',
        description: 'We add app metadata, a tag, a summary, a docstring and field details, then read `/openapi.json` to see where each ends up.',
        code: `from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI(
    title="Bookstore API",
    description="Manage books in a small online shop.",
    version="1.0.0",
)


class Book(BaseModel):
    title: str = Field(min_length=1, examples=["Clean Code"])
    price: float = Field(gt=0, description="Price in USD")


@app.post("/books", tags=["books"], summary="Add a book")
def create_book(book: Book):
    """Store a new book and return it."""
    return book`,
        lineByLine: [
          { lines: '4-8', text: 'Title, description and version appear at the top of /docs and in `info`.' },
          { lines: '12', text: '`min_length=1` becomes `minLength` in the schema; `examples` pre-fills "Try it out".' },
          { lines: '13', text: '`gt=0` becomes `exclusiveMinimum: 0`; the description is shown next to the field.' },
          { lines: '16', text: 'Tag groups operations; summary is the short title.' },
          { lines: '18', text: 'The docstring becomes the operation description.' },
        ],
        run: 'fastapi dev main.py   # then open http://127.0.0.1:8000/docs',
        request: 'GET /openapi.json',
        output: `"info": {"title": "Bookstore API", "description": "Manage books in a small online shop.", "version": "1.0.0"}

paths./books.post:
{"tags": ["books"], "summary": "Add a book", "description": "Store a new book and return it.", "operationId": "create_book_books_post"}

components.schemas.Book:
{
  "properties": {
    "title": {"type": "string", "minLength": 1, "title": "Title", "examples": ["Clean Code"]},
    "price": {"type": "number", "exclusiveMinimum": 0.0, "title": "Price", "description": "Price in USD"}
  },
  "type": "object",
  "required": ["title", "price"],
  "title": "Book"
}`,
        outputNote: 'Real excerpts of /openapi.json (FastAPI 0.165), compacted onto fewer lines.',
      },
      {
        id: 'docs-disable',
        title: 'Disabling the docs pages',
        language: 'python',
        filename: 'no_docs.py',
        description: 'Check the status codes of the docs URLs with and without the schema.',
        code: `from fastapi import FastAPI
from fastapi.testclient import TestClient

app = FastAPI(docs_url=None, redoc_url=None)  # hide the doc pages (e.g. in production)
client = TestClient(app)
print(client.get("/docs").status_code, client.get("/redoc").status_code, client.get("/openapi.json").status_code)

app2 = FastAPI(openapi_url=None)  # no schema -> no docs at all
client2 = TestClient(app2)
print(client2.get("/docs").status_code, client2.get("/openapi.json").status_code)`,
        lineByLine: [
          { lines: '4', text: 'Remove the two HTML pages; the JSON schema stays.' },
          { lines: '8', text: 'Remove the schema; the pages disappear too because they depend on it.' },
        ],
        run: 'python no_docs.py',
        output: `404 404 200
404 404`,
        outputNote: 'Real output (FastAPI 0.165).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Treating hidden docs as security.',
        why: 'Attackers can still call endpoints they guess.',
        fix: 'Protect endpoints with authentication; hiding docs is only reducing visibility.',
      },
      {
        mistake: '`/docs` shows a blank page offline.',
        why: 'Swagger UI loads its JavaScript/CSS from a CDN (cdn.jsdelivr.net).',
        fix: 'Have internet access, or self-host the assets (FastAPI docs: "Custom Docs UI Static Assets").',
      },
    ],
    bestPractices: [
      'Write a docstring and `summary` for every endpoint.',
      'Group endpoints with `tags`.',
      'Add `examples` to models so "Try it out" works with realistic data.',
    ],
    realWorld:
      'A bank exposes a partner API. Partners download `/openapi.json`, generate a Java client automatically, and test calls in the Swagger UI sandbox — no PDF manuals needed.',
    quiz: [
      {
        question: 'Where is the machine-readable API description served by default?',
        options: ['/docs', '/redoc', '/openapi.json', '/schema.xml'],
        answer: 2,
        explanation: '/docs and /redoc are HTML viewers of /openapi.json.',
      },
      {
        question: 'Where does an endpoint’s docstring appear?',
        options: ['Nowhere', 'As the operation description in the docs', 'In server logs', 'As a response header'],
        answer: 1,
        explanation: 'FastAPI copies the docstring into the OpenAPI "description".',
      },
      {
        question: 'What does `FastAPI(openapi_url=None)` do?',
        options: ['Hides only Swagger UI', 'Removes the schema and therefore all docs pages', 'Turns off validation', 'Nothing'],
        answer: 1,
        explanation: 'Without the schema the docs pages cannot work, so they are removed too.',
      },
    ],
  },
  {
    id: 'fastapi-type-validation',
    moduleId: 'm03',
    groupId: 'm03-features',
    title: 'Type Validation',
    summary: 'Type hints become runtime checks: FastAPI converts compatible input and rejects invalid input with a precise 422 error.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['python-type-hints', 'pydantic-role'],
    related: ['parameter-validation', 'validation-errors', 'pydantic-field', 'request-body'],
    keywords: ['validation', '422', 'type hints', 'unprocessable entity', 'type checking'],
    learningObjectives: [
      'Explain what validation means and why it must happen on the server',
      'Read a 422 error response (type, loc, msg, input)',
      'Predict which inputs are converted and which are rejected',
    ],
    what:
      '**Validation** means checking that incoming data matches what your code expects — right fields, right types, right ranges. In FastAPI, the *type hints* on your function parameters and Pydantic models **are** the validation rules.\n\nIf data is valid, FastAPI **converts** it (e.g. `"21"` → `21`, `"2004-05-17"` → `date`). If not, it returns **422 Unprocessable Content** listing every problem.',
    why:
      'Never trust the client. Browsers, mobile apps, scripts and attackers can send anything. Without validation, bad data crashes your code (500 errors) or, worse, silently corrupts your database.',
    how:
      '1. FastAPI collects raw values (strings from the URL, JSON from the body).\n2. Pydantic validates them against the declared types.\n3. It collects **all** errors, not just the first one.\n4. On failure FastAPI returns status 422 with `{"detail": [ ... ]}`. Each error has:\n   - `type` — machine-readable error code (`int_parsing`, `missing`…)\n   - `loc` — where: `["body", "age"]`, `["query", "limit"]`, `["path", "id"]`\n   - `msg` — human-readable message\n   - `input` — the value that was rejected\n5. Your function is **not** called.',
    when:
      'Every endpoint that receives data. Add stronger rules (min/max length, ranges, regex) with `Field`, `Query`, `Path` (Module 5 and 6).',
    where:
      'Signup forms, payment amounts, ML features, pagination parameters, IDs in URLs.',
    analogy:
      'Like an online form that highlights every wrong field in red before letting you submit — except here the server enforces it, so nobody can skip it.',
    explanation: [
      {
        heading: 'Type hints are not checked by plain Python',
        body: 'Plain Python ignores type hints at runtime: `def f(x: int)` happily accepts `"abc"`. FastAPI is special because it *reads* the hints and validates with Pydantic before calling you.',
      },
      {
        heading: '422 vs 400',
        body: 'FastAPI uses **422** for "the request is well-formed but the data is invalid". Use **400** yourself for business-rule errors ("coupon expired"). Module 12 shows how to customise validation error responses.',
      },
    ],
    syntax: 'class Model(BaseModel):\n    field: int          # required, must be an int (or int-like string)\n    other: date | None = None',
    examples: [
      {
        id: 'type-validation-signup',
        title: 'Conversion and multiple errors at once',
        language: 'python',
        filename: 'main.py',
        description: 'A signup endpoint with int and date fields. Watch how valid strings are converted and invalid ones are reported together.',
        code: `from datetime import date

from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()


class Signup(BaseModel):
    username: str
    age: int
    birthday: date
    newsletter: bool = False


@app.post("/signup")
def signup(data: Signup):
    return {"username": data.username, "age_type": type(data.age).__name__, "birthday": data.birthday}`,
        lineByLine: [
          { lines: '9-13', text: 'Three required fields and one optional field with a default.' },
          { lines: '17', text: 'FastAPI validates the JSON body into a Signup object before calling the function.' },
          { lines: '18', text: 'We return the type name of `age` to prove it was converted to int.' },
        ],
        executionSteps: [
          'Request 1: "21" → 21 (int), "2004-05-17" → date. Valid → 200.',
          'Request 2: "twenty" is not an int and "17/05/2004" is not an ISO date → both errors reported → 422.',
          'Request 3: username missing → "missing" error → 422.',
        ],
        run: 'fastapi dev main.py',
        request: `POST /signup {"username": "asha", "age": "21", "birthday": "2004-05-17"}
POST /signup {"username": "asha", "age": "twenty", "birthday": "17/05/2004"}
POST /signup {"age": 21, "birthday": "2004-05-17"}`,
        output: `200 {"username":"asha","age_type":"int","birthday":"2004-05-17"}
422 {"detail":[{"type":"int_parsing","loc":["body","age"],"msg":"Input should be a valid integer, unable to parse string as an integer","input":"twenty"},{"type":"date_from_datetime_parsing","loc":["body","birthday"],"msg":"Input should be a valid date or datetime, invalid character in year","input":"17/05/2004","ctx":{"error":"invalid character in year"}}]}
422 {"detail":[{"type":"missing","loc":["body","username"],"msg":"Field required","input":{"age":21,"birthday":"2004-05-17"}}]}`,
        outputNote: 'Real responses captured with FastAPI 0.165 / Pydantic 2.14 TestClient.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Validating again by hand inside the function.',
        why: 'Duplicated logic; FastAPI already guaranteed the types.',
        fix: 'Trust the types; add only business rules (e.g. "username already taken").',
      },
      {
        mistake: 'Sending dates in local formats like `17/05/2004`.',
        why: 'Pydantic expects ISO 8601 (`2004-05-17`).',
        fix: 'Use ISO dates in clients.',
      },
      {
        mistake: 'Using `dict` or `Any` as the body type.',
        why: 'Anything is accepted — validation and docs are lost.',
        fix: 'Define a Pydantic model.',
      },
    ],
    bestPractices: [
      'Use the most specific type possible (`int`, `date`, `EmailStr`, `Literal[...]`).',
      'Clients should read `loc` + `msg` to show helpful form errors.',
    ],
    realWorld:
      'A hospital appointment API declares `appointment_date: date` and `patient_id: int`. A buggy kiosk sending `"tomorrow"` gets a 422 instead of creating a broken record in the database.',
    quiz: [
      {
        question: 'Does plain Python (without FastAPI/Pydantic) enforce `def f(x: int)` at runtime?',
        options: ['Yes, always', 'No, type hints are ignored at runtime', 'Only for ints', 'Only in Python 3.13'],
        answer: 1,
        explanation: 'Hints are metadata; FastAPI uses them to run Pydantic validation.',
      },
      {
        question: 'What does `"loc": ["body", "age"]` mean?',
        options: ['The error is in a cookie', 'The `age` field in the JSON body is invalid', 'The server is located in /body', 'Age is missing from the URL'],
        answer: 1,
        explanation: 'loc = location: where the bad value came from.',
      },
      {
        question: 'How many errors does FastAPI report when two fields are invalid?',
        options: ['Only the first', 'Both', 'None — it returns 500', 'It depends on field order'],
        answer: 1,
        explanation: 'Pydantic collects all errors.',
      },
    ],
  },
  {
    id: 'fastapi-serialization',
    moduleId: 'm03',
    groupId: 'm03-features',
    title: 'Serialization: Python Objects to JSON',
    summary: 'FastAPI converts whatever you return — dicts, models, dates, UUIDs, Decimals — into JSON text automatically.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 12,
    prerequisites: ['what-is-json', 'pydantic-role'],
    related: ['response-model', 'pydantic-serialization', 'custom-responses'],
    keywords: ['serialization', 'json', 'jsonable_encoder', 'serialize', 'datetime json'],
    learningObjectives: [
      'Define serialization and deserialization',
      'See how FastAPI serialises special types (datetime, UUID, Decimal, set)',
      'Use jsonable_encoder when you need JSON-safe data yourself',
    ],
    what:
      '**Serialization** is converting in-memory Python objects into a format that can travel over the network — for APIs, usually **JSON** text. The reverse (JSON → Python objects) is **deserialization** (or parsing).\n\nPython’s `json` module cannot handle many common types (`datetime`, `UUID`, `Decimal`, Pydantic models). FastAPI handles them for you.',
    why:
      'HTTP only carries bytes. Your function works with rich Python objects. Something must translate reliably and consistently — dates in ISO format, UUIDs as strings — or every endpoint would need custom conversion code.',
    how:
      '1. Your function returns a value.\n2. If there is a **response model** (return type annotation or `response_model=`), Pydantic validates the value against it and serialises it (fast path in pydantic-core).\n3. Otherwise FastAPI uses `jsonable_encoder` to convert the value into JSON-compatible types (dict, list, str, int, float, bool, None).\n4. The result is encoded as JSON bytes and wrapped in a `JSONResponse` with `content-type: application/json`.',
    when:
      'Automatically on every normal return. Call `jsonable_encoder` yourself when storing data in a JSON-only place (a cache, a NoSQL document) or building a custom response.',
    where:
      'Timestamps in API responses (`"2026-01-15T09:30:00Z"`), IDs as UUID strings, money as strings to avoid float rounding.',
    analogy:
      'Like packing furniture for shipping: you disassemble it into flat boxes (JSON) that fit in a truck (HTTP); the receiver reassembles it (deserialization).',
    explanation: [
      {
        heading: 'How special types become JSON',
        body: '- `datetime` → ISO 8601 string (`"2026-01-15T09:30:00Z"`).\n- `date` → `"2026-01-15"`.\n- `UUID` → string.\n- `Decimal` → string in Pydantic models (keeps exact precision).\n- `set` / `tuple` → JSON array.\n- Pydantic model → JSON object.',
      },
    ],
    syntax: 'from fastapi.encoders import jsonable_encoder\nsafe = jsonable_encoder(obj)  # dict/list of JSON-compatible values',
    examples: [
      {
        id: 'serialization-special-types',
        title: 'Returning special types',
        language: 'python',
        filename: 'main.py',
        description: 'The endpoint returns a model containing a UUID, a Decimal, a timezone-aware datetime and a set.',
        code: `from datetime import datetime, timezone
from decimal import Decimal
from uuid import UUID

from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()


class Order(BaseModel):
    id: UUID
    total: Decimal
    created_at: datetime
    tags: set[str]


@app.get("/orders/latest")
def latest_order() -> Order:
    return Order(
        id=UUID("12345678-1234-5678-1234-567812345678"),
        total=Decimal("19.99"),
        created_at=datetime(2026, 1, 15, 9, 30, tzinfo=timezone.utc),
        tags={"express"},
    )`,
        lineByLine: [
          { lines: '11-15', text: 'A model using types that plain `json.dumps` cannot handle.' },
          { lines: '18', text: '`-> Order` makes Order the response model, so Pydantic serialises it.' },
          { lines: '20-25', text: 'Build and return a normal Python object.' },
        ],
        run: 'fastapi dev main.py',
        request: 'GET /orders/latest',
        output: `200 {"id":"12345678-1234-5678-1234-567812345678","total":"19.99","created_at":"2026-01-15T09:30:00Z","tags":["express"]}`,
        outputNote: 'Real response (FastAPI 0.165 / Pydantic 2.14). Note Decimal is serialised as a string.',
      },
      {
        id: 'jsonable-encoder-demo',
        title: 'json.dumps vs jsonable_encoder',
        language: 'python',
        filename: 'encoder_demo.py',
        description: 'Why FastAPI needs its own encoder.',
        code: `import json
from datetime import datetime
from uuid import UUID

from fastapi.encoders import jsonable_encoder

data = {"id": UUID("12345678-1234-5678-1234-567812345678"), "when": datetime(2026, 1, 15, 9, 30)}

try:
    json.dumps(data)
except TypeError as e:
    print("json.dumps failed:", e)

safe = jsonable_encoder(data)
print(safe)
print(json.dumps(safe))`,
        lineByLine: [
          { lines: '9-12', text: 'The standard library cannot serialise UUID/datetime.' },
          { lines: '14', text: 'jsonable_encoder converts them into plain strings.' },
          { lines: '16', text: 'Now json.dumps works.' },
        ],
        run: 'python encoder_demo.py',
        output: `json.dumps failed: Object of type UUID is not JSON serializable
{'id': '12345678-1234-5678-1234-567812345678', 'when': '2026-01-15T09:30:00'}
{"id": "12345678-1234-5678-1234-567812345678", "when": "2026-01-15T09:30:00"}`,
        outputNote: 'Real output (FastAPI 0.165).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Calling `json.dumps(...)` yourself and returning the string.',
        why: 'FastAPI will serialise the string again → the client gets a JSON string containing escaped JSON.',
        fix: 'Return the dict/model and let FastAPI serialise it.',
      },
      {
        mistake: 'Returning ORM objects or custom classes without a response model.',
        why: 'The encoder may not know how to convert them, or may leak internal fields.',
        fix: 'Declare a Pydantic response model (Module 5 Response Models).',
      },
    ],
    bestPractices: [
      'Use timezone-aware datetimes (UTC) in APIs.',
      'Use Decimal for money and expect it as a string in JSON.',
      'Always declare a response model for anything non-trivial.',
    ],
    realWorld:
      'An accounting API returns invoice totals as Decimal. Because they are serialised as strings like `"19.99"`, the JavaScript frontend avoids floating-point rounding errors when displaying sums.',
    quiz: [
      {
        question: 'What is serialization?',
        options: ['Validating input', 'Converting Python objects into a transferable format like JSON', 'Sorting routes', 'Compressing files'],
        answer: 1,
        explanation: 'Serialization = objects → text/bytes; deserialization = the reverse.',
      },
      {
        question: 'How is a `datetime` serialised by FastAPI?',
        options: ['As a Unix timestamp', 'As an ISO 8601 string', 'It raises an error', 'As a Python repr'],
        answer: 1,
        explanation: 'e.g. "2026-01-15T09:30:00Z".',
      },
      {
        question: 'What happens if you `return json.dumps(data)`?',
        options: ['Works perfectly', 'The response becomes a JSON-encoded string of your JSON (double encoded)', 'Raises 422', 'Returns XML'],
        answer: 1,
        explanation: 'FastAPI serialises the returned string again.',
      },
    ],
  },
  {
    id: 'fastapi-performance',
    moduleId: 'm03',
    groupId: 'm03-features',
    title: 'High-Performance Architecture (Honestly)',
    summary: 'Where FastAPI’s speed really comes from — ASGI + async I/O, Starlette, uvloop/httptools, Rust-based pydantic-core — and its limits.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['asgi-vs-wsgi', 'uvicorn', 'python-async-await'],
    related: ['sync-vs-async', 'def-vs-async-def', 'fastapi-vs-express', 'horizontal-scaling'],
    keywords: ['performance', 'speed', 'benchmarks', 'concurrency', 'async io', 'uvloop'],
    learningObjectives: [
      'Name the real sources of FastAPI’s performance',
      'Show with a test that async endpoints overlap waiting time',
      'Explain why blocking calls and CPU-heavy work ruin the benefit',
    ],
    what:
      'FastAPI is often listed among the fastest Python frameworks. The speed comes from its building blocks, not magic:\n- **ASGI + async I/O** — while one request awaits a database or network call, the event loop serves others.\n- **Starlette** — a thin, efficient ASGI toolkit.\n- **Uvicorn with uvloop + httptools** — a fast event loop and a C-based HTTP parser.\n- **pydantic-core** — validation and serialization written in Rust.',
    why:
      'Understanding *where* speed comes from tells you how to keep it — and when it will not help. Benchmarks vary hugely with hardware, server settings, JSON size and database. A "hello world" benchmark says little about your real app.',
    how:
      'Concurrency for I/O: in `async def` endpoints, each `await` (DB query, HTTP call, `asyncio.sleep`) hands control back to the event loop, so many requests can be "in progress" in one process. CPU-bound work (heavy maths, image processing, model training) holds the CPU and is limited by Python’s GIL — you scale it with more processes (workers), task queues or native libraries.',
    when:
      'Async benefits shine when endpoints mostly **wait**: databases, external APIs, LLM calls, file/network I/O.',
    whenNot:
      'If an endpoint mostly **computes**, async alone will not speed it up; and calling blocking functions inside `async def` makes things *worse* (see example).',
    where:
      'API gateways that call several microservices; LLM apps waiting on model providers; chat/WebSocket servers with many idle connections.',
    analogy:
      'A chef who starts boiling water and, instead of staring at the pot, chops vegetables for the next order (async). But if the chef must knead dough by hand for 10 minutes (CPU work), no clever scheduling helps — you need more chefs (processes).',
    explanation: [
      {
        heading: 'Honest performance checklist',
        body: '- Most latency is usually the **database** — add indexes, avoid N+1 queries, use connection pools.\n- Use **async libraries** inside `async def` (httpx.AsyncClient, async DB drivers).\n- Use plain `def` for blocking libraries — FastAPI runs them in a thread pool.\n- Run **multiple worker processes** in production to use all CPU cores.\n- Measure your own app (e.g. with locust or k6); do not trust generic benchmarks.',
      },
      {
        heading: 'About benchmarks',
        body: 'Independent benchmarks (e.g. TechEmpower) show FastAPI/Starlette near the top among Python frameworks, but often behind Go/Rust/Node frameworks in raw throughput. Results change between versions and setups — treat them as rough guidance, not a promise.',
      },
    ],
    syntax: '@app.get("/io")\nasync def io_bound():\n    data = await client.get(url)   # await = let others run while waiting\n    return data.json()',
    examples: [
      {
        id: 'perf-async-overlap',
        title: '10 waiting requests in about 1 second',
        language: 'python',
        filename: 'concurrency_demo.py',
        description: 'Each request waits 1 s (simulating a database call). Sent concurrently to an `async def` endpoint, they overlap.',
        code: `import asyncio
import time

import httpx
from fastapi import FastAPI

app = FastAPI()


@app.get("/slow-io")
async def slow_io():
    await asyncio.sleep(1)  # pretend: waiting 1 s for a database / another API
    return {"done": True}


async def main():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        start = time.perf_counter()
        responses = await asyncio.gather(*[client.get("/slow-io") for _ in range(10)])
        elapsed = time.perf_counter() - start
    print("status codes:", {r.status_code for r in responses})
    print(f"10 requests that each wait 1 s finished in {elapsed:.1f} s")


asyncio.run(main())`,
        lineByLine: [
          { lines: '10-13', text: 'An async endpoint that awaits a non-blocking 1-second sleep.' },
          { lines: '17-18', text: 'An in-memory async client that calls the app directly.' },
          { lines: '20', text: '`asyncio.gather` sends 10 requests at the same time.' },
        ],
        run: 'python concurrency_demo.py',
        output: `status codes: {200}
10 requests that each wait 1 s finished in 1.0 s`,
        outputNote: 'Real output. Timing may vary slightly by machine.',
      },
      {
        id: 'perf-blocking-mistake',
        title: 'The classic mistake: blocking inside async def',
        language: 'python',
        filename: 'blocking_demo.py',
        description: 'Same idea, but using `time.sleep` (blocking) inside `async def`. The event loop is frozen, so requests run one after another.',
        code: `import asyncio
import time

import httpx
from fastapi import FastAPI

app = FastAPI()


@app.get("/blocking")
async def blocking():
    time.sleep(1)  # WRONG inside async def: blocks the whole event loop
    return {"done": True}


async def main():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        start = time.perf_counter()
        await asyncio.gather(*[client.get("/blocking") for _ in range(5)])
        print(f"5 requests finished in {time.perf_counter() - start:.1f} s")


asyncio.run(main())`,
        lineByLine: [
          { lines: '12', text: '`time.sleep` does not yield to the event loop — nothing else can run for 1 s.' },
          { lines: '20', text: 'Five concurrent requests are therefore processed one by one.' },
        ],
        run: 'python blocking_demo.py',
        output: '5 requests finished in 5.0 s',
        outputNote: 'Real output. Fix: use `await asyncio.sleep(1)` / async libraries, or declare the endpoint with plain `def` so FastAPI runs it in a thread pool.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using `requests`, `time.sleep` or sync DB drivers inside `async def`.',
        why: 'They block the event loop; all requests slow down.',
        fix: 'Use async libraries, or make the endpoint `def`.',
      },
      {
        mistake: 'Expecting async to speed up CPU-heavy work.',
        why: 'Async overlaps waiting, not computing.',
        fix: 'Use worker processes, background task queues, or optimised native libraries.',
      },
      {
        mistake: 'Choosing a framework only from a benchmark chart.',
        why: 'Benchmarks measure tiny endpoints in ideal conditions.',
        fix: 'Load-test your real app with realistic data.',
      },
    ],
    bestPractices: [
      'Keep blocking work out of `async def` endpoints.',
      'Run several Uvicorn workers in production (one per CPU core is a common start).',
      'Profile and measure before optimising.',
    ],
    realWorld:
      'An LLM chat backend waits 2–10 seconds per request for the model provider. With `async def` and `httpx.AsyncClient`, one process handles hundreds of simultaneous chats, because almost all time is spent waiting, not computing.',
    quiz: [
      {
        question: 'Which is NOT a real source of FastAPI’s speed?',
        options: ['ASGI + async I/O', 'Rust-based pydantic-core', 'uvloop/httptools in Uvicorn', 'It compiles Python to machine code'],
        answer: 3,
        explanation: 'FastAPI runs normal CPython; speed comes from its stack and async I/O.',
      },
      {
        question: '10 requests each awaiting `asyncio.sleep(1)` concurrently take about…',
        options: ['10 s', '1 s', '0 s', '5 s'],
        answer: 1,
        explanation: 'The waits overlap on the event loop.',
      },
      {
        question: 'What happens with `time.sleep(1)` inside `async def` for 5 concurrent requests?',
        options: ['~1 s total', '~5 s total — the loop is blocked', 'A 422 error', 'The server restarts'],
        answer: 1,
        explanation: 'Blocking calls freeze the event loop, serialising requests.',
      },
    ],
  },
];
