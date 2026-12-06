import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: 'what-is-fastapi',
    moduleId: 'm03',
    groupId: 'm03-intro',
    title: 'What is FastAPI?',
    summary: 'A modern Python web framework that turns type-hinted functions into a validated, documented HTTP API.',
    kind: 'tool',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['what-is-an-api', 'what-is-http', 'python-functions', 'python-type-hints'],
    related: ['why-fastapi', 'how-fastapi-works', 'fastapi-features', 'first-endpoint'],
    keywords: ['fastapi', 'web framework', 'python api', 'rest api framework', 'tiangolo'],
    learningObjectives: [
      'Define FastAPI and the term "web framework" in plain words',
      'Read a tiny FastAPI app and say what each part does',
      'Explain how type hints give you validation and docs for free',
      'Name the two libraries FastAPI is built on (Starlette and Pydantic)',
    ],
    what:
      '**FastAPI** is a Python *web framework* for building APIs. A *framework* is a library that gives your program a ready-made structure: you write small functions, and the framework does the repetitive work around them (reading HTTP requests, checking data, writing HTTP responses).\n\nWith FastAPI you write a normal Python function, put a *decorator* such as `@app.get("/hello")` on top, and add type hints to its parameters. FastAPI then:\n- calls your function when a matching HTTP request arrives,\n- converts and **validates** the incoming data using your type hints,\n- converts your return value to **JSON**,\n- generates **interactive documentation** at `/docs`.\n\nIt was created by Sebastián Ramírez (first released in 2018) and is open source (MIT licence).',
    why:
      'Building an API by hand means writing the same code again and again: parse the URL, read the body, check every field, turn errors into proper HTTP responses, convert results to JSON, and keep the documentation in sync. That code is boring, easy to get wrong, and grows with every endpoint.\n\nFastAPI removes most of it. The *type hints* you already write in modern Python become the single source of truth for validation, conversion and documentation — so they can never drift apart.',
    how:
      '1. You create an app object: `app = FastAPI()`.\n2. You register functions with decorators like `@app.get(...)` or `@app.post(...)`. Each one is a *path operation* (an endpoint).\n3. A server program called **Uvicorn** receives HTTP requests from the network and hands them to your app using a standard called **ASGI**.\n4. FastAPI (built on **Starlette**) finds the function whose path and method match.\n5. It uses **Pydantic** to convert and validate the path, query and body data according to your type hints. Bad data → automatic `422` error.\n6. Your function runs; its return value is converted to JSON and sent back.',
    when:
      '- You are building a **JSON API** for a web/mobile frontend or for other services.\n- You are serving a **machine-learning model** behind an HTTP endpoint.\n- You want automatic validation and documentation with little code.\n- You need good performance for I/O-heavy work (many database or network calls) through `async`.',
    whenNot:
      '- You need a full website with server-rendered pages, an admin panel and a built-in ORM out of the box → **Django** is usually faster to deliver.\n- A tiny script or internal tool where a 10-line Flask app is already working fine — rewriting gives little benefit.\n- Heavy CPU work (video encoding, model training) — no web framework makes that faster; use background workers.',
    where:
      'Microsoft, Uber and Netflix have publicly described using FastAPI for internal services. It is very common for ML model serving, internal microservices, backends for React/Vue/mobile apps and AI applications (LLM tools, RAG backends).',
    analogy:
      'FastAPI is like a well-trained restaurant waiter. You (the chef) only cook. The waiter takes orders (requests), checks they are valid ("we have no table 99"), delivers your dish in the right format (JSON), and keeps the menu (documentation) up to date automatically.',
    explanation: [
      {
        heading: 'Key words in one place',
        body: '- **Web framework** — a library that handles HTTP plumbing so you write only business logic.\n- **API** — a set of URLs other programs call to get or change data.\n- **Endpoint / path operation** — one URL + HTTP method handled by one function, e.g. `GET /hello/{name}`.\n- **Type hint** — a note like `name: str` that says what type a value should be.\n- **Validation** — checking that incoming data has the right shape and type.\n- **Serialization** — turning Python objects into JSON text for the response.',
      },
      {
        heading: 'What FastAPI is built from',
        body: 'FastAPI is a thin, smart layer on top of two libraries:\n- **Starlette** — the web toolkit: routing, requests, responses, middleware, WebSockets.\n- **Pydantic** — the data library: validation, conversion, JSON Schema.\n\nIt runs on an **ASGI server** such as **Uvicorn**. You will study each piece in this module.',
      },
      {
        heading: 'Is FastAPI "fast"?',
        body: 'The name refers to two things: **fast to run** (it sits on an async, ASGI-based stack and a Rust-powered validator) and **fast to code** (less boilerplate). Real-world speed depends mostly on your database and code — see the High-Performance Architecture topic for an honest look.',
      },
    ],
    syntax: 'from fastapi import FastAPI\n\napp = FastAPI()\n\n@app.get("/path/{param}")\ndef handler(param: <type>, option: <type> = <default>):\n    return {...}  # becomes JSON',
    examples: [
      {
        id: 'what-is-fastapi-hello',
        title: 'A complete FastAPI app in 10 lines',
        language: 'python',
        filename: 'main.py',
        description: 'One endpoint with a path parameter (`name`) and an optional query parameter (`excited`). Notice there is no manual parsing or validation code.',
        code: `from fastapi import FastAPI

app = FastAPI()


@app.get("/hello/{name}")
def say_hello(name: str, excited: bool = False):
    message = f"Hello, {name}"
    if excited:
        message += "!"
    return {"message": message}`,
        lineByLine: [
          { lines: '1', text: 'Import the FastAPI class.' },
          { lines: '3', text: 'Create the application object. The server will look for this variable.' },
          { lines: '6', text: 'Register the function for HTTP GET requests to `/hello/<something>`. `{name}` is a path parameter.' },
          { lines: '7', text: '`name: str` comes from the path. `excited: bool = False` is not in the path, so FastAPI reads it from the query string (`?excited=true`) and converts it to a real boolean.' },
          { lines: '8-10', text: 'Ordinary Python — your business logic.' },
          { lines: '11', text: 'Return a dict; FastAPI turns it into a JSON response with status 200.' },
        ],
        executionSteps: [
          'Uvicorn receives `GET /hello/Asha?excited=true` and passes it to the FastAPI app.',
          'The router matches `/hello/{name}` and extracts `name="Asha"`.',
          'FastAPI reads `excited` from the query string and converts `"true"` to `True` (validation).',
          '`say_hello(name="Asha", excited=True)` runs and returns a dict.',
          'FastAPI serialises the dict to JSON and sends status 200.',
        ],
        run: 'fastapi dev main.py',
        request: 'GET /hello/Asha\nGET /hello/Asha?excited=true\nGET /hello/Asha?excited=maybe',
        output: `GET /hello/Asha                → 200 {"message":"Hello, Asha"}
GET /hello/Asha?excited=true   → 200 {"message":"Hello, Asha!"}
GET /hello/Asha?excited=maybe  → 422 {"detail":[{"type":"bool_parsing","loc":["query","excited"],"msg":"Input should be a valid boolean, unable to interpret input","input":"maybe"}]}`,
        outputNote: 'Real responses captured with FastAPI 0.165 TestClient.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Thinking FastAPI is a server you run by itself.',
        why: 'FastAPI is a framework (a library). Something must listen on a network port and speak HTTP — that is the ASGI server (Uvicorn).',
        fix: 'Run apps with `fastapi dev main.py` or `uvicorn main:app` — both start Uvicorn for you.',
      },
      {
        mistake: 'Skipping type hints ("they are optional in Python").',
        why: 'In FastAPI the type hints drive validation, conversion and docs. Without them every value is an unchecked string.',
        fix: 'Annotate every parameter and, ideally, the return type.',
      },
      {
        mistake: 'Expecting FastAPI to build HTML pages, an admin panel and a database layer for you.',
        why: 'FastAPI focuses on APIs. Databases, auth and templates are added with separate libraries.',
        fix: 'Pick the libraries you need (SQLAlchemy, Jinja2, …) or use Django if you want everything bundled.',
      },
    ],
    bestPractices: [
      'Think of every function as one clear endpoint: one URL + one method + one job.',
      'Let type hints describe your data instead of writing manual `if` checks.',
      'Open `/docs` early and often — it shows exactly what clients will see.',
    ],
    realWorld:
      'A startup builds a mobile app for booking fitness classes. The backend team writes a FastAPI service with endpoints such as `GET /classes`, `POST /bookings` and `DELETE /bookings/{id}`. The mobile developers read the always-up-to-date `/docs` page instead of waiting for hand-written documentation.',
    quiz: [
      {
        question: 'What is FastAPI?',
        options: ['A database', 'A Python web framework for building APIs', 'A web server like Nginx', 'A JavaScript library'],
        answer: 1,
        explanation: 'FastAPI is a framework: it structures your code and handles HTTP details. A server (Uvicorn) runs it.',
      },
      {
        question: 'In `def say_hello(name: str, excited: bool = False)` on route `/hello/{name}`, where does `excited` come from?',
        options: ['The path', 'The query string', 'The request body', 'A cookie'],
        answer: 1,
        explanation: 'Simple-typed parameters that are not in the path are read from the query string, e.g. `?excited=true`.',
      },
      {
        question: 'Which two libraries is FastAPI built on?',
        options: ['Flask and SQLAlchemy', 'Django and Celery', 'Starlette and Pydantic', 'Requests and NumPy'],
        answer: 2,
        explanation: 'Starlette provides the web layer (routing, requests, responses); Pydantic provides data validation.',
      },
    ],
  },
  {
    id: 'why-fastapi',
    moduleId: 'm03',
    groupId: 'm03-intro',
    title: 'Why FastAPI? (and Why Choose It over Flask)',
    summary: 'The concrete benefits — validation, docs, async, editor support — and the specific reasons teams move from Flask to FastAPI.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['what-is-fastapi'],
    related: ['fastapi-vs-flask', 'fastapi-features', 'automatic-docs', 'fastapi-type-validation'],
    keywords: ['benefits', 'advantages', 'flask to fastapi', 'why choose fastapi'],
    learningObjectives: [
      'List the main reasons developers choose FastAPI',
      'Compare the same endpoint written in Flask and in FastAPI',
      'Explain honestly when the benefits matter and when they do not',
    ],
    what:
      'This topic answers "Why would I pick FastAPI?" with concrete, checkable reasons — and the special case "Why choose FastAPI over Flask?", the most common comparison for Python beginners.',
    why:
      'Choosing a framework is a long-term decision: your team will live with it for years. You should know which benefits are real, which are marketing, and which matter for *your* project.',
    how:
      'The benefits all come from one idea — **declare data with type hints once, reuse it everywhere**:\n1. **Validation**: Pydantic checks requests against your types and returns clear `422` errors.\n2. **Conversion**: `"42"` in a URL becomes the integer `42`.\n3. **Documentation**: the same types produce an OpenAPI schema and interactive docs at `/docs`.\n4. **Editor support**: because parameters are typed, your editor autocompletes and type checkers catch bugs.\n5. **Async**: endpoints can be `async def`, so one process can wait on many slow database or network calls at once.',
    when:
      'FastAPI shines for JSON APIs, microservices, ML/AI model serving, and any project where request data must be validated carefully and documented for other teams.',
    whenNot:
      'The benefits are smaller when you build mostly server-rendered HTML pages, when your team is already productive in a different stack, or when your project depends heavily on a Flask/Django extension with no FastAPI equivalent.',
    where:
      'Teams commonly move internal APIs and ML-serving services from Flask to FastAPI to get validation and docs "for free", while keeping Django for content-heavy websites.',
    analogy:
      'Flask is a toolbox with a hammer and a screwdriver — flexible, but you build the checks yourself. FastAPI is a toolbox where the drawers are labelled and the screws are automatically sorted by size: you still do the job, but you make fewer mistakes.',
    explanation: [
      {
        heading: 'The main reasons, in one list',
        body: '- **Less code**: no hand-written validation for every field.\n- **Fewer bugs**: wrong data is rejected before your function runs.\n- **Docs that never go stale**: `/docs` and `/redoc` are generated from your code.\n- **Standards-based**: OpenAPI and JSON Schema, so tools can generate client code.\n- **Async support built in**: `async def` endpoints run on an event loop.\n- **Modern Python**: type hints, `Annotated`, dependency injection.\n- **Large community**: one of the most-starred Python frameworks on GitHub, with excellent official docs.',
      },
      {
        heading: 'Why choose FastAPI over Flask?',
        body: 'Flask is older (2010), minimal and very flexible. Compared to Flask, FastAPI gives you **out of the box**:\n- request validation and clear `422` error responses (Flask: manual checks or extensions such as marshmallow),\n- automatic OpenAPI + Swagger UI (Flask: extensions such as flask-smorest or apispec),\n- first-class `async` built on ASGI (Flask supports `async def` views since 2.0, but it still runs on WSGI, so each request occupies a worker while waiting),\n- dependency injection with `Depends` (Flask: globals such as `g` and `current_app`).\n\nFlask still wins on maturity, number of extensions, and simplicity for server-rendered websites. See **FastAPI vs Flask** for the full decision table.',
      },
      {
        heading: 'Honest caveats',
        body: '- "Fast" benchmarks measure tiny "hello world" endpoints. In real apps the database usually dominates response time.\n- FastAPI does not include an ORM, admin panel, or user system — you assemble these yourself.\n- Async code is powerful but easy to misuse (e.g. calling blocking code inside `async def`).',
      },
    ],
    syntax: '# Flask: validate by hand\n@app.post("/items")\ndef create():\n    data = request.get_json()\n    if not isinstance(data.get("price"), (int, float)): ...\n\n# FastAPI: declare once\n@app.post("/items")\ndef create(item: Item):  # Item is a Pydantic model\n    ...',
    examples: [
      {
        id: 'why-fastapi-flask-version',
        title: 'Flask version: validation by hand',
        language: 'python',
        filename: 'flask_app.py',
        description: 'A Flask endpoint that creates an item. Every field must be checked manually, and the error format is whatever you invent.',
        code: `from flask import Flask, jsonify, request

app = Flask(__name__)


@app.post("/items")
def create_item():
    data = request.get_json()
    # Flask does not validate for you: check every field by hand
    if not isinstance(data.get("name"), str):
        return jsonify({"error": "name must be a string"}), 400
    if not isinstance(data.get("price"), (int, float)):
        return jsonify({"error": "price must be a number"}), 400
    return jsonify({"name": data["name"], "price": data["price"]}), 201`,
        lineByLine: [
          { lines: '8', text: 'Read the raw JSON body as a dict. Nothing is checked yet.' },
          { lines: '10-13', text: 'Manual validation: one `if` per field. Add a field → add more checks. Easy to forget one.' },
          { lines: '14', text: 'Return JSON and the status code yourself.' },
        ],
        request: 'POST /items  {"name": "Pen", "price": 1.5}\nPOST /items  {"name": "Pen", "price": "cheap"}',
        output: `201 {"name":"Pen","price":1.5}
400 {"error":"price must be a number"}`,
        outputNote: 'Real output from Flask’s test client (Flask 3).',
      },
      {
        id: 'why-fastapi-fastapi-version',
        title: 'FastAPI version: declare the shape once',
        language: 'python',
        filename: 'main.py',
        description: 'The same endpoint in FastAPI. The Pydantic model `Item` is the validation, the conversion and the documentation.',
        code: `from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()


class Item(BaseModel):
    name: str
    price: float


@app.post("/items", status_code=201)
def create_item(item: Item):
    # FastAPI + Pydantic already validated the body
    return item`,
        lineByLine: [
          { lines: '7-9', text: 'Describe the expected JSON body as a class with typed fields.' },
          { lines: '12', text: '`status_code=201` sets the success status ("Created").' },
          { lines: '13', text: 'Because `item` is typed as a Pydantic model, FastAPI reads it from the JSON body and validates it before calling you.' },
          { lines: '15', text: 'Return the model; FastAPI converts it to JSON.' },
        ],
        executionSteps: [
          'A POST request with a JSON body arrives.',
          'FastAPI parses the JSON and passes it to Pydantic to build an `Item`.',
          'If `price` is not a number, FastAPI returns 422 with the exact field and reason — the function never runs.',
          'Otherwise `create_item(item=Item(...))` runs and the item is returned as JSON with status 201.',
        ],
        run: 'fastapi dev main.py',
        request: 'POST /items  {"name": "Pen", "price": 1.5}\nPOST /items  {"name": "Pen", "price": "cheap"}',
        output: `201 {"name":"Pen","price":1.5}
422 {"detail":[{"type":"float_parsing","loc":["body","price"],"msg":"Input should be a valid number, unable to parse string as a number","input":"cheap"}]}`,
        outputNote: 'Real responses captured with FastAPI 0.165 TestClient.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Choosing FastAPI only because of "fastest framework" benchmarks.',
        why: 'Benchmarks of empty endpoints say little about apps that spend most time in the database.',
        fix: 'Choose for validation, docs, typing and async I/O support; measure your own workload for speed.',
      },
      {
        mistake: 'Rewriting a stable Flask app just to "use FastAPI".',
        why: 'A rewrite costs time and introduces bugs; the benefits may be small for a finished app.',
        fix: 'Use FastAPI for new services; migrate old ones only when you need its features.',
      },
    ],
    bestPractices: [
      'List your project’s needs (HTML pages? admin? async? ML?) before choosing a framework.',
      'Lean on Pydantic models instead of manual checks — that is where most of the benefit is.',
      'Keep the generated docs public to your team; they replace much hand-written API documentation.',
    ],
    realWorld:
      'A data-science team serves a fraud-detection model. With Flask they kept a separate Word document describing the input fields, and it was always out of date. After moving to FastAPI, the Pydantic input model validates each transaction and the `/docs` page *is* the documentation the payments team reads.',
    quiz: [
      {
        question: 'In the FastAPI version, what happens when `price` is `"cheap"`?',
        options: ['The function receives the string', 'FastAPI returns 422 before the function runs', 'The server crashes', 'Flask returns 400'],
        answer: 1,
        explanation: 'Pydantic cannot convert "cheap" to a float, so FastAPI responds with 422 and a precise error, without calling your function.',
      },
      {
        question: 'Which is NOT a built-in FastAPI advantage over plain Flask?',
        options: ['Automatic OpenAPI docs', 'Request validation from type hints', 'A built-in admin panel', 'Dependency injection'],
        answer: 2,
        explanation: 'Neither FastAPI nor Flask ships an admin panel; Django does.',
      },
      {
        question: 'Where does most response time usually go in a real API?',
        options: ['Routing inside the framework', 'Waiting for databases and other services', 'JSON key sorting', 'Python imports'],
        answer: 1,
        explanation: 'I/O (database, network) dominates. That is why async I/O matters more than micro-benchmarks.',
      },
    ],
  },
];
