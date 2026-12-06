import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: 'path-parameters',
    moduleId: 'm05',
    groupId: 'm05-params',
    title: 'Path Parameters',
    summary: 'Capture a variable part of the URL — like the 42 in /books/42 — and receive it as a typed function argument.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 20,
    prerequisites: ['what-is-an-endpoint', 'what-is-a-url', 'python-type-hints', 'first-endpoint'],
    related: ['query-parameters', 'parameter-validation', 'http-status-codes', 'route-order'],
    keywords: ['url parameter', 'route parameter', 'dynamic url', '{id}', 'Path()'],
    learningObjectives: [
      'Explain what a path parameter is and how it differs from a query parameter',
      'Declare a path parameter in a route and receive it as a function argument',
      'Use a type hint so FastAPI converts and validates the value automatically',
      'Return a 404 when the requested item does not exist',
    ],
    what:
      'A **path parameter** is a part of the URL *path* that changes from request to request. In `/books/42`, the path is `/books/42` and `42` is the variable part. In FastAPI you mark that part with curly braces — `/books/{book_id}` — and FastAPI hands the value to your function as the argument `book_id`.',
    why:
      'Without path parameters you would need one route per item: `/books/1`, `/books/2`, `/books/3`… which is impossible when you have thousands of books. A path parameter lets **one** route handle **every** item, and the URL itself says *which* item the client wants.',
    how:
      '1. When the app starts, FastAPI reads `/books/{book_id}` and builds a pattern that matches `/books/<anything-without-a-slash>`.\n2. A request for `/books/42` arrives. The router finds the matching pattern and extracts the text `"42"`.\n3. FastAPI looks at your type hint `book_id: int` and asks Pydantic to convert `"42"` → `42`.\n4. If conversion fails (e.g. `/books/abc`), FastAPI stops and returns **422 Unprocessable Content** with a clear error — your function never runs.\n5. If it succeeds, your function is called with `book_id=42` and its return value becomes the JSON response.',
    when:
      'Use a path parameter when the value **identifies a specific resource** — a user id, an order number, a product slug. Rule of thumb: if removing the value makes the URL meaningless (`/users/` vs `/users/7`), it belongs in the path.',
    whenNot:
      'Do not use path parameters for optional settings such as filters, sorting or pagination (`?sort=price&page=2`). Those are **query parameters**. Also avoid putting secrets (passwords, tokens) in any part of the URL — URLs get saved in logs and browser history.',
    where:
      'Everywhere in REST APIs: `GET /users/{user_id}`, `DELETE /orders/{order_id}`, `GET /repos/{owner}/{repo}` on GitHub’s API, `GET /models/{model_name}/versions/{version}` in an ML model-serving API.',
    analogy:
      'Think of an apartment building. The building address is the route (`/books`), and the flat number is the path parameter (`42`). One building address + a flat number tells the postman exactly which door to knock on.',
    explanation: [
      {
        heading: 'Anatomy of a route with a path parameter',
        body: '```text\n@app.get("/books/{book_id}")\n         └─ fixed ─┘└ variable ┘\n```\n\nThe name inside the braces (`book_id`) **must exactly match** a parameter name of your function. That is how FastAPI knows where to put the value.',
      },
      {
        heading: 'Why the type hint matters',
        body: 'Everything in a URL is text. Without a type hint, `book_id` would be the string `"42"`, and `books["42"]` would not find the integer key `42`.\n\nWith `book_id: int` FastAPI:\n- **converts** `"42"` to `42`,\n- **validates** it (rejects `abc` with a 422 error),\n- **documents** it as an integer in Swagger UI at `/docs`.\n\nOne type hint gives you conversion, validation and documentation for free — this is the core idea of FastAPI.',
      },
      {
        heading: 'Multiple path parameters',
        body: 'A path can have several parameters: `/users/{user_id}/orders/{order_id}` → `def read_order(user_id: int, order_id: int)`. Each is converted and validated independently.',
      },
      {
        heading: 'Adding rules with Path()',
        body: 'To restrict values (e.g. ids must be positive) use `Annotated` with `Path`:\n\n```python\nfrom typing import Annotated\nfrom fastapi import Path\n\n@app.get("/books/{book_id}")\ndef read_book(book_id: Annotated[int, Path(gt=0, description="The book id")]):\n    ...\n```\n\nNow `/books/0` and `/books/-5` are rejected with 422 before your code runs.',
      },
      {
        heading: 'Route order matters',
        body: 'FastAPI checks routes **in the order you define them**. If `/users/{user_id}` is defined before `/users/me`, a request to `/users/me` matches the first route and fails to convert `"me"` to an int. Always define fixed paths (`/users/me`) **before** parameterised ones (`/users/{user_id}`).',
      },
    ],
    visual: {
      type: 'sequence',
      title: 'How /books/42 reaches your function',
      caption: 'Step through the journey of a path parameter.',
      actors: [
        { id: 'client', label: 'Client', icon: 'Globe', color: 'sky' },
        { id: 'router', label: 'FastAPI Router', icon: 'Route', color: 'emerald' },
        { id: 'pydantic', label: 'Pydantic', icon: 'ShieldCheck', color: 'violet' },
        { id: 'fn', label: 'read_book()', icon: 'FunctionSquare', color: 'amber' },
      ],
      steps: [
        { from: 'client', to: 'router', label: 'GET /books/42', detail: 'The client asks for book number 42. To the server this is just the text "/books/42".' },
        { from: 'router', to: 'router', label: 'match /books/{book_id}', detail: 'The router compares the path against every registered route in order and finds the pattern /books/{book_id}. It extracts book_id = "42" (still a string).' },
        { from: 'router', to: 'pydantic', label: 'convert "42" → int', detail: 'Because the function says book_id: int, FastAPI asks Pydantic to validate and convert the string.' },
        { from: 'pydantic', to: 'fn', label: 'book_id=42', detail: 'Conversion succeeded, so FastAPI calls read_book(book_id=42).', payload: 'read_book(book_id=42)' },
        { from: 'fn', to: 'client', label: '200 OK', detail: 'The returned dict is converted to JSON and sent back with status 200.', payload: '{"book_id": 42, "title": "..."}' },
      ],
    },
    syntax: '@app.get("/resource/{param_name}")\ndef handler(param_name: <type>):\n    ...',
    examples: [
      {
        id: 'path-param-basic',
        title: 'Read one book by id',
        language: 'python',
        filename: 'main.py',
        description: 'A tiny in-memory "database" (a dict) and one route that returns a single book, or 404 if it does not exist.',
        code: `from fastapi import FastAPI, HTTPException

app = FastAPI()

books = {1: "Atomic Habits", 2: "Clean Code"}


@app.get("/books/{book_id}")
def read_book(book_id: int):
    if book_id not in books:
        raise HTTPException(status_code=404, detail="Book not found")
    return {"book_id": book_id, "title": books[book_id]}`,
        lineByLine: [
          { lines: '1', text: 'Import the FastAPI class (to create the app) and HTTPException (to return an error response).' },
          { lines: '3', text: 'Create the application object. Uvicorn will look for this `app` variable.' },
          { lines: '5', text: 'A plain dictionary standing in for a database: key = id, value = title.' },
          { lines: '8', text: 'Register a GET route. `{book_id}` marks the variable part of the path.' },
          { lines: '9', text: 'The argument name matches `{book_id}`. The `int` hint makes FastAPI convert and validate the value.' },
          { lines: '10-11', text: 'If the id is unknown, raise HTTPException — FastAPI turns it into a 404 JSON response and stops here.' },
          { lines: '12', text: 'Return a dict. FastAPI serialises it to JSON with status 200.' },
        ],
        executionSteps: [
          'Uvicorn receives `GET /books/1` and passes it to FastAPI.',
          'The router matches `/books/{book_id}` and extracts the string "1".',
          'Pydantic converts "1" to the integer 1 (type hint `int`).',
          '`read_book(book_id=1)` runs, finds the book, and returns a dict.',
          'FastAPI serialises the dict to JSON and sends status 200.',
        ],
        run: 'fastapi dev main.py',
        request: 'GET http://127.0.0.1:8000/books/1\nGET http://127.0.0.1:8000/books/99\nGET http://127.0.0.1:8000/books/abc',
        output: `GET /books/1   → 200 {"book_id":1,"title":"Atomic Habits"}
GET /books/99  → 404 {"detail":"Book not found"}
GET /books/abc → 422 {"detail":[{"type":"int_parsing","loc":["path","book_id"],"msg":"Input should be a valid integer, unable to parse string as an integer","input":"abc"}]}`,
        outputNote: 'Real responses captured with FastAPI 0.165 TestClient.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'The name in the braces does not match the function argument (`/books/{id}` with `def read_book(book_id: int)`).',
        why: 'FastAPI matches by name. `book_id` is then treated as a *query* parameter and becomes required, so every request fails with 422.',
        fix: 'Use exactly the same name in both places.',
      },
      {
        mistake: 'Leaving out the type hint.',
        why: 'The value arrives as a string, so `books["1"]` does not find the integer key `1` and you get confusing 404s.',
        fix: 'Always annotate: `book_id: int`.',
      },
      {
        mistake: 'Defining `/users/{user_id}` before `/users/me`.',
        why: 'Routes are matched in order, so "me" is sent to the int route and fails validation.',
        fix: 'Declare fixed paths before parameterised ones.',
      },
    ],
    bestPractices: [
      'Use path parameters for identifiers, query parameters for options.',
      'Always add a type hint; add `Path(gt=0)` style constraints when values have rules.',
      'Return 404 (not 200 with an empty body) when the resource does not exist.',
      'Use plural nouns for collections: `/books/{book_id}`, not `/getBook/{id}`.',
    ],
    realWorld:
      'An e-commerce site shows a product page at `/products/{product_id}`. The React frontend reads the id from the browser URL and calls `GET /api/products/{product_id}` on the FastAPI backend, which loads that product from PostgreSQL and returns it as JSON.',
    quiz: [
      {
        question: 'A request for `/books/abc` hits `def read_book(book_id: int)`. What happens?',
        options: ['The function runs with book_id = "abc"', 'FastAPI returns 422 before the function runs', 'FastAPI returns 404', 'The server crashes with a 500 error'],
        answer: 1,
        explanation: 'Validation happens before your function is called. "abc" cannot be converted to int, so FastAPI responds with 422 Unprocessable Content.',
      },
      {
        question: 'Which value is best sent as a path parameter?',
        options: ['The page number of a list', 'A sort order like "price"', 'The id of the order you want to cancel', "The user's password"],
        answer: 2,
        explanation: 'An id identifies a specific resource, so it belongs in the path. Paging and sorting are options → query parameters. Passwords never go in URLs.',
      },
      {
        question: 'Why must `/users/me` be declared before `/users/{user_id}`?',
        options: ['FastAPI sorts routes alphabetically', 'Routes are matched in declaration order', "It doesn't matter", 'Because "me" is a reserved word'],
        answer: 1,
        explanation: 'The first matching route wins, so the more specific fixed path must come first.',
      },
    ],
    challenge: {
      title: 'Orders of a user',
      description: 'Create `GET /users/{user_id}/orders/{order_id}` that returns `{"user_id": ..., "order_id": ...}`. Both must be positive integers (use `Path(gt=0)`).',
      starterCode: 'from fastapi import FastAPI\n\napp = FastAPI()\n\n# your route here\n',
      hints: ['Two parameters in the path → two function arguments with the same names.', 'Use `Annotated[int, Path(gt=0)]` for each.'],
      solution: `from typing import Annotated

from fastapi import FastAPI, Path

app = FastAPI()


@app.get("/users/{user_id}/orders/{order_id}")
def read_order(
    user_id: Annotated[int, Path(gt=0)],
    order_id: Annotated[int, Path(gt=0)],
):
    return {"user_id": user_id, "order_id": order_id}`,
      solutionExplanation: 'Each `{name}` in the path maps to an argument of the same name. `Path(gt=0)` rejects zero and negative ids with a 422 response.',
    },
  },
  {
    id: 'query-parameters',
    moduleId: 'm05',
    groupId: 'm05-params',
    title: 'Query Parameters',
    summary: 'Optional settings after the ? in a URL — filters, sorting, pagination — received as typed function arguments.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 18,
    prerequisites: ['path-parameters', 'what-is-a-url', 'python-type-hints'],
    related: ['parameter-default-values', 'optional-parameters', 'parameter-validation', 'pagination'],
    keywords: ['query string', '?key=value', 'filter', 'pagination', 'skip limit'],
    learningObjectives: [
      'Explain what a query string is and how it differs from the path',
      'Declare required and optional query parameters',
      'Use bool and int query parameters and predict conversions',
    ],
    what:
      'A **query parameter** is a `key=value` pair in the *query string* — the part of a URL after `?`. Several pairs are joined with `&`: `/products?skip=1&limit=2`.\n\nIn FastAPI, **any function parameter that is not in the path and has a simple type** (`int`, `str`, `bool`, `float`, …) is a query parameter.',
    why:
      'Query parameters let one endpoint serve many variations of a request — page 2, only items in stock, sorted by price — without inventing new URLs. They are optional by nature, so clients send only what they need.',
    how:
      '1. The request `/products?skip=1&limit=2` arrives; the path `/products` selects the route.\n2. FastAPI reads the query string into key/value strings: `skip="1"`, `limit="2"`.\n3. For each query parameter in your function, it takes the value (or the default if missing) and converts it with your type hint.\n4. A parameter **with a default** is optional; one **without a default** is required — missing it gives 422.\n5. Booleans accept `true/false`, `1/0`, `yes/no`, `on/off` (case-insensitive).',
    when:
      'Filtering (`?status=shipped`), searching (`?q=laptop`), sorting (`?sort=price`), pagination (`?skip=20&limit=10`), toggles (`?include_drafts=true`).',
    whenNot:
      'Not for identifying a specific resource (use the path) and not for large or sensitive data (use a body; URLs are logged).',
    where:
      'Google search (`/search?q=fastapi`), YouTube (`/watch?v=...`), every paginated API list.',
    analogy:
      'Ordering coffee: the path is “a latte”; query parameters are the options — `?size=large&milk=oat`. Leave them out and you get the defaults.',
    explanation: [
      {
        heading: 'Path vs query at a glance',
        body: '- **Path** `/products/42` — identifies *which* resource; required.\n- **Query** `/products?in_stock=true` — *options* that modify the request; usually optional.',
      },
      {
        heading: 'Required query parameters',
        body: 'Leave out the default: `def search(q: str)`. Now `/search` without `?q=` returns 422 `missing` with `loc: ["query", "q"]`.',
      },
      {
        heading: 'Lists in the query string',
        body: '`?tags=python&tags=web` can be received as `tags: Annotated[list[str], Query()] = []`. The explicit `Query()` is required for lists — without it FastAPI expects a list in the **body**. See Parameter Validation.',
      },
    ],
    syntax: '@app.get("/items")\ndef list_items(skip: int = 0, limit: int = 10, q: str | None = None):\n    ...',
    examples: [
      {
        id: 'query-products',
        title: 'Filtering and paginating products',
        language: 'python',
        filename: 'main.py',
        code: `from fastapi import FastAPI

app = FastAPI()

products = [
    {"name": "Laptop", "price": 999.0, "in_stock": True},
    {"name": "Mouse", "price": 19.5, "in_stock": True},
    {"name": "Monitor", "price": 249.0, "in_stock": False},
    {"name": "Keyboard", "price": 49.9, "in_stock": True},
]


@app.get("/products")
def list_products(skip: int = 0, limit: int = 10, in_stock: bool | None = None):
    result = products
    if in_stock is not None:
        result = [p for p in result if p["in_stock"] == in_stock]
    return result[skip : skip + limit]


@app.get("/search")
def search(q: str):  # no default -> REQUIRED query parameter
    return [p for p in products if q.lower() in p["name"].lower()]`,
        lineByLine: [
          { lines: '14', text: 'Three query parameters: two ints with defaults and an optional bool filter.' },
          { lines: '16-17', text: 'Only filter when the client actually sent `in_stock`.' },
          { lines: '18', text: 'Pagination with list slicing.' },
          { lines: '22', text: '`q` has no default, so it is required.' },
        ],
        executionSteps: [
          'GET /products?skip=1&limit=2 → skip=1, limit=2 (converted from strings) → items 2–3.',
          'GET /products?in_stock=yes → "yes" converts to True → only in-stock items.',
          'GET /products?limit=ten → int conversion fails → 422.',
          'GET /search (no q) → required parameter missing → 422.',
        ],
        run: 'fastapi dev main.py',
        request: 'GET /products?limit=2\nGET /products?skip=1&limit=2\nGET /products?in_stock=false\nGET /products?in_stock=yes\nGET /products?limit=ten\nGET /search?q=mo\nGET /search',
        output: `GET /products?limit=2 -> 200 [{"name":"Laptop","price":999.0,"in_stock":true},{"name":"Mouse","price":19.5,"in_stock":true}]
GET /products?skip=1&limit=2 -> 200 [{"name":"Mouse","price":19.5,"in_stock":true},{"name":"Monitor","price":249.0,"in_stock":false}]
GET /products?in_stock=false -> 200 [{"name":"Monitor","price":249.0,"in_stock":false}]
GET /products?in_stock=yes -> 200 [{"name":"Laptop","price":999.0,"in_stock":true},{"name":"Mouse","price":19.5,"in_stock":true},{"name":"Keyboard","price":49.9,"in_stock":true}]
GET /products?limit=ten -> 422 {"detail":[{"type":"int_parsing","loc":["query","limit"],"msg":"Input should be a valid integer, unable to parse string as an integer","input":"ten"}]}
GET /search?q=mo -> 200 [{"name":"Mouse","price":19.5,"in_stock":true},{"name":"Monitor","price":249.0,"in_stock":false}]
GET /search -> 422 {"detail":[{"type":"missing","loc":["query","q"],"msg":"Field required","input":null}]}`,
        outputNote: 'Real output (FastAPI 0.165 TestClient).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Writing `if in_stock:` for an optional bool filter.',
        why: '`False` is falsy, so `?in_stock=false` would not filter at all.',
        fix: 'Check `if in_stock is not None:`.',
      },
      {
        mistake: 'Forgetting the default and making a parameter accidentally required.',
        why: 'No default = required → 422 for clients that omit it.',
        fix: 'Give optional parameters a default (`= 10`, `= None`).',
      },
      {
        mistake: 'Building URLs by string concatenation in clients (`"?q=" + text`).',
        why: 'Spaces, `&` and `#` must be URL-encoded; otherwise values break.',
        fix: 'Use your HTTP client’s params option (e.g. `httpx.get(url, params={"q": text})`).',
      },
    ],
    bestPractices: [
      'Always cap `limit` (e.g. `Query(le=100)`) so clients cannot request millions of rows.',
      'Use clear, consistent names across endpoints (`skip`/`limit` or `page`/`size`).',
      'Keep query parameters optional with sensible defaults.',
    ],
    realWorld:
      'An e-commerce category page calls `GET /api/products?category=shoes&min_price=50&sort=price_asc&page=2`. One endpoint serves every combination of filters chosen in the sidebar.',
    quiz: [
      {
        question: 'In `def f(item_id: int, q: str | None = None)` on route `/items/{item_id}`, what is `q`?',
        options: ['Path parameter', 'Optional query parameter', 'Required body field', 'Header'],
        answer: 1,
        explanation: 'Not in the path, simple type, has a default → optional query parameter.',
      },
      {
        question: 'What does `?in_stock=yes` become for `in_stock: bool | None`?',
        options: ['"yes"', 'True', '422 error', 'None'],
        answer: 1,
        explanation: 'Pydantic accepts yes/no, on/off, 1/0, true/false.',
      },
      {
        question: 'How do you make a query parameter required?',
        options: ['Add required=True to the decorator', 'Give it no default value', 'Name it in capitals', 'Use a path parameter'],
        answer: 1,
        explanation: 'No default → required.',
      },
    ],
    challenge: {
      title: 'Max price filter',
      description: 'Add an optional `max_price: float | None = None` query parameter to `/products` that keeps only products with `price <= max_price`.',
      hints: ['Check `is not None` before filtering.', 'Apply the filter before slicing.'],
      solution: `@app.get("/products")
def list_products(skip: int = 0, limit: int = 10, in_stock: bool | None = None, max_price: float | None = None):
    result = products
    if in_stock is not None:
        result = [p for p in result if p["in_stock"] == in_stock]
    if max_price is not None:
        result = [p for p in result if p["price"] <= max_price]
    return result[skip : skip + limit]`,
    },
  },
  {
    id: 'parameter-default-values',
    moduleId: 'm05',
    groupId: 'm05-params',
    title: 'Default Values',
    summary: 'A default value (`page: int = 1`) makes a parameter optional and is used whenever the client does not send it.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 10,
    prerequisites: ['query-parameters', 'python-functions'],
    related: ['optional-parameters', 'parameter-validation', 'query-parameters'],
    keywords: ['default', 'default value', 'optional', 'Literal', 'Annotated default'],
    learningObjectives: [
      'Give query parameters defaults of different types',
      'Restrict a parameter to a set of values with Literal',
      'Place defaults correctly when using Annotated',
    ],
    what:
      'A **default value** is the value a parameter takes when the client does not provide it. In Python you write it after `=`: `page: int = 1`. In FastAPI, a parameter with a default is **optional**; without one it is **required**.',
    why:
      'Good defaults make APIs pleasant: clients call `/articles` and get sensible results (first page, 20 items, newest first) without knowing every option.',
    how:
      '1. FastAPI inspects the function signature at startup and records each default.\n2. On a request, missing parameters get the default; present ones are converted and validated.\n3. Defaults appear in the docs (`"default": 1` in the OpenAPI schema).\n4. With `Annotated`, the default still goes after `=`: `page: Annotated[int, Query(ge=1)] = 1`.',
    when:
      'For every optional setting: pagination, sort order, flags, format choices.',
    whenNot:
      'Do not give a default to something the request is meaningless without (a search term for a search endpoint, an id). Leave those required.',
    where:
      'Pagination defaults (`page=1, size=20`), `sort="newest"`, `include_archived=False`, `format="json"`.',
    analogy:
      'A pizza with default toppings: if you do not say otherwise, you get tomato and cheese.',
    explanation: [
      {
        heading: 'Restricting choices with Literal',
        body: '`sort: Literal["newest", "oldest"] = "newest"` allows only those two strings; anything else → 422 `literal_error`. Swagger UI shows a dropdown. (An `Enum` class works too.)',
      },
      {
        heading: 'The Annotated rule',
        body: '`Annotated[int, Query(default=1)]` is **not allowed**. FastAPI raises at startup (real message):\n\n```text\nAssertionError: `Query` default value cannot be set in `Annotated` for \'page\'. Set the default value with `=` instead.\n```\n\nWrite `Annotated[int, Query(ge=1)] = 1`.',
      },
    ],
    syntax: 'def handler(page: int = 1, sort: Literal["newest", "oldest"] = "newest", drafts: bool = False): ...',
    examples: [
      {
        id: 'defaults-articles',
        title: 'Sensible defaults for a list endpoint',
        language: 'python',
        filename: 'main.py',
        code: `from typing import Literal

from fastapi import FastAPI

app = FastAPI()


@app.get("/articles")
def list_articles(
    page: int = 1,
    page_size: int = 20,
    sort: Literal["newest", "oldest"] = "newest",
    include_drafts: bool = False,
):
    return {"page": page, "page_size": page_size, "sort": sort, "include_drafts": include_drafts}`,
        lineByLine: [
          { lines: '10-11', text: 'Integer defaults for pagination.' },
          { lines: '12', text: 'Only two allowed values; default "newest".' },
          { lines: '13', text: 'Boolean flag, off by default.' },
          { lines: '15', text: 'Echo back the effective values so you can see the defaults applied.' },
        ],
        executionSteps: [
          'GET /articles → nothing sent → every default applied.',
          'GET /articles?page=3&sort=oldest → two values overridden, the rest default.',
          'GET /articles?sort=random → not an allowed literal → 422.',
        ],
        run: 'fastapi dev main.py',
        request: 'GET /articles\nGET /articles?page=3&sort=oldest\nGET /articles?include_drafts=1\nGET /articles?sort=random',
        output: `GET /articles -> 200 {"page":1,"page_size":20,"sort":"newest","include_drafts":false}
GET /articles?page=3&sort=oldest -> 200 {"page":3,"page_size":20,"sort":"oldest","include_drafts":false}
GET /articles?include_drafts=1 -> 200 {"page":1,"page_size":20,"sort":"newest","include_drafts":true}
GET /articles?sort=random -> 422 {"detail":[{"type":"literal_error","loc":["query","sort"],"msg":"Input should be 'newest' or 'oldest'","input":"random","ctx":{"expected":"'newest' or 'oldest'"}}]}`,
        outputNote: 'Real output (FastAPI 0.165 TestClient).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Putting the default inside `Query()` when using Annotated.',
        why: 'FastAPI raises an AssertionError at startup.',
        fix: 'Default after `=`: `Annotated[int, Query(ge=1)] = 1`.',
      },
      {
        mistake: 'A default that does not match the type (`page: int = "1"`).',
        why: 'Defaults are not validated by default; your code receives a str.',
        fix: 'Use a value of the declared type.',
      },
      {
        mistake: 'Defaults that are expensive or unbounded (`page_size: int = 100000`).',
        why: 'Clients who forget the parameter overload your server.',
        fix: 'Small defaults plus a maximum (`le=100`).',
      },
    ],
    bestPractices: [
      'Choose defaults that give the most common, cheapest result.',
      'Use Literal/Enum for fixed choices.',
      'Document defaults — FastAPI does it automatically in /docs.',
    ],
    realWorld:
      'A news app calls `GET /articles` on launch with no parameters and receives the 20 newest published articles — the defaults were chosen to match the home screen exactly.',
    quiz: [
      {
        question: 'What makes a query parameter optional?',
        options: ['A default value', 'The word Optional in the docstring', 'Being an int', 'Being last'],
        answer: 0,
        explanation: 'Default → optional.',
      },
      {
        question: 'Correct way to combine Annotated and a default?',
        options: ['Annotated[int, Query(default=1)]', 'Annotated[int, Query()] = 1', 'Query(int) = 1', 'int = Annotated(1)'],
        answer: 1,
        explanation: 'Defaults go after = when using Annotated.',
      },
      {
        question: '`sort: Literal["newest","oldest"] = "newest"` with `?sort=popular` gives…',
        options: ['"newest"', '"popular"', '422', '404'],
        answer: 2,
        explanation: 'Only the listed literals are valid.',
      },
    ],
  },
  {
    id: 'optional-parameters',
    moduleId: 'm05',
    groupId: 'm05-params',
    title: 'Optional Parameters',
    summary: '`x: str | None = None` means “may be missing”; the `= None` default is what makes it optional, not the `| None`.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 10,
    prerequisites: ['parameter-default-values', 'python-optional-union'],
    related: ['parameter-default-values', 'query-parameters', 'patch-requests'],
    keywords: ['optional', 'None', 'str | None', 'Optional[str]', 'nullable'],
    learningObjectives: [
      'Declare optional parameters with `| None = None`',
      'Distinguish “optional” (has a default) from “nullable” (accepts None)',
      'Handle the None case in code',
    ],
    what:
      'An **optional parameter** is one the client may leave out. The modern way to write it is `title: str | None = None`:\n- `str | None` — the value is a string **or** None (*nullable*).\n- `= None` — the default when missing (*optional*).\n\n`Optional[str]` from `typing` is the older spelling of `str | None`.',
    why:
      'Many inputs are genuinely optional: a search filter, a title, a note. Using `None` as “not provided” lets your code tell the difference between “not sent” and a real value like `""` or `0`.',
    how:
      '- FastAPI decides *required vs optional* **only** from whether a default exists.\n- The type `str | None` only says None is an acceptable value.\n- So `nickname: str | None` (no default) is still **required** — a common trap.\n- In your function, check `if title is not None:` (or `if title:` when empty strings should also be ignored).',
    when:
      'Optional filters and extras in query parameters; optional fields in request bodies (Pydantic models follow the same rule).',
    where:
      '`GET /greet?name=Asha&title=Dr.`, optional `description` fields in create models, every field in PATCH models.',
    analogy:
      'A form field marked “(optional)” — you can leave it blank, and the office records “not provided” rather than inventing a value.',
    explanation: [
      {
        heading: 'Required vs optional vs nullable',
        body: '- `name: str` → required, not nullable.\n- `title: str | None = None` → optional; missing = None.\n- `nickname: str | None` → **required**, but its type allows None (rarely useful for query params).\n- `limit: int = 10` → optional, not nullable (default 10).',
      },
    ],
    syntax: 'def handler(required: str, optional: str | None = None): ...',
    examples: [
      {
        id: 'optional-greet',
        title: 'Optional title, and the “| None without default” trap',
        language: 'python',
        filename: 'main.py',
        code: `from fastapi import FastAPI

app = FastAPI()


@app.get("/greet")
def greet(name: str, title: str | None = None):
    # name: required    title: optional (may be missing -> None)
    if title:
        return {"message": f"Hello, {title} {name}"}
    return {"message": f"Hello, {name}"}


@app.get("/trap")
def trap(nickname: str | None):  # "| None" but NO default -> still REQUIRED!
    return {"nickname": nickname}`,
        lineByLine: [
          { lines: '7', text: '`name` required (no default); `title` optional (default None).' },
          { lines: '9-11', text: 'Handle both cases.' },
          { lines: '15', text: 'Looks optional, but without `= None` FastAPI treats it as required.' },
        ],
        executionSteps: [
          'GET /greet?name=Asha → title=None → plain greeting.',
          'GET /greet?title=Dr. → name missing → 422.',
          'GET /trap → nickname missing → 422, despite `| None`.',
        ],
        run: 'fastapi dev main.py',
        request: 'GET /greet?name=Asha\nGET /greet?name=Asha&title=Dr.\nGET /greet?title=Dr.\nGET /trap\nGET /trap?nickname=ash',
        output: `GET /greet?name=Asha -> 200 {"message":"Hello, Asha"}
GET /greet?name=Asha&title=Dr. -> 200 {"message":"Hello, Dr. Asha"}
GET /greet?title=Dr. -> 422 {"detail":[{"type":"missing","loc":["query","name"],"msg":"Field required","input":null}]}
GET /trap -> 422 {"detail":[{"type":"missing","loc":["query","nickname"],"msg":"Field required","input":null}]}
GET /trap?nickname=ash -> 200 {"nickname":"ash"}`,
        outputNote: 'Real output (FastAPI 0.165 TestClient).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Writing `x: str | None` and expecting it to be optional.',
        why: 'Optionality comes from the default only.',
        fix: 'Add `= None`.',
      },
      {
        mistake: 'Using `if limit:` for an optional number.',
        why: '`0` is falsy and would be treated like “not sent”.',
        fix: 'Use `if limit is not None:`.',
      },
    ],
    bestPractices: [
      'Write `X | None = None` (Python 3.10+) instead of `Optional[X] = None`.',
      'Use `None` as “not provided”, not magic values like -1 or "".',
    ],
    realWorld:
      'A flight search API has `GET /flights?from=DEL&to=BOM&date=2026-12-20&return_date=...`; `return_date: date | None = None` turns the same endpoint into one-way or round-trip search.',
    quiz: [
      {
        question: 'Is `nickname: str | None` (no default) optional?',
        options: ['Yes', 'No — it is required but may be None', 'Only in GET', 'Only in bodies'],
        answer: 1,
        explanation: 'Required-ness depends on the default.',
      },
      {
        question: 'Modern equivalent of `Optional[int] = None`?',
        options: ['int = None', 'int | None = None', 'int?', 'None | int'],
        answer: 1,
        explanation: '`X | None` is the Python 3.10+ union syntax.',
      },
      {
        question: 'Safest check for an optional int that may legitimately be 0?',
        options: ['if x:', 'if x is not None:', 'if x != "":', 'if bool(x):'],
        answer: 1,
        explanation: '0 is falsy.',
      },
    ],
  },
  {
    id: 'parameter-validation',
    moduleId: 'm05',
    groupId: 'm05-params',
    title: 'Parameter Validation with Query() and Path()',
    summary: 'Add rules — min/max length, numeric ranges, regex patterns, lists, descriptions — with Annotated[type, Query(...)] and Path(...).',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 20,
    prerequisites: ['query-parameters', 'path-parameters', 'parameter-default-values'],
    related: ['fastapi-type-validation', 'pydantic-field', 'validation-errors', 'optional-parameters'],
    keywords: ['Query', 'Path', 'Annotated', 'ge', 'le', 'gt', 'min_length', 'max_length', 'pattern', 'alias'],
    learningObjectives: [
      'Use `Annotated` with `Query()` and `Path()` to add constraints',
      'Apply numeric (gt, ge, lt, le) and string (min_length, max_length, pattern) rules',
      'Receive a list of values from the query string',
    ],
    what:
      'Type hints check the **type**; `Query()` and `Path()` add **rules** on top. You attach them with `Annotated`:\n\n```python\nsize: Annotated[int, Query(ge=1, le=100)] = 10\n```\n\nReads as: “`size` is an int, it comes from the query string, it must be between 1 and 100, default 10.”',
    why:
      'An `int` can still be -5 or 10 000 000. Real APIs need limits: positive ids, bounded page sizes, search terms of sensible length, language codes from a known set. Declaring them means FastAPI rejects bad input with a precise 422 — and documents the rules in /docs.',
    how:
      'Common options (same names as Pydantic `Field`):\n- Numbers: `gt` (>), `ge` (≥), `lt` (<), `le` (≤), `multiple_of`.\n- Strings: `min_length`, `max_length`, `pattern` (regular expression).\n- Docs: `title`, `description`, `examples`, `deprecated=True`.\n- Naming: `alias="item-query"` when the URL key is not a valid Python name.\n- Lists: `tags: Annotated[list[str], Query()] = []` reads `?tags=a&tags=b`.\n\n`Path()` works the same for path parameters (they are always required, so no default).',
    when:
      'Any parameter with real-world limits — which is most of them. Always bound pagination parameters.',
    whenNot:
      'For complex cross-field rules (“end date after start date”) use a Pydantic model validator or a dependency instead (Modules 6 and 8).',
    where:
      'Pagination (`ge=1, le=100`), ids (`Path(gt=0)`), search boxes (`min_length=3`), codes (`pattern="^[A-Z]{3}$"` for currency).',
    analogy:
      'A nightclub bouncer with a checklist: not just “is this a person?” (type) but “over 18? on the list? dress code?” (constraints).',
    explanation: [
      {
        heading: 'Why Annotated?',
        body: 'The older style `size: int = Query(10, le=100)` still works, but `Annotated[int, Query(le=100)] = 10` is recommended: the default is a normal Python default, the function can still be called normally in tests, and the same annotation can be reused (e.g. `PageSize = Annotated[int, Query(ge=1, le=100)]`).',
      },
      {
        heading: 'Lists need an explicit Query()',
        body: 'Without `Query()`, a `list[str]` parameter is interpreted as a **JSON body**. Verified: `def x(tags: list[str] = [])` on a GET ignores `?tags=a&tags=b` and returns `[]`, and the docs show a request body.',
      },
      {
        heading: 'Rules show up in the docs',
        body: 'From the example below, the OpenAPI schema contains `"exclusiveMinimum": 0` for `user_id`, `"minimum": 1, "maximum": 100` for `size`, `"pattern": "^(en|fr|de)$"` for `lang` and `"type": "array"` for `tags`.',
      },
    ],
    syntax: 'from typing import Annotated\nfrom fastapi import Path, Query\n\ndef handler(\n    item_id: Annotated[int, Path(gt=0)],\n    q: Annotated[str | None, Query(min_length=3, max_length=50)] = None,\n    size: Annotated[int, Query(ge=1, le=100)] = 10,\n): ...',
    examples: [
      {
        id: 'validation-user-posts',
        title: 'Constraints on path and query parameters',
        language: 'python',
        filename: 'main.py',
        code: `from typing import Annotated

from fastapi import FastAPI, Path, Query

app = FastAPI()


@app.get("/users/{user_id}/posts")
def list_user_posts(
    user_id: Annotated[int, Path(gt=0, description="ID of the user")],
    q: Annotated[str | None, Query(min_length=3, max_length=50)] = None,
    page: Annotated[int, Query(ge=1)] = 1,
    size: Annotated[int, Query(ge=1, le=100)] = 10,
    lang: Annotated[str, Query(pattern="^(en|fr|de)$")] = "en",
    tags: Annotated[list[str], Query()] = [],
):
    return {"user_id": user_id, "q": q, "page": page, "size": size, "lang": lang, "tags": tags}`,
        lineByLine: [
          { lines: '10', text: 'Path parameter must be > 0; description shown in docs.' },
          { lines: '11', text: 'Optional search text, 3–50 characters when present.' },
          { lines: '12-13', text: 'Pagination: page ≥ 1, size between 1 and 100.' },
          { lines: '14', text: 'Regex: only en, fr or de.' },
          { lines: '15', text: 'Repeated query key → list (needs explicit Query()).' },
        ],
        executionSteps: [
          'FastAPI extracts each value from the path/query string.',
          'Pydantic checks type, then each constraint, collecting all errors.',
          'Any failure → 422 listing every problem; otherwise the function runs.',
        ],
        run: 'fastapi dev main.py',
        request: 'GET /users/7/posts?q=fastapi&tags=python&tags=web\nGET /users/0/posts\nGET /users/7/posts?q=ab\nGET /users/7/posts?size=500&lang=es',
        output: `GET /users/7/posts?q=fastapi&tags=python&tags=web -> 200 {"user_id":7,"q":"fastapi","page":1,"size":10,"lang":"en","tags":["python","web"]}
GET /users/0/posts -> 422 {"detail":[{"type":"greater_than","loc":["path","user_id"],"msg":"Input should be greater than 0","input":"0","ctx":{"gt":0}}]}
GET /users/7/posts?q=ab -> 422 {"detail":[{"type":"string_too_short","loc":["query","q"],"msg":"String should have at least 3 characters","input":"ab","ctx":{"min_length":3}}]}
GET /users/7/posts?size=500&lang=es -> 422 {"detail":[{"type":"less_than_equal","loc":["query","size"],"msg":"Input should be less than or equal to 100","input":"500","ctx":{"le":100}},{"type":"string_pattern_mismatch","loc":["query","lang"],"msg":"String should match pattern '^(en|fr|de)$'","input":"es","ctx":{"pattern":"^(en|fr|de)$"}}]}`,
        outputNote: 'Real output (FastAPI 0.165 TestClient).',
      },
    ],
    commonMistakes: [
      {
        mistake: '`tags: list[str] = []` without `Query()`.',
        why: 'FastAPI treats it as a body parameter.',
        fix: '`tags: Annotated[list[str], Query()] = []`.',
      },
      {
        mistake: 'Mixing styles: `Annotated[int, Query(default=1)]`.',
        why: 'Not allowed — startup AssertionError.',
        fix: 'Put the default after `=`.',
      },
      {
        mistake: 'Using `regex=` (old) instead of `pattern=`.',
        why: '`regex` was renamed in Pydantic v2-era FastAPI and is deprecated.',
        fix: 'Use `pattern=`.',
      },
    ],
    bestPractices: [
      'Bound every numeric input that controls work (page sizes, counts).',
      'Add `description` to non-obvious parameters.',
      'Create reusable aliases: `PositiveId = Annotated[int, Path(gt=0)]`.',
    ],
    realWorld:
      'A public API limits `size` to 100 with `Query(le=100)`. When a scraper requests `size=100000`, it receives a 422 instead of forcing a huge database query that would slow the site for everyone.',
    quiz: [
      {
        question: 'Which declares “page must be at least 1, default 1”?',
        options: ['page: int = Query(min=1)', 'page: Annotated[int, Query(ge=1)] = 1', 'page: Annotated[int, Query(gt=1)] = 1', 'page: int >= 1'],
        answer: 1,
        explanation: 'ge = greater than or equal.',
      },
      {
        question: 'What does `Path(gt=0)` reject?',
        options: ['Only negatives', '0 and negatives', 'Numbers above 0', 'Strings only'],
        answer: 1,
        explanation: 'gt is strictly greater than.',
      },
      {
        question: 'How do you receive `?tags=a&tags=b` as a list?',
        options: ['tags: list[str] = []', 'tags: Annotated[list[str], Query()] = []', 'tags: str', 'tags: set = Body()'],
        answer: 1,
        explanation: 'Lists need an explicit Query() to come from the query string.',
      },
    ],
    challenge: {
      title: 'Currency converter parameters',
      description: 'Create `GET /convert` with `amount: float` (> 0, required) and `currency: str` (exactly three uppercase letters, default "USD").',
      hints: ['Use Query(gt=0) with no default for amount.', 'Pattern for three capitals: ^[A-Z]{3}$'],
      solution: `from typing import Annotated

from fastapi import FastAPI, Query

app = FastAPI()


@app.get("/convert")
def convert(
    amount: Annotated[float, Query(gt=0)],
    currency: Annotated[str, Query(pattern="^[A-Z]{3}$")] = "USD",
):
    return {"amount": amount, "currency": currency}`,
    },
  },
  {
    id: 'request-body',
    moduleId: 'm05',
    groupId: 'm05-params',
    title: 'Request Bodies',
    summary: 'Declare a Pydantic model parameter and FastAPI reads, validates and documents the JSON body for you — including nested objects.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 18,
    prerequisites: ['request-body-concept', 'post-requests', 'pydantic-role'],
    related: ['pydantic-basemodel', 'multiple-parameters', 'pydantic-nested-models', 'form-data'],
    keywords: ['request body', 'json body', 'BaseModel', 'nested model', 'Body'],
    learningObjectives: [
      'Receive a JSON body as a Pydantic model',
      'Use optional fields, lists and nested models in a body',
      'Read body validation errors (loc starts with "body")',
    ],
    what:
      'The **request body** is the data a client sends *inside* the request (after the headers), usually as JSON. In FastAPI you describe its shape with a **Pydantic model** and declare a function parameter of that type:\n\n```python\ndef create_customer(customer: Customer): ...\n```\n\nFastAPI then reads the JSON, validates it, and gives you a `Customer` object with attribute access (`customer.address.city`).',
    why:
      'Bodies carry structured, possibly large data — a whole customer, an order with line items, ML features. A model gives you validation, conversion, editor autocompletion and docs in one definition.',
    how:
      '1. The client sends `Content-Type: application/json` and a JSON body.\n2. FastAPI sees a parameter typed as a `BaseModel` subclass → it is the **body**.\n3. The JSON is parsed and validated field by field (nested models are validated recursively).\n4. Errors → 422 with `loc` like `["body", "address", "zip_code"]`.\n5. Success → your function gets a model instance. Use `.model_dump()` to turn it into a dict.',
    when:
      'POST, PUT and PATCH endpoints that receive structured data.',
    whenNot:
      'GET requests (bodies are not reliably supported); HTML form submissions (`Form()`); file uploads (`UploadFile`).',
    where:
      'Sign-up data, orders, settings, prediction inputs in ML APIs (`POST /predict` with features).',
    analogy:
      'The query string is a sticky note on the envelope; the body is the full letter inside it.',
    explanation: [
      {
        heading: 'Field rules inside models',
        body: '- `name: str` → required.\n- `age: int | None = None` → optional.\n- `tags: list[str] = []` → optional list (Pydantic copies mutable defaults safely).\n- `name: str = Field(min_length=1)` → constraints, like Query/Path.\n- `address: Address` → a nested object validated by another model.',
      },
      {
        heading: 'Wrong content type',
        body: 'Sending `name=Asha` as `text/plain` gives 422 `model_attributes_type` — “Input should be a valid dictionary or object to extract fields from”. JSON bodies must be JSON objects.',
      },
      {
        heading: 'Embedding a single model',
        body: '`item: Annotated[Item, Body(embed=True)]` expects `{"item": {...}}` instead of the bare object — useful when you want a key around the data or plan to add more body parts later.',
      },
    ],
    syntax: 'class Model(BaseModel):\n    field: type\n\n@app.post("/path")\ndef handler(data: Model):\n    data.field  # validated',
    examples: [
      {
        id: 'body-customer',
        title: 'A body with optional fields, a list and a nested model',
        language: 'python',
        filename: 'main.py',
        code: `from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI()


class Address(BaseModel):
    city: str
    zip_code: str


class Customer(BaseModel):
    name: str = Field(min_length=1)
    email: str
    age: int | None = None
    tags: list[str] = []
    address: Address  # nested model


@app.post("/customers", status_code=201)
def create_customer(customer: Customer):
    print(type(customer).__name__, customer.address.city)
    return {"saved": customer}`,
        lineByLine: [
          { lines: '7-9', text: 'A small model reused inside another.' },
          { lines: '12-17', text: 'Required, constrained, optional, list and nested fields.' },
          { lines: '21', text: 'Model-typed parameter → JSON body.' },
          { lines: '22', text: 'Attribute access on validated, nested data (prints "Customer Pune" in the server log).' },
          { lines: '23', text: 'Returning a model inside a dict — FastAPI serialises it.' },
        ],
        executionSteps: [
          'JSON is parsed; Customer validation runs, including Address.',
          'Defaults fill age (None) and tags ([]).',
          'Two problems in the second request are reported together.',
        ],
        run: 'fastapi dev main.py',
        request: `POST /customers  {"name": "Asha", "email": "asha@example.com", "address": {"city": "Pune", "zip_code": "411001"}}
POST /customers  {"name": "", "email": "asha@example.com", "address": {"city": "Pune"}}`,
        output: `201 {"saved":{"name":"Asha","email":"asha@example.com","age":null,"tags":[],"address":{"city":"Pune","zip_code":"411001"}}}
422 {"detail":[{"type":"string_too_short","loc":["body","name"],"msg":"String should have at least 1 character","input":"","ctx":{"min_length":1}},{"type":"missing","loc":["body","address","zip_code"],"msg":"Field required","input":{"city":"Pune"}}]}`,
        outputNote: 'Real output (FastAPI 0.165 / Pydantic 2.14 TestClient).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Typing the body as `dict`.',
        why: 'No validation, no docs, no autocompletion.',
        fix: 'Define a Pydantic model.',
      },
      {
        mistake: 'Sending form-encoded or plain-text data to a JSON endpoint.',
        why: 'FastAPI expects a JSON object → 422.',
        fix: 'Send `Content-Type: application/json` with a JSON body.',
      },
      {
        mistake: 'Using `email: str` for emails in production.',
        why: 'Any string passes.',
        fix: '`EmailStr` from pydantic (needs email-validator, included in fastapi[standard]) — Module 6.',
      },
    ],
    bestPractices: [
      'One model per purpose (Create, Update, Out).',
      'Use nested models instead of deeply nested dicts.',
      'Add `Field` constraints and examples for docs.',
    ],
    realWorld:
      'A checkout endpoint `POST /orders` receives `{"items": [{"sku": "...", "qty": 2}], "shipping_address": {...}, "coupon": null}`. Nested models validate every line item and the address before any payment is attempted.',
    quiz: [
      {
        question: 'How does FastAPI know a parameter is the request body?',
        options: ['Its name is "body"', 'Its type is a Pydantic model', 'It is the last parameter', 'The method is POST'],
        answer: 1,
        explanation: 'Pydantic-model-typed parameters are read from the body.',
      },
      {
        question: 'What is `loc` for a missing nested `zip_code`?',
        options: ['["zip_code"]', '["body", "address", "zip_code"]', '["query", "zip_code"]', '["address"]'],
        answer: 1,
        explanation: 'The location path walks into nested objects.',
      },
      {
        question: 'Which converts a model to a dict?',
        options: ['.dict_()', '.model_dump()', 'dict.parse()', '.to_json()'],
        answer: 1,
        explanation: 'Pydantic v2 uses model_dump().',
      },
    ],
  },
  {
    id: 'multiple-parameters',
    moduleId: 'm05',
    groupId: 'm05-params',
    title: 'Multiple Parameters (Path + Query + Body)',
    summary: 'Mix path, query and body parameters in one endpoint — FastAPI decides the source of each from the path, the type and explicit markers.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 18,
    prerequisites: ['path-parameters', 'query-parameters', 'request-body'],
    related: ['parameter-validation', 'fastapi-headers', 'fastapi-cookies', 'form-data'],
    keywords: ['multiple parameters', 'path query body', 'Body()', 'embed', 'parameter source'],
    learningObjectives: [
      'Apply FastAPI’s three rules to tell path, query and body parameters apart',
      'Accept two body models in one request',
      'Force a single value into the body with Body()',
    ],
    what:
      'One endpoint can receive data from several places at once. FastAPI decides where each parameter comes from using simple rules:\n1. **Declared in the path** (`{item_id}`) → **path** parameter.\n2. **Simple type** (`int`, `float`, `str`, `bool`, …) not in the path → **query** parameter.\n3. **Pydantic model** type → **request body**.\n\nExplicit markers override the rules: `Path()`, `Query()`, `Body()`, `Header()`, `Cookie()`, `Form()`, `File()`.',
    why:
      'Real endpoints need context from several places: *which* resource (path), *how* to process it (query), *what* the new data is (body). Automatic detection means no manual parsing code.',
    how:
      '- Parameter **order in the function does not matter** — names and types do.\n- **One** body model → the JSON body *is* that object.\n- **Two or more** body parameters → FastAPI expects a JSON object with one key per parameter name: `{"item": {...}, "user": {...}}`.\n- `Annotated[int, Body()]` puts a single value in the body (it would otherwise be a query parameter).\n- The docs show path/query under “Parameters” and body parameters under “Request body”.',
    when:
      'Update endpoints (`PUT /stores/{store_id}/items/{item_id}?notify=true` with a body), searches with options, any endpoint needing context plus payload.',
    where:
      'Nested resources in REST APIs; ML endpoints like `POST /models/{name}/predict?explain=true` with features in the body.',
    analogy:
      'Sending a parcel: the address on the outside (path), delivery options ticked on the label (query), and the contents inside the box (body).',
    explanation: [
      {
        heading: 'Decision table',
        body: '- `store_id: int` and `{store_id}` in path → path.\n- `notify: bool = False` → query.\n- `item: Item` (BaseModel) → body.\n- `importance: Annotated[int, Body()]` → body (forced).\n- `user_agent: Annotated[str | None, Header()] = None` → header.\n- `session: Annotated[str | None, Cookie()] = None` → cookie.',
      },
      {
        heading: 'Body and forms/files do not mix',
        body: 'A request has one body with one content type. You cannot receive a JSON body together with `Form()`/`File()` parameters — forms and files use `multipart/form-data` or `application/x-www-form-urlencoded`.',
      },
    ],
    syntax: '@app.put("/stores/{store_id}/items/{item_id}")\ndef update(store_id: int, item_id: int, item: Item, notify: bool = False): ...',
    examples: [
      {
        id: 'multi-params-update',
        title: 'Path + query + two body models + a forced body value',
        language: 'python',
        filename: 'main.py',
        code: `from typing import Annotated

from fastapi import Body, FastAPI
from pydantic import BaseModel

app = FastAPI()


class Item(BaseModel):
    name: str
    price: float


class User(BaseModel):
    username: str


@app.put("/stores/{store_id}/items/{item_id}")
def update_item(
    store_id: int,                       # in the path        -> path parameter
    item_id: int,                        # in the path        -> path parameter
    item: Item,                          # Pydantic model     -> request body
    user: User,                          # 2nd model          -> body, embedded by name
    importance: Annotated[int, Body()],  # Body() forces a single value into the body
    notify: bool = False,                # simple type, not in path -> query parameter
):
    return {
        "store_id": store_id, "item_id": item_id, "notify": notify,
        "item": item, "user": user, "importance": importance,
    }`,
        lineByLine: [
          { lines: '20-21', text: 'Names in the path → path parameters.' },
          { lines: '22-23', text: 'Two models → the body must contain keys "item" and "user".' },
          { lines: '24', text: 'Without Body() this int would be a query parameter.' },
          { lines: '25', text: 'Simple type with default → optional query parameter.' },
        ],
        executionSteps: [
          'Path /stores/3/items/42 → store_id=3, item_id=42.',
          'Query ?notify=true → notify=True.',
          'Body is split by key: item → Item, user → User, importance → int.',
          'If the client sends just the bare Item JSON, all three body keys are missing → 422.',
        ],
        run: 'fastapi dev main.py',
        request: `PUT /stores/3/items/42?notify=true
Content-Type: application/json

{"item": {"name": "Pen", "price": 1.5}, "user": {"username": "asha"}, "importance": 5}`,
        output: `200 {"store_id":3,"item_id":42,"notify":true,"item":{"name":"Pen","price":1.5},"user":{"username":"asha"},"importance":5}

PUT /stores/3/items/42 with body {"name": "Pen", "price": 1.5}
422 {"detail":[{"type":"missing","loc":["body","item"],"msg":"Field required","input":null},{"type":"missing","loc":["body","user"],"msg":"Field required","input":null},{"type":"missing","loc":["body","importance"],"msg":"Field required","input":null}]}

OpenAPI parameters: [('store_id', 'path'), ('item_id', 'path'), ('notify', 'query')]`,
        outputNote: 'Real output (FastAPI 0.165 TestClient).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Sending the bare object when the endpoint has two body parameters.',
        why: 'With several body params, FastAPI expects one key per parameter name.',
        fix: 'Wrap: `{"item": {...}, "user": {...}}` — or use a single combined model.',
      },
      {
        mistake: 'Expecting a lone `int` parameter to come from the body.',
        why: 'Simple types default to query parameters.',
        fix: 'Use `Annotated[int, Body()]`.',
      },
      {
        mistake: 'Path placeholder name differs from the argument name.',
        why: 'The argument becomes a required query parameter instead.',
        fix: 'Same name in `{}` and in the function.',
      },
    ],
    bestPractices: [
      'Prefer one body model per endpoint; combine related data into it.',
      'Keep identifiers in the path, options in the query, payload in the body.',
      'Check /docs to confirm FastAPI interpreted each parameter as you intended.',
    ],
    realWorld:
      'An ML platform exposes `POST /models/{model_name}/predict?explain=true` with a JSON body of features. `model_name` picks the model, `explain` toggles SHAP explanations, and the body is validated against the model’s input schema.',
    quiz: [
      {
        question: 'Function `f(item_id: int, q: str | None = None, item: Item)` on `/items/{item_id}`: where does `q` come from?',
        options: ['Path', 'Query', 'Body', 'Header'],
        answer: 1,
        explanation: 'Simple type, not in path → query.',
      },
      {
        question: 'Two model parameters `item: Item, user: User` — what body shape is expected?',
        options: ['The Item fields at top level', '{"item": {...}, "user": {...}}', 'Two separate requests', 'A list [item, user]'],
        answer: 1,
        explanation: 'Each body parameter becomes a key.',
      },
      {
        question: 'Does the order of parameters in the function signature change their source?',
        options: ['Yes', 'No — names, types and markers decide', 'Only for Body', 'Only in GET'],
        answer: 1,
        explanation: 'Order is irrelevant to source detection.',
      },
    ],
  },
];
