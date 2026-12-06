/**
 * EXEMPLAR — the reference for depth, tone and structure.
 * This file is NOT loaded by the registry (files starting with "_" are ignored).
 * The m05 author may copy it into src/data/topics/m05/ as the real "path-parameters" topic.
 */
import type { Topic } from '../../types/content';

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
];
