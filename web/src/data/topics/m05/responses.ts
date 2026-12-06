import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: 'response-model',
    moduleId: 'm05',
    groupId: 'm05-responses',
    title: 'Response Models',
    summary: 'Declare the output shape with a return type or response_model= — FastAPI validates, filters (e.g. hides passwords) and documents the response.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 20,
    prerequisites: ['request-body', 'pydantic-role'],
    related: ['fastapi-serialization', 'pydantic-serialization', 'openapi-schema', 'status-codes-in-fastapi'],
    keywords: ['response_model', 'return type', 'output schema', 'filter fields', 'response_model_exclude_unset'],
    learningObjectives: [
      'Declare a response model with a return annotation or `response_model=`',
      'Use a response model to filter out sensitive fields',
      'Know when to use `response_model=` instead of the return type',
    ],
    what:
      'A **response model** is a Pydantic model describing what an endpoint **returns**. Declare it in one of two ways:\n- **Return type annotation**: `def create_user(...) -> UserBase:`\n- **Decorator argument**: `@app.get("/users/{username}", response_model=UserBase)`\n\nFastAPI then validates the returned data against the model, **drops any fields not in the model**, serialises it to JSON, and documents the schema in /docs.',
    why:
      'Your internal data often contains things clients must never see — password hashes, internal flags, other users’ data. A response model is a whitelist: only declared fields leave the server. It also gives frontends an exact, documented contract.',
    how:
      '1. Your function returns something: a model, a dict, an ORM object.\n2. FastAPI validates it against the response model (using attribute or key access).\n3. Fields not in the model are removed; missing required fields cause a server error (`ResponseValidationError` → 500), because the server broke its own contract.\n4. The result is serialised by pydantic-core (fast) and sent.\n\nIf you set both, `response_model=` takes priority over the return annotation.',
    when:
      'On every endpoint that returns structured data — especially anything derived from database records or user accounts.',
    whenNot:
      'When returning a `Response` object directly (HTMLResponse, files, redirects) — FastAPI sends it as-is without response-model processing.',
    where:
      '`UserOut` without `password_hash`, `OrderPublic` without internal cost fields, ML `PredictionOut` with `label`, `probability`, `model_version`.',
    analogy:
      'A press officer who reads a statement before it goes public and cuts every line that is not on the approved list.',
    explanation: [
      {
        heading: 'Return type vs response_model=',
        body: '- Use the **return type** when you return exactly that model (or a subclass). Type checkers are happy and docs are generated.\n- Use **`response_model=`** when you return something else (a dict, an ORM object, a different class) but want it filtered and documented as the model. Annotating `-> UserBase` while returning a dict would upset type checkers.',
      },
      {
        heading: 'Input model vs output model',
        body: 'Typical pattern: `UserBase` (shared fields) → `UserIn(UserBase)` adds `password` → the endpoint returns `UserBase`. Returning a `UserIn` instance is valid for the type checker (it is a subclass), and FastAPI still filters out `password`.',
      },
      {
        heading: 'Leaving out defaults: response_model_exclude_unset',
        body: '`@app.get(..., response_model=Item, response_model_exclude_unset=True)` omits fields that were never set and only have defaults. Real result for stored `{"name": "Foo"}` with defaults `description=None, tax=10.5`: `{"name":"Foo"}`; for `{"name": "Bar", "tax": 20.0}`: `{"name":"Bar","tax":20.0}`. Related options: `response_model_exclude_none`, `response_model_include`, `response_model_exclude`.',
      },
    ],
    syntax: '@app.post("/users")\ndef create_user(user: UserIn) -> UserBase: ...\n\n@app.get("/users/{username}", response_model=UserBase)\ndef read_user(username: str): ...',
    examples: [
      {
        id: 'response-model-filter',
        title: 'Never leak passwords: filtering with response models',
        language: 'python',
        filename: 'main.py',
        code: `from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

app = FastAPI()


class UserBase(BaseModel):
    username: str
    email: str


class UserIn(UserBase):
    password: str


fake_db: dict[str, dict] = {}


@app.post("/users", status_code=201)
def create_user(user: UserIn) -> UserBase:
    fake_db[user.username] = user.model_dump(exclude={"password"}) | {"password_hash": "fakehash$" + user.password[::-1]}
    return user  # a UserIn (has password) -> filtered down to UserBase


@app.get("/users/{username}", response_model=UserBase)
def read_user(username: str):
    if username not in fake_db:
        raise HTTPException(status_code=404, detail="User not found")
    return fake_db[username]  # a dict that includes password_hash -> filtered`,
        lineByLine: [
          { lines: '7-13', text: 'Shared fields in UserBase; UserIn adds the password (input only).' },
          { lines: '20', text: 'Return annotation `-> UserBase` is the response model.' },
          { lines: '21', text: 'Store a fake hash, never the plain password (real apps use pwdlib/argon2 — Module 10).' },
          { lines: '22', text: 'Returning the full UserIn is fine — FastAPI strips `password`.' },
          { lines: '25', text: '`response_model=` because the function returns a dict, not a UserBase.' },
          { lines: '29', text: 'The dict has `password_hash`; it is filtered out of the response.' },
        ],
        executionSteps: [
          'POST /users: body validated as UserIn; record stored with password_hash.',
          'create_user returns the UserIn; FastAPI validates it as UserBase → only username and email remain → 201.',
          'GET /users/asha: the stored dict is filtered through UserBase → password_hash never leaves the server.',
        ],
        run: 'fastapi dev main.py',
        request: `POST /users  {"username": "asha", "email": "asha@example.com", "password": "s3cret!"}
GET /users/asha
GET /users/bob`,
        output: `POST /users -> 201 {"username":"asha","email":"asha@example.com"}
GET /users/asha -> 200 {"username":"asha","email":"asha@example.com"}
GET /users/bob -> 404 {"detail":"User not found"}

(stored internally: {'username': 'asha', 'email': 'asha@example.com', 'password_hash': 'fakehash$!terc3s'})`,
        outputNote: 'Real output (FastAPI 0.165 TestClient). In /openapi.json the 201 response references "#/components/schemas/UserBase".',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Returning ORM objects or dicts without any response model.',
        why: 'Everything is serialised — including secrets — and the docs show `schema: {}`.',
        fix: 'Always declare a response model.',
      },
      {
        mistake: 'Returning data missing a required field of the response model.',
        why: 'FastAPI raises `ResponseValidationError` and the client gets 500 Internal Server Error (real: `{"type": "missing", "loc": ("response", "email")}`).',
        fix: 'Return complete data or make the field optional in the output model.',
      },
      {
        mistake: 'Annotating `-> UserOut` but returning a dict.',
        why: 'Works at runtime but type checkers report an error.',
        fix: 'Use `response_model=UserOut` for that case.',
      },
    ],
    bestPractices: [
      'Separate input and output models; never put secrets in output models.',
      'Prefer return annotations; fall back to `response_model=` when returning other types.',
      'Use `response_model_exclude_unset=True` for sparse resources when appropriate.',
    ],
    realWorld:
      'A security review of a startup’s API found user endpoints returning `password_hash` and `is_admin`. Adding `UserPublic` response models to every user endpoint fixed the leak in one afternoon, without touching the database code.',
    quiz: [
      {
        question: 'Your function returns a dict with an extra field `password_hash`; response model has only `username`. What does the client get?',
        options: ['Both fields', 'Only username', 'A 422 error', 'An empty object'],
        answer: 1,
        explanation: 'Response models filter out undeclared fields.',
      },
      {
        question: 'If both `response_model=A` and `-> B` are set, which wins?',
        options: ['A (response_model)', 'B (annotation)', 'Neither', 'Error'],
        answer: 0,
        explanation: 'response_model takes priority.',
      },
      {
        question: 'What happens if the returned data misses a required response field?',
        options: ['422 to the client', '500 (ResponseValidationError)', 'The field is null', 'It is ignored'],
        answer: 1,
        explanation: 'It is a server-side bug, so FastAPI fails with 500.',
      },
    ],
    challenge: {
      title: 'Public product',
      description: 'You store products as `{"id", "name", "price", "cost_price"}`. Write `GET /products/{product_id}` that never exposes `cost_price`.',
      hints: ['Create ProductPublic with id, name, price.', 'Use response_model= because you return a dict.'],
      solution: `from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()

products = {1: {"id": 1, "name": "Mug", "price": 9.5, "cost_price": 2.1}}


class ProductPublic(BaseModel):
    id: int
    name: str
    price: float


@app.get("/products/{product_id}", response_model=ProductPublic)
def read_product(product_id: int):
    return products[product_id]`,
    },
  },
  {
    id: 'status-codes-in-fastapi',
    moduleId: 'm05',
    groupId: 'm05-responses',
    title: 'Response Status Codes',
    summary: 'Set the default success code with status_code=, return errors with HTTPException, and change the code at runtime via the Response parameter.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['http-status-codes', 'post-requests'],
    related: ['http-exception', 'delete-requests', 'response-model', 'custom-responses'],
    keywords: ['status code', 'status_code', '201', '204', '404', 'HTTPException', 'fastapi.status'],
    learningObjectives: [
      'Set a default status code on an endpoint',
      'Return error statuses with HTTPException',
      'Change the status code dynamically with a Response parameter',
    ],
    what:
      'A **status code** is the three-digit number at the start of every HTTP response telling the client what happened: **2xx** success, **3xx** redirect, **4xx** client error, **5xx** server error. FastAPI defaults to **200** for normal returns, **422** for validation errors and **500** for unhandled exceptions.',
    why:
      'Clients make decisions from status codes (show “created!”, redirect to login, show “not found”, retry later) without parsing the body. Correct codes make your API predictable and work well with tools, caches and monitoring.',
    how:
      '- **Default success code**: `@app.post("/tasks", status_code=201)`. Use constants from `fastapi.status` (`status.HTTP_201_CREATED`) for readability.\n- **Errors**: `raise HTTPException(status_code=404, detail="Task not found")` stops the function and returns `{"detail": ...}` with that code.\n- **Dynamic success code**: add a `response: Response` parameter and set `response.status_code = 201` inside the function — the returned data is still processed normally.',
    when:
      'Always choose deliberately: 201 for creation, 204 for “done, nothing to return”, 404 when a resource is missing, 400/409 for business-rule conflicts, 401/403 for auth problems.',
    where:
      'Every endpoint. Monitoring dashboards graph 4xx/5xx rates; alerting fires on 5xx spikes.',
    analogy:
      'Traffic lights for clients: green (2xx) go ahead, yellow (3xx) go somewhere else, red (4xx/5xx) stop — and the colour alone tells you what to do.',
    explanation: [
      {
        heading: 'The codes you will use most',
        body: '- `200 OK` — success with a body.\n- `201 Created` — new resource created.\n- `204 No Content` — success, empty body (DELETE).\n- `400 Bad Request` — request makes no sense for business rules.\n- `401 Unauthorized` — not logged in / bad credentials.\n- `403 Forbidden` — logged in but not allowed.\n- `404 Not Found` — resource does not exist.\n- `409 Conflict` — e.g. username already taken.\n- `422 Unprocessable Content` — validation failed (FastAPI automatic). In current FastAPI the constant is `status.HTTP_422_UNPROCESSABLE_CONTENT`.\n- `500 Internal Server Error` — bug or unhandled exception.',
      },
      {
        heading: 'HTTPException in short',
        body: 'Raise it anywhere inside the endpoint (or in functions it calls). You can add headers: `HTTPException(401, detail="...", headers={"WWW-Authenticate": "Bearer"})`. Module 12 covers custom error handling.',
      },
    ],
    syntax: '@app.post("/items", status_code=status.HTTP_201_CREATED)\n...\nraise HTTPException(status_code=404, detail="Not found")\n...\ndef handler(response: Response):\n    response.status_code = 202',
    examples: [
      {
        id: 'status-codes-tasks',
        title: '201 on create, 404 on missing, 201-or-200 on upsert',
        language: 'python',
        filename: 'main.py',
        code: `from fastapi import FastAPI, HTTPException, Response, status
from pydantic import BaseModel

app = FastAPI()


class Task(BaseModel):
    title: str


tasks: dict[int, str] = {}


@app.post("/tasks", status_code=status.HTTP_201_CREATED)
def create_task(task: Task):
    task_id = len(tasks) + 1
    tasks[task_id] = task.title
    return {"id": task_id, "title": task.title}


@app.get("/tasks/{task_id}")
def read_task(task_id: int):
    if task_id not in tasks:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    return {"id": task_id, "title": tasks[task_id]}


@app.put("/tasks/{task_id}")
def upsert_task(task_id: int, task: Task, response: Response):
    if task_id not in tasks:
        response.status_code = status.HTTP_201_CREATED  # created a new one
    tasks[task_id] = task.title
    return {"id": task_id, "title": task.title}`,
        lineByLine: [
          { lines: '15', text: 'Default success status for this endpoint: 201.' },
          { lines: '24-25', text: 'Missing task → HTTPException → 404 JSON, function stops.' },
          { lines: '29', text: 'Ask FastAPI for the outgoing Response object.' },
          { lines: '30-31', text: 'Change the status only when a new task is created; otherwise 200.' },
        ],
        executionSteps: [
          'POST /tasks → 201 (decorator default).',
          'GET /tasks/5 → not found → HTTPException → 404.',
          'PUT /tasks/5 (new) → response.status_code set to 201.',
          'PUT /tasks/5 again (exists) → default 200.',
        ],
        run: 'fastapi dev main.py',
        request: 'POST /tasks {"title": "Write docs"}\nGET /tasks/1\nGET /tasks/5\nPUT /tasks/5 {"title": "Deploy"}\nPUT /tasks/5 {"title": "Deploy v2"}',
        output: `POST /tasks -> 201 {"id":1,"title":"Write docs"}
GET /tasks/1 -> 200 {"id":1,"title":"Write docs"}
GET /tasks/5 -> 404 {"detail":"Task not found"}
PUT /tasks/5 -> 201 {"id":5,"title":"Deploy"}
PUT /tasks/5 -> 200 {"id":5,"title":"Deploy v2"}`,
        outputNote: 'Real output (FastAPI 0.165 TestClient).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Returning `{"error": "not found"}` with status 200.',
        why: 'Clients and monitoring think it succeeded.',
        fix: 'Raise `HTTPException(status_code=404, ...)`.',
      },
      {
        mistake: '`return HTTPException(...)` instead of `raise`.',
        why: 'Returning it just serialises the object with status 200.',
        fix: 'Always `raise` exceptions.',
      },
      {
        mistake: 'Using 400 for everything.',
        why: 'Clients cannot react specifically (re-login on 401, show “not found” on 404).',
        fix: 'Pick the most specific code.',
      },
    ],
    bestPractices: [
      'Use `fastapi.status` constants instead of bare numbers.',
      'Document extra error responses with `responses={404: {"description": "Not found"}}`.',
      'Reserve 5xx for genuine server problems.',
    ],
    realWorld:
      'A mobile app shows a “Session expired, please log in” screen whenever any API call returns 401, and a retry button on 503. That logic only works because the backend uses status codes consistently.',
    quiz: [
      {
        question: 'How do you make a POST endpoint return 201 by default?',
        options: ['return 201', '@app.post(..., status_code=201)', 'raise HTTPException(201)', 'Response(201)'],
        answer: 1,
        explanation: 'status_code= on the decorator sets the default success code.',
      },
      {
        question: 'What does `return HTTPException(status_code=404)` do?',
        options: ['Returns 404', 'Returns 200 with the exception serialised — a bug', 'Crashes the server', 'Returns 422'],
        answer: 1,
        explanation: 'Exceptions must be raised.',
      },
      {
        question: 'Best code for “username already taken”?',
        options: ['200', '404', '409', '500'],
        answer: 2,
        explanation: '409 Conflict.',
      },
    ],
  },
  {
    id: 'custom-responses',
    moduleId: 'm05',
    groupId: 'm05-responses',
    title: 'Custom Responses (JSON, HTML, Text, Redirect)',
    summary: 'Return JSONResponse, HTMLResponse, PlainTextResponse or RedirectResponse when you need a different content type, status, headers or a redirect.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['status-codes-in-fastapi', 'starlette'],
    related: ['fastapi-headers', 'fastapi-cookies', 'streaming-responses', 'response-model'],
    keywords: ['JSONResponse', 'HTMLResponse', 'PlainTextResponse', 'RedirectResponse', 'response_class'],
    learningObjectives: [
      'Return non-JSON content with the right content type',
      'Use response_class to document the content type',
      'Redirect clients with 307/301',
    ],
    what:
      'Normally you return data and FastAPI wraps it in JSON. A **custom response** is a `Response` object you create yourself (classes from Starlette, re-exported in `fastapi.responses`):\n- `JSONResponse` — JSON with custom status/headers.\n- `HTMLResponse` — an HTML page (`text/html`).\n- `PlainTextResponse` — plain text (`text/plain`).\n- `RedirectResponse` — send the client to another URL (`Location` header).\n- Also `FileResponse`, `StreamingResponse` (Module 14).',
    why:
      'Not everything is JSON: health checks for load balancers expect text, OAuth flows need redirects, small admin pages need HTML, and sometimes you need full control over status and headers.',
    how:
      '- **Return the object directly**: `return JSONResponse(content=..., status_code=202, headers={...})`. FastAPI sends it as-is — **no response-model validation or filtering**, so you must pass JSON-compatible content.\n- **Or set `response_class=`** on the decorator and return a plain string: `@app.get("/html", response_class=HTMLResponse)`. This also documents the content type in OpenAPI (`text/html`).\n- `RedirectResponse(url)` uses **307 Temporary Redirect** by default (keeps the method); pass `status_code=301` (permanent) or `303` (see other, e.g. after a form POST).',
    when:
      'HTML snippets, text health checks, redirects (old URLs, login flows), JSON with special status/headers.',
    whenNot:
      'For ordinary JSON data, just return dicts/models — you keep validation, filtering and docs.',
    where:
      '`GET /` redirecting to `/docs`, `GET /healthz` returning `OK`, OAuth callback redirects, legacy URL redirects.',
    analogy:
      'Usually the restaurant serves food on the standard plate (JSON). Custom responses are when you ask for a takeaway box, a soup bowl, or “please go to the other branch” (redirect).',
    explanation: [
      {
        heading: 'Returning a Response bypasses the response model',
        body: 'If you `return JSONResponse(...)`, FastAPI does not run `response_model` filtering or `jsonable_encoder` on it. Convert special types yourself (`jsonable_encoder(obj)`) before putting them in `content`.',
      },
      {
        heading: 'Redirect codes',
        body: '- `301 Moved Permanently` — browsers/search engines remember the new URL.\n- `302 Found` / `303 See Other` — temporary; 303 tells the client to follow with GET (classic after form submission).\n- `307 Temporary Redirect` / `308 Permanent Redirect` — keep the original method and body.',
      },
    ],
    syntax: 'from fastapi.responses import HTMLResponse, JSONResponse, PlainTextResponse, RedirectResponse\n\nreturn JSONResponse(content={...}, status_code=202, headers={...})\n\n@app.get("/page", response_class=HTMLResponse)\ndef page(): return "<h1>Hi</h1>"\n\nreturn RedirectResponse(url="/new", status_code=301)',
    examples: [
      {
        id: 'custom-responses-all',
        title: 'Four response types',
        language: 'python',
        filename: 'main.py',
        code: `from fastapi import FastAPI
from fastapi.responses import HTMLResponse, JSONResponse, PlainTextResponse, RedirectResponse

app = FastAPI()


@app.get("/json")
def custom_json():
    return JSONResponse(content={"message": "Accepted"}, status_code=202, headers={"X-Job-Id": "42"})


@app.get("/html", response_class=HTMLResponse)
def html_page():
    return "<h1>Hello from FastAPI</h1>"


@app.get("/text", response_class=PlainTextResponse)
def plain_text():
    return "OK"


@app.get("/old-docs")
def old_docs():
    return RedirectResponse(url="/docs")  # 307 Temporary Redirect by default


@app.get("/moved")
def moved():
    return RedirectResponse(url="/html", status_code=301)  # permanent`,
        lineByLine: [
          { lines: '7-9', text: 'JSON with a custom status (202 Accepted) and a custom header.' },
          { lines: '12-14', text: 'response_class: return a str, FastAPI wraps it in HTMLResponse and documents text/html.' },
          { lines: '17-19', text: 'Plain text, e.g. for load-balancer health checks.' },
          { lines: '22-24', text: 'Temporary redirect (307) with a Location header.' },
          { lines: '27-29', text: 'Permanent redirect (301).' },
        ],
        executionSteps: [
          'Each function returns a Response (or a string wrapped by response_class).',
          'FastAPI sends status, content-type and headers exactly as set.',
          'Redirect responses have an empty body and a Location header; browsers then request the new URL.',
        ],
        run: 'fastapi dev main.py',
        request: 'GET /json\nGET /html\nGET /text\nGET /old-docs\nGET /moved',
        output: `GET /json -> 202 | content-type: application/json | x-job-id: 42 | body: {"message":"Accepted"}
GET /html -> 200 | content-type: text/html; charset=utf-8 | body: <h1>Hello from FastAPI</h1>
GET /text -> 200 | content-type: text/plain; charset=utf-8 | body: OK
GET /old-docs -> 307 | location: /docs | body: (empty)
GET /moved -> 301 | location: /html | body: (empty)`,
        outputNote: 'Real output (FastAPI 0.165 TestClient with follow_redirects=False so the redirect itself is visible). OpenAPI documents /html as {"text/html": {"schema": {"type": "string"}}}.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Returning an HTML string without `response_class=HTMLResponse`.',
        why: 'FastAPI JSON-encodes it → the browser shows `"<h1>...</h1>"` in quotes.',
        fix: 'Use `response_class=HTMLResponse` or return `HTMLResponse(...)`.',
      },
      {
        mistake: 'Putting datetimes/models directly into `JSONResponse(content=...)`.',
        why: 'No automatic encoding → TypeError.',
        fix: '`JSONResponse(content=jsonable_encoder(obj))`.',
      },
      {
        mistake: 'Using 301 for a temporary redirect.',
        why: 'Browsers cache 301s; changing it later is painful.',
        fix: 'Use 307/302 unless the move is truly permanent.',
      },
    ],
    bestPractices: [
      'Prefer returning data + response models; use Response classes only when needed.',
      'Use `response_class=` so docs show the right content type.',
      'For real HTML pages use Jinja2Templates (included in fastapi[standard]).',
    ],
    realWorld:
      'After a company renamed `/api/v1/reports` to `/api/v2/reports`, the old endpoint returns `RedirectResponse("/api/v2/reports", status_code=308)` so old clients keep working while they migrate.',
    quiz: [
      {
        question: 'Default status of `RedirectResponse(url="/x")`?',
        options: ['301', '302', '307', '200'],
        answer: 2,
        explanation: '307 Temporary Redirect.',
      },
      {
        question: 'Does returning `JSONResponse(...)` apply the response_model filter?',
        options: ['Yes', 'No — it is sent as-is', 'Only for 200', 'Only with response_class'],
        answer: 1,
        explanation: 'Response objects bypass response-model processing.',
      },
      {
        question: 'How do you return an HTML string and have docs show text/html?',
        options: ['return "<h1>"', '@app.get(..., response_class=HTMLResponse)', 'headers={"html": True}', 'status_code=200'],
        answer: 1,
        explanation: 'response_class sets the wrapper and the documented content type.',
      },
    ],
  },
  {
    id: 'fastapi-headers',
    moduleId: 'm05',
    groupId: 'm05-responses',
    title: 'Headers (Reading and Setting)',
    summary: 'Read request headers with Header() (underscores become hyphens) and set response headers via the Response parameter or a Response class.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['http-headers', 'multiple-parameters'],
    related: ['fastapi-cookies', 'custom-responses', 'api-keys', 'cors'],
    keywords: ['Header', 'request headers', 'response headers', 'User-Agent', 'X-API-Key', 'Cache-Control'],
    learningObjectives: [
      'Read request headers with `Header()`',
      'Understand the underscore-to-hyphen conversion',
      'Set custom response headers',
    ],
    what:
      '**Headers** are key–value metadata sent with every HTTP request and response (`User-Agent`, `Authorization`, `Content-Type`, `Cache-Control`, custom `X-...` headers). In FastAPI:\n- **Read** a request header: `user_agent: Annotated[str | None, Header()] = None`.\n- **Set** a response header: `response.headers["X-Report-Version"] = "2"` using a `response: Response` parameter.',
    why:
      'Headers carry information that is not part of the resource itself: who the client is, authentication tokens, request ids for tracing, caching instructions, API versions.',
    how:
      '- `Header()` tells FastAPI to read the parameter from headers (otherwise a `str` would be a query parameter).\n- Python names cannot contain `-`, so FastAPI converts **underscores to hyphens**: `x_request_id` reads `X-Request-ID`. Header names are **case-insensitive**.\n- Required header: no default → missing header gives 422 with `loc: ["header", "x-api-key"]`.\n- Response headers: declare `response: Response`, set `response.headers[...]`, return data as usual. Or pass `headers={...}` to a `JSONResponse`/`HTTPException`.',
    when:
      'API keys, auth tokens (usually via security helpers, Module 10), request/correlation ids, client version, custom metadata, cache control on responses.',
    whenNot:
      'Do not use headers for main business data — that belongs in the path, query or body. Very large values may hit server header-size limits (often ~8 KB).',
    where:
      '`Authorization: Bearer ...`, `X-API-Key`, `X-Request-ID` for tracing, `Cache-Control` and `ETag` for caching, `Retry-After` on 429/503.',
    analogy:
      'Headers are the labels on a parcel — “fragile”, sender, tracking number — while the body is what is inside.',
    explanation: [
      {
        heading: 'Disabling the conversion',
        body: 'If a header really uses underscores, use `Header(convert_underscores=False)`. Note that many proxies drop headers with underscores, so avoid them.',
      },
      {
        heading: 'Repeated headers',
        body: '`x_token: Annotated[list[str] | None, Header()] = None` collects all values of a header sent multiple times.',
      },
    ],
    syntax: 'def handler(\n    user_agent: Annotated[str | None, Header()] = None,\n    response: Response,\n):\n    response.headers["X-Custom"] = "value"',
    examples: [
      {
        id: 'headers-read-set',
        title: 'Read optional and required headers, set response headers',
        language: 'python',
        filename: 'main.py',
        code: `from typing import Annotated

from fastapi import FastAPI, Header, HTTPException, Response

app = FastAPI()


@app.get("/whoami")
def whoami(
    user_agent: Annotated[str | None, Header()] = None,   # reads the "User-Agent" header
    x_request_id: Annotated[str | None, Header()] = None,  # reads "X-Request-ID"
):
    return {"user_agent": user_agent, "x_request_id": x_request_id}


@app.get("/secret")
def secret(x_api_key: Annotated[str, Header()]):  # required header
    if x_api_key != "let-me-in":
        raise HTTPException(status_code=401, detail="Invalid API key")
    return {"secret": "42"}


@app.get("/report")
def report(response: Response):
    response.headers["X-Report-Version"] = "2"           # custom response header
    response.headers["Cache-Control"] = "max-age=60"     # standard header
    return {"report": "ok"}`,
        lineByLine: [
          { lines: '10-11', text: 'Optional headers; underscores map to hyphens, case does not matter.' },
          { lines: '17', text: 'Required header (no default). Missing → 422.' },
          { lines: '18-19', text: 'Wrong value → 401 (a real app would compare securely — Module 10).' },
          { lines: '24-27', text: 'Add headers to the outgoing response and still return normal data.' },
        ],
        executionSteps: [
          'GET /whoami: FastAPI looks up "user-agent" and "x-request-id" in the request headers.',
          'GET /secret without X-API-Key → validation error located in "header".',
          'GET /report: the function sets headers on the Response that FastAPI will send.',
        ],
        run: 'fastapi dev main.py',
        request: `GET /whoami        (User-Agent: my-cli/1.0, X-Request-ID: abc-123)
GET /secret        (no X-API-Key)
GET /secret        (X-API-Key: wrong)
GET /secret        (x-api-key: let-me-in)
GET /report`,
        output: `GET /whoami -> 200 {"user_agent":"my-cli/1.0","x_request_id":"abc-123"}
GET /secret (no header) -> 422 {"detail":[{"type":"missing","loc":["header","x-api-key"],"msg":"Field required","input":null}]}
GET /secret (wrong) -> 401 {"detail":"Invalid API key"}
GET /secret (ok) -> 200 {"secret":"42"}
GET /report -> 200 {"report":"ok"}
  response headers: content-length: 15, content-type: application/json, x-report-version: 2, cache-control: max-age=60`,
        outputNote: 'Real output (FastAPI 0.165 TestClient).',
      },
      {
        id: 'headers-curl',
        title: 'Sending headers from the terminal',
        language: 'bash',
        description: 'macOS/Linux; on Windows PowerShell use `curl.exe` with the same flags, or `Invoke-RestMethod -Headers @{"X-API-Key"="let-me-in"} http://127.0.0.1:8000/secret`.',
        code: 'curl -H "X-API-Key: let-me-in" http://127.0.0.1:8000/secret',
        output: '{"secret":"42"}',
        outputNote: 'Same response as the TestClient run.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Declaring `x_api_key: str` without `Header()`.',
        why: 'It becomes a query parameter.',
        fix: '`Annotated[str, Header()]`.',
      },
      {
        mistake: 'Naming the parameter `x-api-key` or `X_API_Key` and expecting a match issue.',
        why: 'Hyphens are invalid in Python names; case does not matter for headers.',
        fix: 'Use lowercase snake_case: `x_api_key`.',
      },
      {
        mistake: 'Custom headers not readable by a browser frontend.',
        why: 'CORS hides non-standard response headers unless exposed.',
        fix: 'Configure `expose_headers` in CORSMiddleware (Module 11).',
      },
    ],
    bestPractices: [
      'Use FastAPI security helpers (`APIKeyHeader`, `OAuth2PasswordBearer`) for auth headers.',
      'Add an `X-Request-ID` to responses for tracing.',
      'Set `Cache-Control` deliberately on cacheable GET responses.',
    ],
    realWorld:
      'An internal platform requires every service call to carry `X-Request-ID`. Each FastAPI service reads it with `Header()`, logs it, and returns it in the response so one user action can be traced across ten microservices.',
    quiz: [
      {
        question: 'Which header does `x_request_id: Annotated[str | None, Header()] = None` read?',
        options: ['x_request_id', 'X-Request-ID (case-insensitive)', 'Request', 'None'],
        answer: 1,
        explanation: 'Underscores become hyphens; header names are case-insensitive.',
      },
      {
        question: 'A required header is missing. Status?',
        options: ['400', '401', '422', '500'],
        answer: 2,
        explanation: 'Missing required parameter → validation error 422.',
      },
      {
        question: 'How do you add a header to a normal JSON response?',
        options: ['return {"headers": ...}', 'Declare response: Response and set response.headers[...]', 'Header(set=True)', 'Not possible'],
        answer: 1,
        explanation: 'The injected Response lets you set headers and status.',
      },
    ],
  },
  {
    id: 'fastapi-cookies',
    moduleId: 'm05',
    groupId: 'm05-responses',
    title: 'Cookies (Reading and Setting)',
    summary: 'Read cookies with Cookie(), set them with response.set_cookie (with HttpOnly/SameSite/Secure flags) and remove them with delete_cookie.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['fastapi-headers', 'http-headers'],
    related: ['fastapi-headers', 'custom-responses', 'jwt', 'cors'],
    keywords: ['Cookie', 'set_cookie', 'delete_cookie', 'HttpOnly', 'SameSite', 'Secure', 'session'],
    learningObjectives: [
      'Read a cookie with `Cookie()`',
      'Set a cookie with safe flags',
      'Delete a cookie',
    ],
    what:
      'A **cookie** is a small piece of data the server asks the browser to store (`Set-Cookie` response header). The browser then sends it back automatically on later requests to the same site (`Cookie` request header).\n- Read: `theme: Annotated[str | None, Cookie()] = None`.\n- Set: `response.set_cookie(key="theme", value="dark", ...)`.\n- Delete: `response.delete_cookie("theme")`.',
    why:
      'HTTP is stateless — each request stands alone. Cookies let a server remember things between requests: preferences, a session id, or an auth token, without the client app doing extra work.',
    how:
      '1. The server responds with `Set-Cookie: theme=dark; HttpOnly; Max-Age=2592000; Path=/; SameSite=lax`.\n2. The browser stores it and sends `Cookie: theme=dark` on every following request to that site/path.\n3. FastAPI’s `Cookie()` reads the value by parameter name.\n4. To delete, the server sends the cookie again with `Max-Age=0` (that is what `delete_cookie` does).\n\nImportant flags:\n- `httponly=True` — JavaScript cannot read it (protects tokens from XSS).\n- `secure=True` — only sent over HTTPS (use in production).\n- `samesite="lax"` / `"strict"` / `"none"` — limits cross-site sending (CSRF protection).\n- `max_age` / `expires` — lifetime; without them it is a session cookie.',
    when:
      'Browser-based apps: sessions, auth tokens in HttpOnly cookies, remembered preferences, consent flags.',
    whenNot:
      'Mobile apps and server-to-server APIs usually use the `Authorization` header instead. Never store sensitive data in plain readable cookies — store an opaque id or a signed token.',
    where:
      'Login sessions on websites, “remember me”, language/theme preferences, shopping-cart ids for anonymous users.',
    analogy:
      'A cloakroom ticket: the server gives you a ticket (Set-Cookie), you show it every time you come back (Cookie header), and the server knows which coat is yours.',
    explanation: [
      {
        heading: 'Cookies and CORS',
        body: 'If your frontend runs on a different origin, browsers send cookies only when the frontend uses `credentials: "include"` and the API allows credentials in CORS (`allow_credentials=True` with explicit origins — Module 11). Cross-site cookies also require `SameSite=None; Secure`.',
      },
      {
        heading: 'Testing note',
        body: '`TestClient` (httpx) keeps a cookie jar like a browser: cookies set by one response are sent on the next request — the example below relies on this.',
      },
    ],
    syntax: 'def read(theme: Annotated[str | None, Cookie()] = None): ...\n\ndef write(response: Response):\n    response.set_cookie(key="theme", value="dark", httponly=True, samesite="lax", max_age=3600)\n    response.delete_cookie("theme")',
    examples: [
      {
        id: 'cookies-theme',
        title: 'Save, read and clear a preference cookie',
        language: 'python',
        filename: 'main.py',
        code: `from typing import Annotated

from fastapi import Cookie, FastAPI, Response

app = FastAPI()


@app.post("/preferences/theme/{theme}")
def set_theme(theme: str, response: Response):
    response.set_cookie(
        key="theme",
        value=theme,
        max_age=60 * 60 * 24 * 30,  # 30 days, in seconds
        httponly=True,              # JavaScript in the page cannot read it
        samesite="lax",
    )
    return {"theme_saved": theme}


@app.get("/preferences/theme")
def read_theme(theme: Annotated[str | None, Cookie()] = None):
    return {"theme": theme or "light (default)"}


@app.delete("/preferences/theme")
def clear_theme(response: Response):
    response.delete_cookie("theme")
    return {"theme_cleared": True}`,
        lineByLine: [
          { lines: '9', text: 'Inject the Response to attach a Set-Cookie header.' },
          { lines: '10-16', text: 'Set the cookie with a 30-day lifetime and safe flags. Add secure=True in production (HTTPS).' },
          { lines: '21', text: 'Read the "theme" cookie; None when the browser did not send it.' },
          { lines: '27', text: 'delete_cookie sends the cookie with Max-Age=0 so the browser removes it.' },
        ],
        executionSteps: [
          'GET first: no cookie yet → default theme.',
          'POST /preferences/theme/dark → response carries Set-Cookie.',
          'The client stores the cookie and sends it on the next GET → "dark".',
          'DELETE → Set-Cookie with Max-Age=0 → the client forgets it → default again.',
        ],
        run: 'fastapi dev main.py',
        request: 'GET /preferences/theme\nPOST /preferences/theme/dark\nGET /preferences/theme\nDELETE /preferences/theme\nGET /preferences/theme',
        output: `GET -> 200 {"theme":"light (default)"}
POST /preferences/theme/dark -> 200 {"theme_saved":"dark"}
  set-cookie: theme=dark; HttpOnly; Max-Age=2592000; Path=/; SameSite=lax
GET (client sends cookie back) -> 200 {"theme":"dark"}
DELETE -> 200 {"theme_cleared":true}
  set-cookie: theme=""; expires=Sat, 05 Dec 2026 20:13:31 GMT; Max-Age=0; Path=/; SameSite=lax
GET -> 200 {"theme":"light (default)"}`,
        outputNote: 'Real output (FastAPI 0.165 TestClient, which keeps cookies between requests like a browser). The expires date will differ.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Setting the cookie on a new `JSONResponse` but returning a dict.',
        why: 'The response you modified is not the one sent.',
        fix: 'Either set it on the injected `response: Response`, or set it on the JSONResponse you actually return.',
      },
      {
        mistake: 'Storing tokens in cookies without `httponly=True` and `secure=True`.',
        why: 'XSS scripts can steal them; they may travel over plain HTTP.',
        fix: 'Use HttpOnly + Secure + an appropriate SameSite.',
      },
      {
        mistake: 'Expecting cookies to work cross-origin automatically.',
        why: 'Browsers require credentials mode, CORS `allow_credentials`, and SameSite=None; Secure.',
        fix: 'Configure both frontend and backend (Module 11).',
      },
    ],
    bestPractices: [
      'Store only small, non-sensitive values or opaque/signed identifiers.',
      'Always set HttpOnly, Secure (production) and SameSite for auth cookies.',
      'Give cookies a sensible lifetime with max_age.',
    ],
    realWorld:
      'A web app stores its JWT access token in an `HttpOnly; Secure; SameSite=Lax` cookie set by `POST /login`. The React frontend never touches the token; the browser sends it automatically, and FastAPI reads it with `Cookie()` in an auth dependency.',
    quiz: [
      {
        question: 'Which flag prevents JavaScript from reading a cookie?',
        options: ['Secure', 'HttpOnly', 'SameSite', 'Max-Age'],
        answer: 1,
        explanation: 'HttpOnly cookies are invisible to document.cookie.',
      },
      {
        question: 'How does `delete_cookie` remove a cookie?',
        options: ['It deletes a file on the server', 'It sends Set-Cookie with Max-Age=0', 'It sends DELETE to the browser', 'It cannot'],
        answer: 1,
        explanation: 'An expired cookie is discarded by the browser.',
      },
      {
        question: 'How do you read a cookie named `session_id`?',
        options: ['session_id: str', 'session_id: Annotated[str | None, Cookie()] = None', 'Header("Cookie")', 'request.body["session_id"]'],
        answer: 1,
        explanation: 'Cookie() marks the source.',
      },
    ],
  },
];
