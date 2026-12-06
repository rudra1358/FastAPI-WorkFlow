import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: 'what-is-routing',
    moduleId: 'm05',
    groupId: 'm05-basics',
    title: 'What is Routing?',
    summary: 'Routing is the lookup table that sends each request (method + path) to the one function that handles it.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 12,
    prerequisites: ['first-endpoint', 'http-methods', 'what-is-a-url'],
    related: ['fastapi-endpoints', 'route-order', 'path-parameters', 'apirouter'],
    keywords: ['routing', 'router', 'routes', 'url mapping', '404', '405'],
    learningObjectives: [
      'Define routing and a route',
      'Explain how FastAPI uses the path AND the method to pick a function',
      'Predict when you get 404 vs 405',
    ],
    what:
      '**Routing** is the process of deciding which piece of code handles an incoming request. A **route** is one rule in that table: *HTTP method + path pattern → function*. For example `GET /books/{book_id}` → `read_book()`.\n\nIn FastAPI you create routes with decorators: `@app.get(...)`, `@app.post(...)`, `@app.put(...)`, `@app.patch(...)`, `@app.delete(...)`.',
    why:
      'An API has many URLs and many actions. Without routing you would write one giant function full of `if path == ... and method == ...` checks. Routing keeps each action in its own small, testable function and lets FastAPI generate docs per route.',
    how:
      '1. At startup, each decorator adds a route (path pattern + methods + function) to `app.routes`, in the order they appear in the file.\n2. For each request, the router goes through the routes **in order** and compares the **path** with each pattern.\n3. If a path matches **and** the method is allowed → that function is called (after parameter validation).\n4. If a path matches but **no** route allows the method → **405 Method Not Allowed**.\n5. If no path matches at all → **404 Not Found**.',
    when:
      'Every endpoint you write is a route. As apps grow, you group routes with `APIRouter` (Module 7).',
    where:
      'Every web framework has routing: Flask `@app.route`, Django `urls.py`, Express `app.get`. FastAPI’s version adds type-driven validation per route.',
    analogy:
      'A company reception desk: the visitor says which department (path) and what they want to do (method). The receptionist checks the directory (route table) top to bottom and sends them to the right office — or says “no such department” (404) or “that department does not do that” (405).',
    explanation: [
      {
        heading: 'Same path, different methods = different routes',
        body: '`GET /books` (list books) and `POST /books` (create a book) share a path but are **two routes** with two functions. This is normal REST design: the path names the resource, the method names the action.',
      },
      {
        heading: 'Where routes come from',
        body: 'Besides your routes, FastAPI adds `/openapi.json`, `/docs`, `/docs/oauth2-redirect` and `/redoc`. Routers (`APIRouter`) and mounted sub-apps (`app.mount`) add more.',
      },
    ],
    syntax: '@app.<method>("<path>")\ndef handler(...):\n    ...',
    examples: [
      {
        id: 'routing-table',
        title: 'A small route table and how requests are matched',
        language: 'python',
        filename: 'main.py',
        description: 'Four routes, printed at import time, then six requests that show matches, a 405 and a 404.',
        code: `from fastapi import FastAPI

app = FastAPI()


@app.get("/")
def home():
    return {"page": "home"}


@app.get("/books")
def list_books():
    return {"page": "all books"}


@app.post("/books")
def create_book():
    return {"page": "book created"}


@app.get("/books/{book_id}")
def read_book(book_id: int):
    return {"page": f"book {book_id}"}


for route in app.routes:
    if hasattr(route, "endpoint") and route.path not in ("/openapi.json", "/docs", "/docs/oauth2-redirect", "/redoc"):
        print(sorted(route.methods), route.path, "->", route.endpoint.__name__)`,
        lineByLine: [
          { lines: '6-8', text: 'Route 1: GET / → home().' },
          { lines: '11-18', text: 'Routes 2 and 3: same path /books, different methods → different functions.' },
          { lines: '21-23', text: 'Route 4: a pattern with a path parameter.' },
          { lines: '26-28', text: 'Print our own routes (skipping the built-in docs routes).' },
        ],
        executionSteps: [
          'GET /books/3: route 4’s pattern matches and GET is allowed → read_book(book_id=3).',
          'DELETE /books/3: route 4’s path matches, but only GET is registered → 405.',
          'GET /authors: no pattern matches → 404.',
        ],
        run: 'fastapi dev main.py',
        request: 'GET /\nGET /books\nPOST /books\nGET /books/3\nDELETE /books/3\nGET /authors',
        output: `['GET'] / -> home
['GET'] /books -> list_books
['POST'] /books -> create_book
['GET'] /books/{book_id} -> read_book

GET / -> 200 {"page":"home"}
GET /books -> 200 {"page":"all books"}
POST /books -> 200 {"page":"book created"}
GET /books/3 -> 200 {"page":"book 3"}
DELETE /books/3 -> 405 {"detail":"Method Not Allowed"}
GET /authors -> 404 {"detail":"Not Found"}`,
        outputNote: 'Real output (FastAPI 0.165 TestClient).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Putting the action in the path: `/getBooks`, `/createBook`, `/deleteBook/5`.',
        why: 'HTTP methods already express the action; verb-paths make APIs inconsistent.',
        fix: 'Use nouns for paths and methods for actions: `GET /books`, `POST /books`, `DELETE /books/5`.',
      },
      {
        mistake: 'Confusing 404 and 405 while debugging.',
        why: '405 means the path exists — you used the wrong method.',
        fix: '404 → check the path/spelling; 405 → check the method (e.g. browser address bar only sends GET).',
      },
      {
        mistake: 'Trailing slash mismatch (`/books/` vs `/books`).',
        why: 'They are different paths; FastAPI redirects to the declared one (307), which some clients do not follow for POST.',
        fix: 'Pick one style (usually no trailing slash) and use it consistently in clients.',
      },
    ],
    bestPractices: [
      'Paths are nouns (plural for collections), methods are verbs.',
      'Keep one function per route with a descriptive name.',
      'Group related routes with tags now and APIRouter later.',
    ],
    realWorld:
      'GitHub’s REST API uses exactly this scheme: `GET /repos/{owner}/{repo}/issues` lists issues, `POST` to the same path creates one, `PATCH /repos/{owner}/{repo}/issues/{number}` edits one.',
    quiz: [
      {
        question: 'What two things does FastAPI use to choose a route?',
        options: ['Path and headers', 'Path and HTTP method', 'Method and body', 'Cookies and path'],
        answer: 1,
        explanation: 'The path pattern must match and the method must be allowed.',
      },
      {
        question: '`GET /books/3` exists but you send `DELETE /books/3`. Result?',
        options: ['404', '405', '422', '200'],
        answer: 1,
        explanation: 'Path matched, method not allowed → 405.',
      },
      {
        question: 'Which path follows REST naming?',
        options: ['/getAllUsers', '/users', '/user_list_get', '/doUsers'],
        answer: 1,
        explanation: 'A plural noun; the method (GET) says what to do.',
      },
    ],
  },
  {
    id: 'fastapi-endpoints',
    moduleId: 'm05',
    groupId: 'm05-basics',
    title: 'Endpoints in FastAPI (Path Operations)',
    summary: 'In FastAPI an endpoint is a “path operation”: path + HTTP method + a decorated function, with optional metadata like status_code, tags and summary.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 12,
    prerequisites: ['what-is-routing', 'what-is-an-endpoint', 'python-decorators'],
    related: ['get-requests', 'post-requests', 'response-model', 'status-codes-in-fastapi', 'automatic-docs'],
    keywords: ['endpoint', 'path operation', 'decorator', 'path operation function', 'tags', 'summary'],
    learningObjectives: [
      'Use FastAPI’s vocabulary: path, operation, path operation function',
      'Add metadata (status_code, tags, summary, docstring) to an endpoint',
      'Know which decorator exists for each HTTP method',
    ],
    what:
      'FastAPI’s docs use specific words:\n- **Path** — the URL part after the domain, e.g. `/health`.\n- **Operation** — the HTTP method: GET, POST, PUT, PATCH, DELETE (also OPTIONS, HEAD, TRACE).\n- **Path operation decorator** — `@app.get("/health")`.\n- **Path operation function** — the function under it.\n\nTogether they form an **endpoint**: one thing a client can do with your API.',
    why:
      'Each endpoint is the public contract of your API. FastAPI lets you attach everything about that contract — status code, response model, tags, description, deprecation — right on the decorator, so code and docs stay together.',
    how:
      'The decorator accepts many keyword arguments; the most used:\n- `status_code=201` — default success status.\n- `response_model=Model` — output schema (or use the return type annotation).\n- `tags=["books"]` — groups endpoints in /docs.\n- `summary="..."`, `description="..."` — docs text (the docstring is used as description).\n- `deprecated=True` — marks the endpoint as deprecated in docs.\n- `responses={404: {...}}` — document extra responses.',
    when:
      'Every time you add functionality. Add metadata as soon as an endpoint is used by someone else.',
    where:
      'Public APIs document every endpoint carefully; internal ones at least use tags and summaries.',
    analogy:
      'An endpoint is a dish on a restaurant menu: the name and price (path and method) plus a description and allergen info (metadata) — and a cook (function) who makes it.',
    explanation: [
      {
        heading: 'One decorator per method',
        body: '`@app.get`, `@app.post`, `@app.put`, `@app.patch`, `@app.delete`, `@app.options`, `@app.head`, `@app.trace`. Use a separate function for each method on the same path — it keeps logic and docs clean.',
      },
      {
        heading: 'def or async def',
        body: 'Path operation functions can be `def` or `async def`. Use `async def` when you `await` async libraries; otherwise plain `def` is fine (Module 13).',
      },
    ],
    syntax: '@app.get(\n    "/path",\n    status_code=200,\n    tags=["group"],\n    summary="Short title",\n)\ndef handler():\n    """Longer description for the docs."""',
    examples: [
      {
        id: 'endpoint-metadata',
        title: 'An endpoint with metadata',
        language: 'python',
        filename: 'main.py',
        code: `from fastapi import FastAPI, status

app = FastAPI()


@app.get(
    "/health",
    tags=["ops"],
    summary="Health check",
    status_code=status.HTTP_200_OK,
)
def health():
    """Return OK when the service is running."""
    return {"status": "ok"}`,
        lineByLine: [
          { lines: '1', text: '`status` contains named constants for every HTTP status code.' },
          { lines: '6-11', text: 'Path, tag, summary and default status code for this operation.' },
          { lines: '13', text: 'The docstring becomes the operation description in /docs.' },
        ],
        executionSteps: [
          'GET /health matches the route; no parameters to validate.',
          'health() returns a dict; FastAPI sends it as JSON with status 200.',
          'Separately, /openapi.json contains the tag, summary and description.',
        ],
        run: 'fastapi dev main.py',
        request: 'GET /health\nGET /openapi.json   (paths./health.get)',
        output: `GET /health -> 200 {"status":"ok"}
OpenAPI: {'tags': ['ops'], 'summary': 'Health check', 'description': 'Return OK when the service is running.'}`,
        outputNote: 'Real output (FastAPI 0.165 TestClient).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Handling several methods in one function with `@app.api_route(..., methods=[...])` and `if request.method == ...`.',
        why: 'Logic gets tangled and the docs get duplicate operation IDs (FastAPI warns about it).',
        fix: 'One decorator + one function per method.',
      },
      {
        mistake: 'Reusing the same function name for two endpoints.',
        why: 'The second definition shadows the first name and confuses docs/operation IDs.',
        fix: 'Unique, descriptive names: `list_books`, `create_book`.',
      },
    ],
    bestPractices: [
      'Use `status` constants (`status.HTTP_201_CREATED`) instead of magic numbers.',
      'Tag every endpoint; write a one-line docstring.',
      'Mark old endpoints with `deprecated=True` before removing them.',
    ],
    realWorld:
      'A team marks `GET /v1/orders` as `deprecated=True` while clients migrate to `/v2/orders`; Swagger UI shows it crossed out, warning integrators.',
    quiz: [
      {
        question: 'In FastAPI terms, what is the “operation”?',
        options: ['The function', 'The HTTP method', 'The path', 'The response'],
        answer: 1,
        explanation: 'Path = URL, operation = method.',
      },
      {
        question: 'Where does an endpoint’s docstring appear?',
        options: ['Nowhere', 'As its description in the docs', 'In the response body', 'In the logs'],
        answer: 1,
        explanation: 'FastAPI copies it into OpenAPI.',
      },
      {
        question: 'Which decorator handles HTTP PATCH?',
        options: ['@app.update', '@app.patch', '@app.modify', '@app.put'],
        answer: 1,
        explanation: 'Decorators are named after methods.',
      },
    ],
  },
  {
    id: 'get-requests',
    moduleId: 'm05',
    groupId: 'm05-basics',
    title: 'GET Requests',
    summary: 'GET reads data without changing anything: list a collection or fetch one item.',
    kind: 'practice',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['fastapi-endpoints', 'http-methods'],
    related: ['path-parameters', 'query-parameters', 'post-requests', 'http-exception'],
    keywords: ['GET', 'read', 'list', 'retrieve', 'safe method', 'idempotent'],
    learningObjectives: [
      'Build a list endpoint and a read-one endpoint',
      'Return 404 for missing items',
      'Explain why GET must not change data',
    ],
    what:
      '**GET** is the HTTP method for **reading** data. Typical GET endpoints:\n- **List**: `GET /books` → all books (often filtered with query parameters).\n- **Read one**: `GET /books/{book_id}` → one book, or 404.',
    why:
      'Reading is the most common thing clients do. HTTP defines GET as *safe* (it must not change server data) and *idempotent* (repeating it gives the same effect), so browsers, caches and proxies can repeat or cache GET requests freely.',
    how:
      '1. Decorate with `@app.get(path)`.\n2. Take path parameters to identify an item, query parameters for filters.\n3. Look up the data and return it — FastAPI sends 200 + JSON.\n4. If it does not exist, `raise HTTPException(status_code=404, ...)`.\n\nGET requests normally have **no body**; all input comes from the path and query string.',
    when:
      'Whenever the client wants to *see* data: pages, lists, details, search, health checks, reports.',
    whenNot:
      'Never use GET for actions that change state (delete, buy, send email). A crawler or prefetching browser could trigger them. Do not put secrets in GET URLs — they end up in logs.',
    where:
      '`GET /products`, `GET /users/{id}`, `GET /orders?status=shipped`, `GET /health`.',
    analogy:
      'Looking at a library catalogue: you can look as many times as you like; looking never removes a book from the shelf.',
    explanation: [
      {
        heading: 'Safe and idempotent',
        body: '- **Safe**: no side effects on server data (logging/metrics are fine).\n- **Idempotent**: calling it 1 time or 10 times leaves the server in the same state.\n\nGET is both. PUT and DELETE are idempotent but not safe; POST is neither.',
      },
    ],
    syntax: '@app.get("/items")\ndef list_items(): ...\n\n@app.get("/items/{item_id}")\ndef read_item(item_id: int): ...',
    examples: [
      {
        id: 'get-list-and-detail',
        title: 'List and read-one endpoints',
        language: 'python',
        filename: 'main.py',
        code: `from fastapi import FastAPI, HTTPException

app = FastAPI()

books = {
    1: {"id": 1, "title": "Atomic Habits", "author": "James Clear"},
    2: {"id": 2, "title": "Clean Code", "author": "Robert C. Martin"},
}


@app.get("/books")
def list_books(author: str | None = None):
    result = list(books.values())
    if author:
        result = [b for b in result if author.lower() in b["author"].lower()]
    return result


@app.get("/books/{book_id}")
def read_book(book_id: int):
    if book_id not in books:
        raise HTTPException(status_code=404, detail="Book not found")
    return books[book_id]`,
        lineByLine: [
          { lines: '5-8', text: 'In-memory data standing in for a database.' },
          { lines: '11-16', text: 'List endpoint with an optional `author` filter from the query string.' },
          { lines: '19-23', text: 'Read-one endpoint; 404 when the id is unknown.' },
        ],
        executionSteps: [
          'GET /books?author=clear → author="clear" → filtered list → 200.',
          'GET /books/2 → book_id=2 → found → 200.',
          'GET /books/7 → not found → HTTPException → 404 JSON.',
        ],
        run: 'fastapi dev main.py',
        request: 'GET /books\nGET /books?author=clear\nGET /books/2\nGET /books/7',
        output: `GET /books -> 200 [{"id":1,"title":"Atomic Habits","author":"James Clear"},{"id":2,"title":"Clean Code","author":"Robert C. Martin"}]
GET /books?author=clear -> 200 [{"id":1,"title":"Atomic Habits","author":"James Clear"}]
GET /books/2 -> 200 {"id":2,"title":"Clean Code","author":"Robert C. Martin"}
GET /books/7 -> 404 {"detail":"Book not found"}`,
        outputNote: 'Real output (FastAPI 0.165 TestClient).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Returning `200` with `null` or `{}` for a missing item.',
        why: 'Clients cannot tell “not found” from “found but empty”.',
        fix: 'Raise `HTTPException(status_code=404)`.',
      },
      {
        mistake: 'Sending a JSON body with GET.',
        why: 'Many clients, proxies and caches drop or reject GET bodies.',
        fix: 'Use query parameters for GET input (or POST for complex searches).',
      },
      {
        mistake: '`GET /books/{id}/delete` to delete.',
        why: 'Violates GET safety; crawlers/prefetchers could delete data.',
        fix: 'Use `DELETE /books/{id}`.',
      },
    ],
    bestPractices: [
      'Paginate list endpoints (`skip`/`limit` or `page`/`size`).',
      'Return 404 for missing single items, but an empty list `[]` (200) for empty collections.',
      'Keep GET handlers free of side effects.',
    ],
    realWorld:
      'An online shop’s product page calls `GET /api/products/{id}`; the category page calls `GET /api/products?category=shoes&page=2`. A CDN caches these GET responses for 60 seconds to absorb traffic spikes.',
    quiz: [
      {
        question: 'Which property means “GET must not change server data”?',
        options: ['Idempotent', 'Safe', 'Stateless', 'Cacheable'],
        answer: 1,
        explanation: 'Safe = no side effects on data.',
      },
      {
        question: 'An empty collection should return…',
        options: ['404', '200 with []', '204 always', '500'],
        answer: 1,
        explanation: 'The collection exists; it just has no items.',
      },
      {
        question: 'Where does a GET endpoint usually get its input?',
        options: ['JSON body', 'Path and query parameters', 'Cookies only', 'Form data'],
        answer: 1,
        explanation: 'GET requests normally have no body.',
      },
    ],
    challenge: {
      title: 'Count endpoint',
      description: 'Add `GET /books/count` returning `{"count": <number of books>}`. Make sure it is not captured by `/books/{book_id}`.',
      hints: ['Fixed paths must be declared before `/books/{book_id}`.', 'Use len(books).'],
      solution: `@app.get("/books/count")  # declare BEFORE /books/{book_id}
def count_books():
    return {"count": len(books)}`,
      solutionExplanation: 'If declared after `/books/{book_id}`, the request would match that route first and fail int validation with 422.',
    },
  },
  {
    id: 'post-requests',
    moduleId: 'm05',
    groupId: 'm05-basics',
    title: 'POST Requests',
    summary: 'POST creates a new resource from a JSON body and usually answers 201 Created.',
    kind: 'practice',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['get-requests', 'request-body-concept'],
    related: ['request-body', 'status-codes-in-fastapi', 'put-requests', 'pydantic-basemodel'],
    keywords: ['POST', 'create', 'request body', '201 created', 'json body'],
    learningObjectives: [
      'Create a resource from a validated JSON body',
      'Set status_code=201',
      'Read 422 errors for bad bodies',
    ],
    what:
      '**POST** sends data to the server to **create** something new (or trigger an action). The data travels in the **request body**, usually as JSON. In FastAPI you declare the body as a parameter whose type is a Pydantic model.',
    why:
      'Creating data needs more input than fits in a URL, and the input must be validated carefully. POST + a Pydantic model gives you both.',
    how:
      '1. Define a Pydantic model describing the JSON body.\n2. `@app.post("/books", status_code=201)` and a parameter `book: BookCreate`.\n3. FastAPI reads the JSON, validates it, and passes a model instance (or returns 422).\n4. Save the data, assign an id, return the created resource.',
    when:
      'Creating resources (sign up, new order, new comment), and for actions that do not fit other methods (`POST /orders/{id}/cancel`, `POST /predict`).',
    whenNot:
      'Do not use POST for reading simple data (use GET) or for full replacement of a known resource (PUT) / partial edits (PATCH).',
    where:
      '`POST /users` (registration), `POST /login`, `POST /orders`, `POST /predict` in ML APIs.',
    analogy:
      'Posting a filled-in form through a mailbox: the envelope (body) carries the details, and the office creates a new file for you and sends back your new case number (id).',
    explanation: [
      {
        heading: 'POST is not idempotent',
        body: 'Sending the same POST twice usually creates **two** records. Clients should not blindly retry POSTs; servers may support an *idempotency key* header for safe retries (payments APIs do this).',
      },
      {
        heading: '201 Created',
        body: 'The correct success status for creation is **201**. Many APIs also return a `Location` header pointing at the new resource (`/books/1`).',
      },
    ],
    syntax: '@app.post("/items", status_code=201)\ndef create_item(item: ItemCreate):\n    ...',
    examples: [
      {
        id: 'post-create-book',
        title: 'Create a book',
        language: 'python',
        filename: 'main.py',
        code: `from fastapi import FastAPI, status
from pydantic import BaseModel

app = FastAPI()


class BookCreate(BaseModel):
    title: str
    author: str
    pages: int


books: dict[int, dict] = {}


@app.post("/books", status_code=status.HTTP_201_CREATED)
def create_book(book: BookCreate):
    new_id = len(books) + 1
    books[new_id] = {"id": new_id, **book.model_dump()}
    return books[new_id]`,
        lineByLine: [
          { lines: '7-10', text: 'The expected JSON body: three required fields.' },
          { lines: '16', text: 'POST route with 201 as the success status.' },
          { lines: '17', text: 'A Pydantic-typed parameter → read from the JSON body.' },
          { lines: '18-20', text: 'Assign an id, store a dict version of the model, return the new record.' },
        ],
        executionSteps: [
          'Client sends POST /books with a JSON body and Content-Type: application/json.',
          'FastAPI parses the JSON and validates it as BookCreate.',
          'create_book runs, stores the book and returns it.',
          'FastAPI responds 201 with the JSON of the new book.',
        ],
        run: 'fastapi dev main.py',
        request: `POST /books
Content-Type: application/json

{"title": "Dune", "author": "Frank Herbert", "pages": 412}`,
        output: `POST /books {"title":"Dune","author":"Frank Herbert","pages":412}
  -> 201 {"id":1,"title":"Dune","author":"Frank Herbert","pages":412}
POST /books {"title":"Dune","author":"Frank Herbert","pages":"many"}
  -> 422 {"detail":[{"type":"int_parsing","loc":["body","pages"],"msg":"Input should be a valid integer, unable to parse string as an integer","input":"many"}]}
POST /books (no body)
  -> 422 {"detail":[{"type":"missing","loc":["body"],"msg":"Field required","input":null}]}`,
        outputNote: 'Real output (FastAPI 0.165 TestClient).',
      },
      {
        id: 'post-curl',
        title: 'Sending the POST from a terminal',
        language: 'bash',
        description: 'macOS/Linux curl. On Windows PowerShell use `curl.exe` with the same flags (escape inner quotes) or Invoke-RestMethod as shown in the comment.',
        code: `curl -X POST http://127.0.0.1:8000/books \\
  -H "Content-Type: application/json" \\
  -d '{"title": "Dune", "author": "Frank Herbert", "pages": 412}'

# PowerShell:
# Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8000/books -ContentType "application/json" -Body '{"title": "Dune", "author": "Frank Herbert", "pages": 412}'`,
        output: '{"id":1,"title":"Dune","author":"Frank Herbert","pages":412}',
        outputNote: 'Same response body as the TestClient run above (status 201).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Forgetting `Content-Type: application/json` in curl.',
        why: 'curl `-d` defaults to form encoding; FastAPI cannot parse it as JSON → 422.',
        fix: 'Add `-H "Content-Type: application/json"` (or use `--json` in curl 7.82+).',
      },
      {
        mistake: 'Returning 200 for creation.',
        why: 'Works, but hides the fact that something was created.',
        fix: '`status_code=201`.',
      },
      {
        mistake: 'Trusting client-sent ids (`{"id": 5, ...}`) in the create model.',
        why: 'Clients could overwrite other records.',
        fix: 'Let the server/database generate ids; keep `id` out of the input model.',
      },
    ],
    bestPractices: [
      'Use a separate “Create” model without server-generated fields (id, created_at).',
      'Return the created resource (with its id) and 201.',
      'Validate everything with the model, not by hand.',
    ],
    realWorld:
      'When you sign up on a website, the frontend sends `POST /api/users` with your email and password. The backend validates them, hashes the password, stores the user, and returns 201 with your new user id (never the password).',
    quiz: [
      {
        question: 'Best status for a successful creation?',
        options: ['200', '201', '204', '302'],
        answer: 1,
        explanation: '201 Created.',
      },
      {
        question: 'How does FastAPI know `book: BookCreate` comes from the body?',
        options: ['The decorator says so', 'Pydantic-model-typed parameters are read from the body', 'The name "book"', 'POST always has one parameter'],
        answer: 1,
        explanation: 'Models → body; simple types not in the path → query.',
      },
      {
        question: 'Is POST idempotent?',
        options: ['Yes', 'No — repeating it can create duplicates', 'Only with JSON', 'Only for 201'],
        answer: 1,
        explanation: 'Each POST typically creates a new resource.',
      },
    ],
    challenge: {
      title: 'Validate pages',
      description: 'Make `pages` required to be greater than 0 so `{"pages": 0}` returns 422.',
      hints: ['Use `Field` from pydantic.', '`pages: int = Field(gt=0)`.'],
      solution: `from pydantic import BaseModel, Field


class BookCreate(BaseModel):
    title: str
    author: str
    pages: int = Field(gt=0)`,
    },
  },
  {
    id: 'put-requests',
    moduleId: 'm05',
    groupId: 'm05-basics',
    title: 'PUT Requests',
    summary: 'PUT replaces an existing resource completely with the representation sent in the body.',
    kind: 'practice',
    difficulty: 'beginner',
    estimatedMinutes: 12,
    prerequisites: ['post-requests', 'path-parameters'],
    related: ['patch-requests', 'request-body', 'multiple-parameters'],
    keywords: ['PUT', 'replace', 'update', 'full update', 'idempotent'],
    learningObjectives: [
      'Implement a full-replacement update with PUT',
      'Explain the difference between PUT and PATCH',
      'Return 404 for unknown ids',
    ],
    what:
      '**PUT** sends a **complete** new version of a resource to a known URL. The server **replaces** what was there. If you leave a field out, it is not “kept” — the body is invalid (or the field is reset), because PUT means “make it exactly this”.',
    why:
      'Full replacement is simple to reason about: after `PUT /books/1`, book 1 equals exactly the body you sent. It is **idempotent** — sending the same PUT twice gives the same result, so clients can safely retry.',
    how:
      '1. `@app.put("/books/{book_id}")` with `book_id: int` (path) and `book: Book` (body with **all** fields required).\n2. Check the item exists (or decide to create it — “upsert”).\n3. Overwrite the stored record with `book.model_dump()`.\n4. Return the updated resource (200).',
    when:
      'Edit forms that always send every field; configuration documents replaced as a whole; idempotent “set” operations.',
    whenNot:
      'When clients change only one or two fields — use PATCH so they do not have to resend (and possibly overwrite) everything.',
    where:
      '`PUT /users/{id}/settings`, `PUT /products/{id}` from an admin form, `PUT` in object storage (S3 uploads a whole object).',
    analogy:
      'Replacing a page in a binder: you remove the old page and insert the new one. Anything not on the new page is gone.',
    explanation: [
      {
        heading: 'PUT vs PATCH',
        body: '- **PUT** — full replacement; body contains the whole resource; all fields required; idempotent.\n- **PATCH** — partial update; body contains only changed fields; fields optional.',
      },
    ],
    syntax: '@app.put("/items/{item_id}")\ndef replace_item(item_id: int, item: Item):\n    ...',
    examples: [
      {
        id: 'put-replace-book',
        title: 'Replace a book',
        language: 'python',
        filename: 'main.py',
        code: `from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

app = FastAPI()


class Book(BaseModel):
    title: str
    author: str
    pages: int


books = {1: {"title": "Dune", "author": "Frank Herbert", "pages": 412}}


@app.put("/books/{book_id}")
def replace_book(book_id: int, book: Book):
    if book_id not in books:
        raise HTTPException(status_code=404, detail="Book not found")
    books[book_id] = book.model_dump()  # replace the WHOLE record
    return {"id": book_id, **books[book_id]}`,
        lineByLine: [
          { lines: '7-10', text: 'All fields are required — a PUT body is a full representation.' },
          { lines: '17', text: '`book_id` from the path (it is in `{}`), `book` from the body (it is a model).' },
          { lines: '18-19', text: 'Unknown id → 404.' },
          { lines: '20', text: 'Overwrite the old record completely.' },
        ],
        executionSteps: [
          'PUT /books/1 with a full body → validated → record replaced → 200.',
          'PUT /books/1 with only {"pages": 500} → title and author missing → 422.',
          'PUT /books/9 → body valid but id unknown → 404.',
        ],
        run: 'fastapi dev main.py',
        request: `PUT /books/1  {"title": "Dune (2nd ed.)", "author": "Frank Herbert", "pages": 450}
PUT /books/1  {"pages": 500}
PUT /books/9  {"title": "X", "author": "Y", "pages": 1}`,
        output: `PUT /books/1 -> 200 {"id":1,"title":"Dune (2nd ed.)","author":"Frank Herbert","pages":450}
PUT /books/1 -> 422 {"detail":[{"type":"missing","loc":["body","title"],"msg":"Field required","input":{"pages":500}},{"type":"missing","loc":["body","author"],"msg":"Field required","input":{"pages":500}}]}
PUT /books/9 -> 404 {"detail":"Book not found"}`,
        outputNote: 'Real output (FastAPI 0.165 TestClient).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using PUT with optional fields and merging (“PUT that behaves like PATCH”).',
        why: 'Clients cannot predict whether missing fields are kept or cleared.',
        fix: 'PUT = full replacement with required fields; use PATCH for partial updates.',
      },
      {
        mistake: 'Putting the id in both the path and the body, and they differ.',
        why: 'Which one wins? Bugs and security issues.',
        fix: 'Take the id from the path only; keep it out of the body model.',
      },
    ],
    bestPractices: [
      'Make PUT idempotent: same request → same final state.',
      'Return the updated resource with 200 (or 204 with no body).',
      'Decide explicitly whether PUT on a missing id is 404 or creates it (upsert → 201).',
    ],
    realWorld:
      'An admin dashboard’s “Edit product” form always submits every field. The backend handles it with `PUT /products/{id}`, replacing the product record in one step.',
    quiz: [
      {
        question: 'What does PUT do with fields missing from the body?',
        options: ['Keeps the old values', 'The body is incomplete — with required fields it is rejected (422)', 'Ignores the request', 'Deletes the resource'],
        answer: 1,
        explanation: 'PUT means full replacement, so all fields are needed.',
      },
      {
        question: 'Is PUT idempotent?',
        options: ['Yes', 'No', 'Only on Tuesdays', 'Only with 201'],
        answer: 0,
        explanation: 'Sending the same PUT twice yields the same state.',
      },
      {
        question: 'In `def replace_book(book_id: int, book: Book)`, where does `book_id` come from?',
        options: ['Body', 'Query', 'Path (it appears in {book_id})', 'Header'],
        answer: 2,
        explanation: 'Names that appear in the path pattern are path parameters.',
      },
    ],
  },
  {
    id: 'patch-requests',
    moduleId: 'm05',
    groupId: 'm05-basics',
    title: 'PATCH Requests',
    summary: 'PATCH partially updates a resource: send only the fields that change, merge them with model_dump(exclude_unset=True).',
    kind: 'practice',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['put-requests', 'optional-parameters'],
    related: ['put-requests', 'request-body', 'pydantic-serialization'],
    keywords: ['PATCH', 'partial update', 'exclude_unset', 'model_dump'],
    learningObjectives: [
      'Build a PATCH endpoint with an all-optional update model',
      'Use `model_dump(exclude_unset=True)` to apply only sent fields',
      'Explain why `None` defaults alone are not enough',
    ],
    what:
      '**PATCH** applies a **partial** update: the body contains only the fields the client wants to change. Everything else stays as it was.',
    why:
      'Clients often change one thing (a status, a title). Sending the whole resource (PUT) is wasteful and risky — two clients editing different fields could overwrite each other’s changes.',
    how:
      '1. Create an **update model** where every field is optional (`= None`).\n2. Receive it as the body in `@app.patch("/books/{book_id}")`.\n3. Call `changes.model_dump(exclude_unset=True)` — this returns **only the fields the client actually sent**, not the defaults.\n4. Merge them into the stored record and return the result.',
    when:
      'Toggling flags, renaming, changing a status, editing one profile field.',
    whenNot:
      'When the client always has the full object and you want strict replacement semantics — use PUT.',
    where:
      '`PATCH /users/me` (edit profile), `PATCH /orders/{id}` (`{"status": "shipped"}`), `PATCH /tasks/{id}` (`{"done": true}`).',
    analogy:
      'Using correction tape on one word instead of re-typing the whole letter.',
    explanation: [
      {
        heading: 'Why exclude_unset matters',
        body: '`BookUpdate(pages=500).model_dump()` → `{"title": None, "author": None, "pages": 500}` — merging that would **erase** title and author!\n\n`BookUpdate(pages=500).model_dump(exclude_unset=True)` → `{"pages": 500}` — only what was sent. (Real Pydantic 2.14 output.)',
      },
      {
        heading: 'Setting a field to null on purpose',
        body: 'If the client sends `{"author": null}`, the field **is set** (to None), so `exclude_unset=True` keeps it. That lets clients clear a value explicitly, while omitted fields stay unchanged.',
      },
    ],
    syntax: 'class ItemUpdate(BaseModel):\n    name: str | None = None\n\n@app.patch("/items/{item_id}")\ndef update_item(item_id: int, changes: ItemUpdate):\n    data = changes.model_dump(exclude_unset=True)',
    examples: [
      {
        id: 'patch-update-book',
        title: 'Partially update a book',
        language: 'python',
        filename: 'main.py',
        code: `from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

app = FastAPI()


class BookUpdate(BaseModel):
    title: str | None = None
    author: str | None = None
    pages: int | None = None


books = {1: {"title": "Dune", "author": "Frank Herbert", "pages": 412}}


@app.patch("/books/{book_id}")
def update_book(book_id: int, changes: BookUpdate):
    if book_id not in books:
        raise HTTPException(status_code=404, detail="Book not found")
    update_data = changes.model_dump(exclude_unset=True)  # only fields the client sent
    books[book_id].update(update_data)
    return {"id": book_id, **books[book_id]}`,
        lineByLine: [
          { lines: '7-10', text: 'Every field optional — the client may send any subset.' },
          { lines: '20', text: 'Keep only the fields present in the request body.' },
          { lines: '21', text: 'Merge into the stored dict; untouched fields keep their values.' },
        ],
        executionSteps: [
          'PATCH /books/1 {"pages": 500} → update_data = {"pages": 500} → only pages changes.',
          'PATCH /books/1 {"title": ..., "author": ...} → two fields change, pages stays 500.',
          'PATCH /books/1 {"pages": "lots"} → type still validated → 422.',
        ],
        run: 'fastapi dev main.py',
        request: `PATCH /books/1  {"pages": 500}
PATCH /books/1  {"title": "Dune Messiah", "author": "F. Herbert"}
PATCH /books/1  {"pages": "lots"}`,
        output: `PATCH /books/1 -> 200 {"id":1,"title":"Dune","author":"Frank Herbert","pages":500}
PATCH /books/1 -> 200 {"id":1,"title":"Dune Messiah","author":"F. Herbert","pages":500}
PATCH /books/1 -> 422 {"detail":[{"type":"int_parsing","loc":["body","pages"],"msg":"Input should be a valid integer, unable to parse string as an integer","input":"lots"}]}`,
        outputNote: 'Real output (FastAPI 0.165 / Pydantic 2.14 TestClient), requests sent in this order.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using `changes.model_dump()` without `exclude_unset=True`.',
        why: 'Unsent fields come back as None and overwrite real data.',
        fix: 'Always `model_dump(exclude_unset=True)` for PATCH.',
      },
      {
        mistake: 'Reusing the create model (all required) for PATCH.',
        why: 'Every PATCH would need every field → 422.',
        fix: 'A separate update model with optional fields.',
      },
    ],
    bestPractices: [
      'Have three models per resource: Create, Update (all optional), Public/Out.',
      'Validate types in PATCH too — optional does not mean unchecked.',
      'Return the full updated resource so the client sees the final state.',
    ],
    realWorld:
      'In a to-do app, ticking a checkbox sends `PATCH /tasks/17` with `{"done": true}`. The title, due date and tags stay untouched even if another device edited them a second ago.',
    quiz: [
      {
        question: 'What does `model_dump(exclude_unset=True)` return for `BookUpdate(pages=500)`?',
        options: ['{"title": None, "author": None, "pages": 500}', '{"pages": 500}', '{}', 'An error'],
        answer: 1,
        explanation: 'Only explicitly set fields are included.',
      },
      {
        question: 'PATCH vs PUT: which sends only changed fields?',
        options: ['PUT', 'PATCH', 'Both', 'Neither'],
        answer: 1,
        explanation: 'PATCH = partial update.',
      },
      {
        question: 'Client sends `{"author": null}` in a PATCH. With exclude_unset, author is…',
        options: ['Ignored', 'Set to None (explicitly sent)', 'Required', 'Deleted from the model'],
        answer: 1,
        explanation: 'Explicit null counts as “set”.',
      },
    ],
  },
  {
    id: 'delete-requests',
    moduleId: 'm05',
    groupId: 'm05-basics',
    title: 'DELETE Requests',
    summary: 'DELETE removes a resource; answer 204 No Content on success and 404 if it does not exist.',
    kind: 'practice',
    difficulty: 'beginner',
    estimatedMinutes: 10,
    prerequisites: ['get-requests', 'path-parameters'],
    related: ['status-codes-in-fastapi', 'http-exception', 'put-requests'],
    keywords: ['DELETE', 'remove', '204 no content', 'soft delete'],
    learningObjectives: [
      'Implement a DELETE endpoint with 204',
      'Handle deleting an unknown or already-deleted item',
      'Know the soft-delete pattern',
    ],
    what:
      '**DELETE** asks the server to **remove** the resource at a URL, e.g. `DELETE /books/1`. It usually has no body. On success the common response is **204 No Content** (success, nothing to return) — or 200 with the deleted item.',
    why:
      'Removing data is a basic operation in every app (delete account, remove from cart, cancel draft). A dedicated method makes intent obvious and keeps GET safe.',
    how:
      '1. `@app.delete("/books/{book_id}", status_code=204)`.\n2. Look up the item; if missing → 404.\n3. Delete it and **return nothing** (a 204 response must have an empty body).\n\nDELETE is **idempotent**: after the first call the resource is gone; repeating the call does not change the state further (it may answer 404, which is fine).',
    when:
      'Removing a resource identified by a URL.',
    whenNot:
      'For data you must keep for audits or undo (orders, invoices), prefer a *soft delete*: set `deleted_at`/`is_active=False` with PATCH or a dedicated endpoint, and hide it from lists.',
    where:
      '`DELETE /cart/items/{id}`, `DELETE /users/me`, `DELETE /sessions/{id}` (log out).',
    analogy:
      'Shredding a document: the first shred removes it; trying to shred it again just finds nothing.',
    explanation: [
      {
        heading: 'Soft delete vs hard delete',
        body: '- **Hard delete**: the row is gone from the database.\n- **Soft delete**: keep the row but mark it deleted; queries exclude it. Allows undo and audit trails; needs care with unique constraints and privacy laws (sometimes data must really be erased).',
      },
    ],
    syntax: '@app.delete("/items/{item_id}", status_code=204)\ndef delete_item(item_id: int):\n    ...  # return nothing',
    examples: [
      {
        id: 'delete-book',
        title: 'Delete a book (204)',
        language: 'python',
        filename: 'main.py',
        code: `from fastapi import FastAPI, HTTPException, status

app = FastAPI()

books = {1: {"title": "Dune"}, 2: {"title": "Emma"}}


@app.delete("/books/{book_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_book(book_id: int):
    if book_id not in books:
        raise HTTPException(status_code=404, detail="Book not found")
    del books[book_id]
    # 204 No Content: return nothing


@app.get("/books")
def list_books():
    return [{"id": book_id, **book} for book_id, book in books.items()]`,
        lineByLine: [
          { lines: '8', text: 'DELETE route whose success status is 204.' },
          { lines: '10-11', text: 'Unknown id → 404.' },
          { lines: '12-13', text: 'Remove the item; the function returns None → empty body.' },
          { lines: '16-18', text: 'A list endpoint to confirm the deletion.' },
        ],
        executionSteps: [
          'DELETE /books/1 → found → deleted → 204 with an empty body.',
          'DELETE /books/1 again → not found → 404.',
          'GET /books → only book 2 is left.',
        ],
        run: 'fastapi dev main.py',
        request: 'DELETE /books/1\nDELETE /books/1\nGET /books',
        output: `DELETE /books/1 -> 204 ''
DELETE /books/1 -> 404 {"detail":"Book not found"}
GET /books -> 200 [{"id":2,"title":"Emma"}]`,
        outputNote: 'Real output (FastAPI 0.165 TestClient). \'\' means an empty body.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Returning a body with status 204.',
        why: '204 means “no content”; HTTP forbids a body.',
        fix: 'Return nothing — or use 200 if you want to return the deleted item.',
      },
      {
        mistake: 'Deleting via `GET /books/1/delete`.',
        why: 'GET must be safe; link previews and crawlers could delete data.',
        fix: 'Use the DELETE method.',
      },
      {
        mistake: 'No authorization check on DELETE.',
        why: 'Anyone could delete anyone’s data.',
        fix: 'Require authentication and check ownership (Module 10).',
      },
    ],
    bestPractices: [
      'Use 204 for “deleted, nothing to return”.',
      'Consider soft deletes for business-critical data.',
      'Protect DELETE endpoints with auth and ownership checks.',
    ],
    realWorld:
      'A cloud storage API exposes `DELETE /files/{id}` that moves the file to a trash bin (soft delete) and a separate job permanently removes trashed files after 30 days.',
    quiz: [
      {
        question: 'Typical success status for DELETE with no response body?',
        options: ['200', '201', '204', '404'],
        answer: 2,
        explanation: '204 No Content.',
      },
      {
        question: 'Is DELETE idempotent?',
        options: ['Yes — the end state is the same after repeats', 'No', 'Only with 204', 'Only for soft deletes'],
        answer: 0,
        explanation: 'The resource stays deleted; repeat calls change nothing.',
      },
      {
        question: 'What is a soft delete?',
        options: ['Deleting slowly', 'Marking a record as deleted instead of removing it', 'Deleting from cache', 'A DELETE with a body'],
        answer: 1,
        explanation: 'The data remains but is hidden.',
      },
    ],
  },
  {
    id: 'route-order',
    moduleId: 'm05',
    groupId: 'm05-basics',
    title: 'Route Order and Matching',
    summary: 'Routes are checked top to bottom and the first match wins — declare fixed paths like /users/me before /users/{user_id}.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 12,
    prerequisites: ['what-is-routing', 'path-parameters'],
    related: ['path-parameters', 'what-is-routing', 'apirouter'],
    keywords: ['route order', 'first match', '/users/me', 'path converter', ':path'],
    learningObjectives: [
      'Predict which route handles a request when patterns overlap',
      'Fix the classic /users/me vs /users/{user_id} bug',
      'Use the :path converter for parameters containing slashes',
    ],
    what:
      'When several route patterns could match the same URL, FastAPI (Starlette) picks the **first one registered** — routes are checked in the order the decorators run, top to bottom.\n\n`/users/{user_id}` matches `/users/42` **and** `/users/me`, because a path parameter accepts any text segment. Type validation happens **after** matching.',
    why:
      'Understanding order explains a whole class of confusing bugs — a fixed endpoint that is “never called”, or a 422 for a URL that looks correct.',
    how:
      '1. Starlette compiles each path into a regular expression; `{user_id}` becomes “one segment without a slash”.\n2. For `/users/me` it tries routes in order. `/users/{user_id}` (declared first) matches with `user_id="me"`.\n3. FastAPI then validates `"me"` as `int` → fails → **422**. The `/users/me` route is never tried.\n4. Fix: declare `/users/me` first. Now it matches first; `/users/42` still falls through to `/users/{user_id}`.',
    when:
      'Whenever you have fixed paths and parameterised paths at the same level: `/items/latest`, `/items/count`, `/users/me`, `/files/upload`.',
    where:
      'Every non-trivial API. With routers, order also depends on the order of `include_router` calls.',
    analogy:
      'A mail sorter with labelled bins checked left to right: if the “anything” bin is first, every letter goes there — the specific bins must come first.',
    explanation: [
      {
        heading: 'When types do not save you',
        body: 'If the parameter were `user_id: str`, `/users/me` would **silently** go to the wrong function and return 200 with wrong data. With `int` you at least get a 422. Either way: order your routes.',
      },
      {
        heading: 'Parameters that contain slashes: {name:path}',
        body: 'A normal parameter stops at `/`. For file paths use the Starlette **path convertor**: `@app.get("/files/{file_path:path}")` → `/files/docs/2026/report.pdf` gives `file_path="docs/2026/report.pdf"`. Put such catch-all routes **last**.',
      },
    ],
    visual: {
      type: 'sequence',
      title: 'Why /users/me fails when declared second',
      actors: [
        { id: 'client', label: 'Client', icon: 'Globe', color: 'sky' },
        { id: 'router', label: 'Router', icon: 'Route', color: 'emerald' },
        { id: 'pyd', label: 'Validation', icon: 'ShieldCheck', color: 'violet' },
      ],
      steps: [
        { from: 'client', to: 'router', label: 'GET /users/me', detail: 'The client wants the current user.' },
        { from: 'router', to: 'router', label: 'try /users/{user_id} (1st)', detail: 'It is registered first and its pattern matches: user_id = "me".' },
        { from: 'router', to: 'pyd', label: 'validate "me" as int', detail: 'Matching is done; now the parameter is validated.' },
        { from: 'pyd', to: 'client', label: '422 int_parsing', detail: 'The /users/me route (2nd) is never tried.', error: true },
      ],
    },
    syntax: '@app.get("/users/me")          # fixed path first\n@app.get("/users/{user_id}")   # parameterised after\n@app.get("/files/{path:path}") # catch-all last',
    examples: [
      {
        id: 'route-order-bad',
        title: 'Wrong order',
        language: 'python',
        filename: 'bad_order.py',
        code: `from fastapi import FastAPI

app = FastAPI()


@app.get("/users/{user_id}")
def read_user(user_id: int):
    return {"user_id": user_id}


@app.get("/users/me")  # never reached: /users/{user_id} matches first
def read_current_user():
    return {"user": "the current user"}`,
        lineByLine: [
          { lines: '6-8', text: 'Parameterised route registered first.' },
          { lines: '11-13', text: 'Fixed route registered second — shadowed.' },
        ],
        run: 'fastapi dev bad_order.py',
        request: 'GET /users/me\nGET /users/42',
        output: `GET /users/me -> 422 {"detail":[{"type":"int_parsing","loc":["path","user_id"],"msg":"Input should be a valid integer, unable to parse string as an integer","input":"me"}]}
GET /users/42 -> 200 {"user_id":42}`,
        outputNote: 'Real output (FastAPI 0.165 TestClient).',
      },
      {
        id: 'route-order-good',
        title: 'Correct order + a :path catch-all',
        language: 'python',
        filename: 'main.py',
        code: `from fastapi import FastAPI

app = FastAPI()


@app.get("/users/me")  # fixed path FIRST
def read_current_user():
    return {"user": "the current user"}


@app.get("/users/{user_id}")
def read_user(user_id: int):
    return {"user_id": user_id}


@app.get("/files/{file_path:path}")  # :path lets the parameter contain slashes
def read_file(file_path: str):
    return {"file_path": file_path}`,
        lineByLine: [
          { lines: '6-8', text: 'Fixed route first — it wins for /users/me.' },
          { lines: '11-13', text: 'Everything else under /users/ falls through to here.' },
          { lines: '16-18', text: 'The `:path` convertor captures the rest of the URL including slashes.' },
        ],
        executionSteps: [
          'GET /users/me → first route matches → 200.',
          'GET /users/42 → first route does not match ("42" ≠ "me") → second route → 200.',
          'GET /files/docs/2026/report.pdf → :path captures "docs/2026/report.pdf".',
        ],
        run: 'fastapi dev main.py',
        request: 'GET /users/me\nGET /users/42\nGET /files/docs/2026/report.pdf',
        output: `GET /users/me -> 200 {"user":"the current user"}
GET /users/42 -> 200 {"user_id":42}
GET /files/docs/2026/report.pdf -> 200 {"file_path":"docs/2026/report.pdf"}`,
        outputNote: 'Real output (FastAPI 0.165 TestClient).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Declaring `/items/{item_id}` before `/items/latest`.',
        why: 'First match wins.',
        fix: 'Fixed paths first.',
      },
      {
        mistake: 'Using `{path:path}` catch-all routes early in the file.',
        why: 'They swallow every request below them.',
        fix: 'Put catch-alls at the very end.',
      },
      {
        mistake: 'Assuming FastAPI picks the “most specific” route automatically.',
        why: 'It does not sort by specificity; order of registration decides.',
        fix: 'Order routes deliberately.',
      },
    ],
    bestPractices: [
      'Group routes per resource: fixed paths at the top, `{id}` routes below.',
      'Prefer distinct paths (`/me` endpoints under `/users/me`, declared first).',
      'Add tests for fixed paths like /users/me so a reorder is caught.',
    ],
    realWorld:
      'A team adds `GET /orders/export` months after `GET /orders/{order_id}` existed. Their CI test for `/orders/export` returns 422; moving the new route above the `{order_id}` route fixes it.',
    quiz: [
      {
        question: 'With `/users/{user_id: int}` declared first, what does `GET /users/me` return?',
        options: ['200 from /users/me', '422', '404', '405'],
        answer: 1,
        explanation: 'The parameterised route matches first and "me" fails int validation.',
      },
      {
        question: 'How does FastAPI choose among overlapping routes?',
        options: ['Most specific wins', 'Alphabetical', 'First registered wins', 'Random'],
        answer: 2,
        explanation: 'Routes are checked in order.',
      },
      {
        question: 'Which pattern captures `a/b/c.txt` in one parameter?',
        options: ['/files/{name}', '/files/{name:path}', '/files/*', '/files/{name:str}'],
        answer: 1,
        explanation: 'The path convertor allows slashes.',
      },
    ],
  },
];
