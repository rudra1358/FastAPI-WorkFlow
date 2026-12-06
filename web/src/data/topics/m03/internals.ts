import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: 'how-fastapi-works',
    moduleId: 'm03',
    groupId: 'm03-internals',
    title: 'How FastAPI Works Internally',
    summary: 'Follow one request from the network through Uvicorn, ASGI, Starlette routing and Pydantic validation to your function and back.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 20,
    prerequisites: ['what-is-fastapi', 'http-request', 'http-response'],
    related: ['what-is-asgi', 'uvicorn', 'starlette', 'pydantic-role', 'asgi-vs-wsgi'],
    keywords: ['internals', 'architecture', 'request lifecycle', 'under the hood'],
    learningObjectives: [
      'Name every layer a request passes through in a FastAPI app',
      'Explain the job of Uvicorn, ASGI, Starlette and Pydantic',
      'Prove that a FastAPI app is an ASGI callable by driving it manually',
    ],
    what:
      'A FastAPI application is a stack of layers. Each layer has one job:\n- **Client** — browser, mobile app, `curl`, another service.\n- **Uvicorn** — the *server*: listens on a port, speaks HTTP on the network.\n- **ASGI** — the *contract* Uvicorn uses to call your app: `await app(scope, receive, send)`.\n- **FastAPI / Starlette** — middleware, routing, request and response objects.\n- **Pydantic** — validates and converts input, serialises output.\n- **Your function** — the business logic.',
    why:
      'When something breaks (a 422 you do not understand, a server that will not start, a slow endpoint), knowing which layer is responsible tells you where to look. It also explains why FastAPI can be both small and powerful: it reuses proven libraries for each job.',
    how:
      '1. The client opens a TCP connection and sends HTTP bytes.\n2. **Uvicorn** parses the bytes into a Python dict called the **scope** (method, path, headers…).\n3. Uvicorn calls `await app(scope, receive, send)` — the **ASGI** interface.\n4. The app passes the call through **middleware** (Starlette), then the **router** finds the route matching the path and method.\n5. FastAPI collects parameters from the path, query, headers, cookies and body, and asks **Pydantic** to validate them. Failure → `422` response.\n6. FastAPI resolves **dependencies** (`Depends`), then calls your function — `async def` directly on the event loop, plain `def` in a thread pool.\n7. The return value is validated/filtered by the response model and turned into JSON.\n8. FastAPI calls `send()` twice: `http.response.start` (status + headers) and `http.response.body`.\n9. Uvicorn turns those messages back into HTTP bytes on the network.',
    when:
      'Use this mental model whenever you debug: startup errors → Uvicorn/import; 404/405 → routing; 422 → Pydantic validation; 500 → your code.',
    where:
      'The same layering appears in production: Nginx or a cloud load balancer sits in front of Uvicorn (or Gunicorn managing Uvicorn workers), which runs your FastAPI app.',
    analogy:
      'A letter’s journey: the post office (Uvicorn) receives it, puts it in a standard envelope format (ASGI), the mailroom (Starlette) routes it to the right department, the clerk (Pydantic) checks the form is filled in correctly, and the department (your function) handles it and sends a reply the same way back.',
    explanation: [
      {
        heading: 'Which layer produces which error?',
        body: '- `Could not import module "main"` → Uvicorn (wrong `module:app` string).\n- `404 Not Found` → router: no path matched.\n- `405 Method Not Allowed` → router: path matched but not the method.\n- `422 Unprocessable Content` → Pydantic validation of input.\n- `500 Internal Server Error` → an exception in your code (or response validation).',
      },
      {
        heading: 'FastAPI really is a Starlette app',
        body: '`class FastAPI(Starlette)` — FastAPI *inherits* from Starlette. Everything Starlette can do (middleware, static files, WebSockets, `Request`, `Response` classes) works in FastAPI. FastAPI adds the parts driven by type hints: parameter parsing, validation, dependency injection and OpenAPI.',
      },
      {
        heading: 'def vs async def at a glance',
        body: 'FastAPI runs `async def` endpoints directly on the event loop, and plain `def` endpoints in a worker thread pool so they do not block the loop. Module 13 covers this in depth.',
      },
    ],
    visual: {
      type: 'sequence',
      title: 'One request through the FastAPI stack',
      caption: 'GET /items/7 from the network to your function and back.',
      actors: [
        { id: 'client', label: 'Client', icon: 'Globe', color: 'sky' },
        { id: 'uvicorn', label: 'Uvicorn', icon: 'Server', color: 'amber' },
        { id: 'fastapi', label: 'FastAPI / Starlette', icon: 'Zap', color: 'emerald' },
        { id: 'pydantic', label: 'Pydantic', icon: 'ShieldCheck', color: 'violet' },
        { id: 'fn', label: 'read_item()', icon: 'Code', color: 'pink' },
      ],
      steps: [
        { from: 'client', to: 'uvicorn', label: 'GET /items/7 (HTTP bytes)', detail: 'The client sends raw HTTP text over a TCP connection to port 8000.', payload: 'GET /items/7 HTTP/1.1\nHost: localhost:8000' },
        { from: 'uvicorn', to: 'fastapi', label: 'await app(scope, receive, send)', detail: 'Uvicorn parses the bytes into an ASGI scope dict and calls the app.', payload: "{'type': 'http', 'method': 'GET', 'path': '/items/7', ...}" },
        { from: 'fastapi', to: 'fastapi', label: 'middleware + routing', detail: 'Starlette runs middleware, then the router matches /items/{item_id} for GET.' },
        { from: 'fastapi', to: 'pydantic', label: 'validate item_id="7" as int', detail: 'FastAPI asks Pydantic to convert the path value to the declared type.' },
        { from: 'pydantic', to: 'fn', label: 'read_item(item_id=7)', detail: 'Validation passed, so your function is called with real Python values.' },
        { from: 'fn', to: 'fastapi', label: "return {'item_id': 7}", detail: 'Your function returns a dict. FastAPI serialises it to JSON.' },
        { from: 'fastapi', to: 'uvicorn', label: 'send(start) + send(body)', detail: 'Two ASGI messages: status/headers, then body bytes.', payload: "{'type': 'http.response.start', 'status': 200, ...}\n{'type': 'http.response.body', 'body': b'{\"item_id\":7}'}" },
        { from: 'uvicorn', to: 'client', label: '200 OK', detail: 'Uvicorn writes the HTTP response to the network.' },
      ],
    },
    syntax: 'await app(scope, receive, send)  # how every ASGI server calls a FastAPI app',
    examples: [
      {
        id: 'drive-fastapi-manually',
        title: 'Play the role of Uvicorn: call a FastAPI app with raw ASGI',
        language: 'python',
        filename: 'drive_app.py',
        description: 'We build the ASGI `scope` dict ourselves and call the app directly — no server, no network. The printed messages are exactly what Uvicorn would receive and turn into HTTP.',
        code: `import asyncio

from fastapi import FastAPI

app = FastAPI()


@app.get("/items/{item_id}")
def read_item(item_id: int):
    return {"item_id": item_id}


async def main():
    # Play the role of Uvicorn: build the ASGI "scope" for GET /items/7
    scope = {
        "type": "http", "asgi": {"version": "3.0"}, "http_version": "1.1",
        "method": "GET", "scheme": "http", "path": "/items/7", "raw_path": b"/items/7",
        "root_path": "", "query_string": b"", "headers": [(b"host", b"localhost")],
        "client": ("127.0.0.1", 50000), "server": ("127.0.0.1", 8000),
    }

    async def receive():
        return {"type": "http.request", "body": b"", "more_body": False}

    async def send(message):
        print(message)

    await app(scope, receive, send)  # a FastAPI app IS an ASGI callable


asyncio.run(main())`,
        lineByLine: [
          { lines: '5-10', text: 'An ordinary FastAPI app with one route.' },
          { lines: '15-20', text: 'The scope: a dict describing the request. Uvicorn builds this from the HTTP bytes.' },
          { lines: '22-23', text: '`receive()` gives the app the request body (empty for GET).' },
          { lines: '25-26', text: '`send()` is how the app answers. We just print each message.' },
          { lines: '28', text: 'Call the app exactly as Uvicorn does.' },
        ],
        executionSteps: [
          'asyncio starts an event loop and runs main().',
          'The app receives the scope and routes GET /items/7 to read_item.',
          'Pydantic converts "7" to the int 7.',
          'read_item returns a dict; FastAPI serialises it.',
          'The app calls send() twice: response start, then body.',
        ],
        run: 'python drive_app.py',
        output: `{'type': 'http.response.start', 'status': 200, 'headers': [(b'content-length', b'13'), (b'content-type', b'application/json')]}
{'type': 'http.response.body', 'body': b'{"item_id":7}'}`,
        outputNote: 'Real output (FastAPI 0.165, Python 3.13).',
      },
      {
        id: 'fastapi-is-starlette',
        title: 'Inspect the app: FastAPI inherits from Starlette',
        language: 'python',
        filename: 'inspect_app.py',
        description: 'Print the class hierarchy and the routes FastAPI registers. Note the four routes you did not write — they serve the docs.',
        code: `from fastapi import FastAPI
from starlette.applications import Starlette

app = FastAPI()


@app.get("/ping")
def ping():
    return {"pong": True}


print("FastAPI is a Starlette app:", isinstance(app, Starlette))
print("Parent classes:", [cls.__name__ for cls in type(app).__mro__[:3]])
for route in app.routes:
    print(type(route).__name__, route.path, sorted(route.methods))`,
        lineByLine: [
          { lines: '12', text: '`isinstance` confirms FastAPI is a subclass of Starlette.' },
          { lines: '13', text: 'The MRO (method resolution order) lists the class and its parents.' },
          { lines: '14-15', text: 'Every registered route: Starlette `Route`s for docs and a FastAPI `APIRoute` for our endpoint.' },
        ],
        run: 'python inspect_app.py',
        output: `FastAPI is a Starlette app: True
Parent classes: ['FastAPI', 'Starlette', 'object']
Route /openapi.json ['GET', 'HEAD']
Route /docs ['GET', 'HEAD']
Route /docs/oauth2-redirect ['GET', 'HEAD']
Route /redoc ['GET', 'HEAD']
APIRoute /ping ['GET']`,
        outputNote: 'Real output (FastAPI 0.165 / Starlette 1.10).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Blaming FastAPI for a 422 error.',
        why: '422 means the client sent data that does not match your declared types — validation working as designed.',
        fix: 'Read the `loc` and `msg` fields in the response; fix the request or the type hints.',
      },
      {
        mistake: 'Calling slow blocking code (e.g. `time.sleep`, `requests.get`) inside `async def`.',
        why: '`async def` runs on the event loop; blocking it stalls every other request.',
        fix: 'Use async libraries (`httpx.AsyncClient`, `asyncio.sleep`) or make the endpoint a plain `def`.',
      },
    ],
    bestPractices: [
      'Debug layer by layer: server → routing → validation → your code.',
      'Remember FastAPI = Starlette + type-hint magic; Starlette docs answer many low-level questions.',
    ],
    realWorld:
      'A team sees intermittent 422s from a mobile client. By reading the `loc` field (`["body","birthday"]`) they find the app sends dates as `17/05/2004`; the backend expects ISO `2004-05-17`. The fix is in the client, not in FastAPI.',
    quiz: [
      {
        question: 'What is the job of Uvicorn?',
        options: ['Validate JSON', 'Listen on a port and speak HTTP, then call the ASGI app', 'Generate docs', 'Store data'],
        answer: 1,
        explanation: 'Uvicorn is the ASGI server: network + HTTP parsing.',
      },
      {
        question: 'Which layer returns a 422 for `/items/abc` on `item_id: int`?',
        options: ['Uvicorn', 'Routing', 'Pydantic validation', 'Your function'],
        answer: 2,
        explanation: 'The route matched; conversion to int failed during validation.',
      },
      {
        question: 'How many `send()` messages does a simple HTTP response need?',
        options: ['One', 'Two: response.start and response.body', 'Three', 'None'],
        answer: 1,
        explanation: 'First status + headers, then the body.',
      },
    ],
  },
  {
    id: 'what-is-asgi',
    moduleId: 'm03',
    groupId: 'm03-internals',
    title: 'ASGI: the Async Server Gateway Interface',
    summary: 'The standard contract between Python web servers and apps: async def app(scope, receive, send). Write one by hand.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 20,
    prerequisites: ['how-fastapi-works', 'python-async-await'],
    related: ['asgi-vs-wsgi', 'uvicorn', 'starlette'],
    keywords: ['asgi', 'scope receive send', 'raw asgi app', 'gateway interface'],
    learningObjectives: [
      'Explain what an "interface" between server and app means',
      'Describe scope, receive and send',
      'Write and test a raw ASGI app without any framework',
    ],
    what:
      '**ASGI** (Asynchronous Server Gateway Interface) is a *specification* — a written agreement — that says how a Python web **server** (like Uvicorn) talks to a Python web **application** (like FastAPI).\n\nAn ASGI application is simply an `async` function (or object) with this signature:\n\n```python\nasync def app(scope, receive, send): ...\n```\n\n- **scope** — a dict describing the connection: `type` (`"http"`, `"websocket"`, `"lifespan"`), `method`, `path`, `query_string`, `headers`…\n- **receive** — an async function the app awaits to get incoming messages (e.g. body chunks).\n- **send** — an async function the app awaits to send outgoing messages (e.g. status/headers, then body).',
    why:
      'Because there is one shared contract, **any ASGI server can run any ASGI app**: Uvicorn, Hypercorn or Granian can run FastAPI, Starlette, Django (ASGI mode) or Quart. ASGI is async, so a server can juggle thousands of open connections (including long-lived WebSockets) in one process.',
    how:
      '1. The server accepts a connection and builds the `scope` dict.\n2. It calls `await app(scope, receive, send)`.\n3. The app may `await receive()` to read the request body.\n4. The app `await send({"type": "http.response.start", "status": ..., "headers": [...]})`.\n5. The app `await send({"type": "http.response.body", "body": b"..."})`.\n6. The server writes those messages to the network as HTTP.',
    when:
      'You rarely write raw ASGI in real projects — frameworks do it for you. You meet it when writing *ASGI middleware*, reading server docs, debugging, or mounting one ASGI app inside another.',
    whenNot:
      'Do not build a real API in raw ASGI — you would re-implement routing, parsing and validation that Starlette/FastAPI already provide.',
    where:
      'Every FastAPI deployment: `uvicorn main:app` means "import `app` from `main.py` and call it with ASGI". Middleware packages (CORS, GZip, Sentry, OpenTelemetry) are ASGI wrappers.',
    analogy:
      'ASGI is like a standard electrical socket. Any appliance (app) with the right plug works in any building (server) with the matching socket.',
    explanation: [
      {
        heading: 'Headers and body are bytes',
        body: 'ASGI works at a low level: header names/values and bodies are **bytes** (`b"content-type"`), not strings. Frameworks convert them into friendly objects for you.',
      },
      {
        heading: 'Three scope types',
        body: '- `"http"` — a normal HTTP request.\n- `"websocket"` — a WebSocket connection (messages flow both ways).\n- `"lifespan"` — startup/shutdown events, used by FastAPI’s `lifespan` to load resources such as ML models.',
      },
    ],
    syntax: 'async def app(scope, receive, send):\n    await send({"type": "http.response.start", "status": 200, "headers": [(b"content-type", b"text/plain")]})\n    await send({"type": "http.response.body", "body": b"Hello"})',
    examples: [
      {
        id: 'raw-asgi-app',
        title: 'A raw ASGI app — no framework at all',
        language: 'python',
        filename: 'raw_asgi.py',
        description: 'This file is a complete web application. It echoes the method and path as JSON. You could run it with `uvicorn raw_asgi:app`.',
        code: `import json


async def app(scope, receive, send):
    # scope: a dict describing the connection (type, method, path, headers...)
    assert scope["type"] == "http"

    body = json.dumps({"method": scope["method"], "path": scope["path"]}).encode()

    # 1st message: status line + headers
    await send({
        "type": "http.response.start",
        "status": 200,
        "headers": [(b"content-type", b"application/json")],
    })
    # 2nd message: the body
    await send({"type": "http.response.body", "body": body})`,
        lineByLine: [
          { lines: '4', text: 'The ASGI signature: async callable with scope, receive, send.' },
          { lines: '6', text: 'We only handle HTTP (not websocket/lifespan) in this tiny example.' },
          { lines: '8', text: 'Build the JSON body and encode it to bytes.' },
          { lines: '11-15', text: 'Send status and headers. Header names and values are bytes.' },
          { lines: '17', text: 'Send the body. The response is complete.' },
        ],
        run: 'uvicorn raw_asgi:app',
      },
      {
        id: 'raw-asgi-test',
        title: 'Test the raw ASGI app with httpx.ASGITransport',
        language: 'python',
        filename: 'test_raw_asgi.py',
        description: '`httpx.ASGITransport` sends requests straight into an ASGI app, in memory — no server needed. This is also how FastAPI’s async tests work.',
        code: `import asyncio

import httpx

from raw_asgi import app


async def main():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        r = await client.get("/hello")
        print(r.status_code, r.headers["content-type"], r.text)
        r = await client.post("/orders")
        print(r.status_code, r.text)


asyncio.run(main())`,
        lineByLine: [
          { lines: '9', text: 'A transport that calls the ASGI app directly instead of opening a network socket.' },
          { lines: '10', text: 'An async HTTP client using that transport. `base_url` is just a placeholder host.' },
          { lines: '11-14', text: 'Normal HTTP calls; the app sees them as ASGI scopes.' },
        ],
        executionSteps: [
          'httpx builds an ASGI scope for GET /hello and calls app(scope, receive, send).',
          'The app sends response.start (200, JSON header) and response.body.',
          'httpx assembles a Response object from those messages.',
          'The same happens for POST /orders — the app does not care about the method.',
        ],
        run: 'python test_raw_asgi.py',
        output: `200 application/json {"method": "GET", "path": "/hello"}
200 {"method": "POST", "path": "/orders"}`,
        outputNote: 'Real output (httpx 0.29).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using strings instead of bytes for headers or body.',
        why: 'ASGI requires bytes; servers will raise errors for `str`.',
        fix: 'Write `b"content-type"` and `.encode()` your body.',
      },
      {
        mistake: 'Forgetting `await` on `send(...)`.',
        why: '`send` is a coroutine; without `await` nothing is sent.',
        fix: 'Always `await send(...)`.',
      },
    ],
    bestPractices: [
      'Learn ASGI to understand your tools, then let frameworks do the work.',
      'Use `httpx.ASGITransport` or `TestClient` to test any ASGI app without a server.',
    ],
    realWorld:
      'Monitoring tools like Sentry and OpenTelemetry ship "ASGI middleware": a wrapper app that receives `(scope, receive, send)`, starts a timer, calls your FastAPI app, and records the status code from the `http.response.start` message.',
    quiz: [
      {
        question: 'What is the ASGI application signature?',
        options: ['def app(environ, start_response)', 'async def app(scope, receive, send)', 'def app(request)', 'async def app(request, response)'],
        answer: 1,
        explanation: 'The first option is WSGI; ASGI uses an async callable with scope, receive and send.',
      },
      {
        question: 'Which message carries the status code?',
        options: ['http.request', 'http.response.start', 'http.response.body', 'lifespan.startup'],
        answer: 1,
        explanation: 'response.start carries status and headers; response.body carries the bytes.',
      },
      {
        question: 'What does `scope["type"] == "lifespan"` represent?',
        options: ['A WebSocket', 'Server startup/shutdown events', 'A slow request', 'A file upload'],
        answer: 1,
        explanation: 'The lifespan scope tells the app the server is starting or stopping.',
      },
    ],
    challenge: {
      title: 'Plain-text greeting',
      description: 'Change the raw ASGI app so it returns the plain text `Hello from <path>` with content type `text/plain`. Test it with httpx.ASGITransport.',
      hints: ['Change the content-type header to b"text/plain; charset=utf-8".', 'Build the body with f"Hello from {scope[\'path\']}".encode().'],
      solution: `async def app(scope, receive, send):
    body = f"Hello from {scope['path']}".encode()
    await send({
        "type": "http.response.start",
        "status": 200,
        "headers": [(b"content-type", b"text/plain; charset=utf-8")],
    })
    await send({"type": "http.response.body", "body": body})`,
    },
  },
  {
    id: 'asgi-vs-wsgi',
    moduleId: 'm03',
    groupId: 'm03-internals',
    title: 'ASGI vs WSGI',
    summary: 'WSGI is the older synchronous server/app contract (Flask, classic Django); ASGI is its async successor (FastAPI, Starlette).',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['what-is-asgi'],
    related: ['fastapi-vs-flask', 'uvicorn', 'fastapi-performance', 'sync-vs-async'],
    keywords: ['wsgi', 'asgi', 'gunicorn', 'synchronous', 'pep 3333'],
    learningObjectives: [
      'Write the WSGI and ASGI signatures from memory',
      'Explain why WSGI cannot handle WebSockets or async I/O efficiently',
      'Match frameworks and servers to WSGI or ASGI',
    ],
    what:
      '**WSGI** (Web Server Gateway Interface, PEP 3333, 2003/2010) is the original Python standard: `def app(environ, start_response)` — a *synchronous* function that handles **one request per call** and returns the body.\n\n**ASGI** is the *asynchronous* successor: `async def app(scope, receive, send)` — it can await I/O, handle long-lived connections (WebSockets), and receive startup/shutdown (lifespan) events.',
    why:
      'In WSGI, a worker thread is **busy for the whole request**, even while it is only waiting for a database. To handle 1,000 waiting requests you need ~1,000 threads/processes. ASGI lets one process *pause* a waiting request and serve others meanwhile.',
    how:
      '- **WSGI**: server calls `app(environ, start_response)`; the function runs to completion and returns an iterable of bytes. Concurrency = more threads/processes.\n- **ASGI**: server calls `await app(scope, receive, send)`; at each `await` the event loop can switch to another request. Concurrency = event loop (+ threads for sync code).',
    when:
      'ASGI: new async APIs, WebSockets, streaming, many concurrent slow I/O calls (LLM APIs, microservices). WSGI: existing Flask/Django apps that are sync and work well.',
    whenNot:
      'ASGI does not make CPU-heavy code faster. If each request does 2 s of number crunching, you need more processes either way.',
    where:
      '- **WSGI servers**: Gunicorn, uWSGI, Waitress, mod_wsgi. **WSGI frameworks**: Flask, Django (classic), Bottle, Pyramid.\n- **ASGI servers**: Uvicorn, Hypercorn, Granian, Daphne. **ASGI frameworks**: FastAPI, Starlette, Quart, Litestar, Django (ASGI mode).',
    analogy:
      'WSGI is a bank with one teller per customer: while your teller waits for a phone call, nobody else can be served by them. ASGI is a teller who puts you on hold during the phone call and serves the next customer in the meantime.',
    explanation: [
      {
        heading: 'Side-by-side',
        body: '- **Signature** — WSGI: `def app(environ, start_response)`. ASGI: `async def app(scope, receive, send)`.\n- **Sync/async** — WSGI: sync only. ASGI: async (sync code still supported via threads).\n- **Protocols** — WSGI: HTTP request/response. ASGI: HTTP, HTTP/2, WebSockets, lifespan.\n- **Concurrency model** — WSGI: threads/processes. ASGI: event loop (+ threads).\n- **Streaming / long connections** — WSGI: awkward. ASGI: natural.',
      },
      {
        heading: 'Gunicorn with Uvicorn workers',
        body: 'Gunicorn is a WSGI server, but it can manage **Uvicorn worker processes** (`-k uvicorn.workers.UvicornWorker`), so you will see it in ASGI deployments too. Modern Uvicorn can also run multiple workers itself with `--workers`.',
      },
    ],
    syntax: '# WSGI\ndef app(environ, start_response):\n    start_response("200 OK", [("Content-Type", "text/plain")])\n    return [b"Hello"]\n\n# ASGI\nasync def app(scope, receive, send):\n    await send({"type": "http.response.start", "status": 200, "headers": [(b"content-type", b"text/plain")]})\n    await send({"type": "http.response.body", "body": b"Hello"})',
    examples: [
      {
        id: 'raw-wsgi-app',
        title: 'The same echo app in WSGI',
        language: 'python',
        filename: 'raw_wsgi.py',
        description: 'Compare with the raw ASGI app in the previous topic. WSGI is a plain (sync) function that returns the body; status and headers go through `start_response`.',
        code: `import json


def app(environ, start_response):
    # environ: a dict describing the request (WSGI)
    body = json.dumps({"method": environ["REQUEST_METHOD"], "path": environ["PATH_INFO"]}).encode()
    start_response("200 OK", [("Content-Type", "application/json")])
    return [body]


# --- call it the way a WSGI server would ---
from wsgiref.util import setup_testing_defaults

environ = {"REQUEST_METHOD": "GET", "PATH_INFO": "/hello"}
setup_testing_defaults(environ)


def start_response(status, headers):
    print(status, headers)


print(b"".join(app(environ, start_response)).decode())`,
        lineByLine: [
          { lines: '4', text: 'WSGI signature: a normal (sync) function.' },
          { lines: '6', text: '`environ` uses CGI-style keys like REQUEST_METHOD and PATH_INFO.' },
          { lines: '7', text: 'Status is a string like "200 OK"; headers are str tuples.' },
          { lines: '8', text: 'Return an iterable of bytes — the function is done; no awaiting possible.' },
          { lines: '12-21', text: 'Simulate a WSGI server with the standard library’s wsgiref helpers.' },
        ],
        run: 'python raw_wsgi.py',
        output: `200 OK [('Content-Type', 'application/json')]
{"method": "GET", "path": "/hello"}`,
        outputNote: 'Real output (Python 3.13 standard library).',
        runnable: true,
      },
    ],
    commonMistakes: [
      {
        mistake: 'Running FastAPI with a pure WSGI server (e.g. `gunicorn main:app` without a Uvicorn worker).',
        why: 'Gunicorn will call the app with the WSGI signature, which FastAPI does not implement — it fails.',
        fix: 'Use `uvicorn main:app`, `fastapi run`, or `gunicorn -k uvicorn.workers.UvicornWorker main:app`.',
      },
      {
        mistake: 'Believing ASGI makes every app faster.',
        why: 'Only waiting (I/O) gets overlapped. CPU-bound work is not sped up.',
        fix: 'Use async for I/O; use processes/workers or task queues for CPU-heavy work.',
      },
    ],
    bestPractices: [
      'New Python APIs: choose an ASGI framework and server.',
      'Do not rewrite healthy WSGI apps just for ASGI; migrate when you need WebSockets or high I/O concurrency.',
    ],
    realWorld:
      'A chat feature needs WebSockets. The company’s Flask (WSGI) app cannot hold thousands of open sockets efficiently, so the chat service is built with FastAPI on Uvicorn (ASGI), while the rest stays in Flask.',
    quiz: [
      {
        question: 'Which is the WSGI signature?',
        options: ['async def app(scope, receive, send)', 'def app(environ, start_response)', 'def app(request)', 'async def app(environ)'],
        answer: 1,
        explanation: 'WSGI apps are sync functions taking environ and start_response.',
      },
      {
        question: 'Which protocol can ASGI handle that WSGI cannot (natively)?',
        options: ['HTTP GET', 'JSON', 'WebSockets', 'Cookies'],
        answer: 2,
        explanation: 'ASGI supports long-lived bidirectional connections such as WebSockets.',
      },
      {
        question: 'Which server is ASGI?',
        options: ['Waitress', 'mod_wsgi', 'Uvicorn', 'uWSGI (classic mode)'],
        answer: 2,
        explanation: 'Uvicorn is an ASGI server.',
      },
    ],
  },
  {
    id: 'uvicorn',
    moduleId: 'm03',
    groupId: 'm03-internals',
    title: 'Uvicorn',
    summary: 'The fast ASGI server that listens on a port, speaks HTTP, and calls your FastAPI app.',
    kind: 'tool',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['what-is-asgi'],
    related: ['run-dev-server', 'install-uvicorn', 'host-and-port', 'auto-reload', 'production-servers'],
    keywords: ['uvicorn', 'asgi server', 'uvloop', 'httptools', 'server'],
    learningObjectives: [
      'Explain what an ASGI server does and why FastAPI needs one',
      'Read Uvicorn’s startup and access logs',
      'Start Uvicorn from the command line and from Python',
    ],
    what:
      '**Uvicorn** is an **ASGI server** — a program that opens a network port, accepts HTTP connections, parses raw HTTP into ASGI `scope` dicts, calls your app, and writes the responses back. FastAPI apps cannot receive network traffic without such a server.',
    why:
      'Writing a correct, fast HTTP server (keep-alive, chunked bodies, timeouts, signals) is hard. Uvicorn does it once, well, so frameworks can focus on routing and validation.',
    how:
      '1. You run `uvicorn main:app`. Uvicorn imports module `main` and reads its attribute `app`.\n2. It runs the ASGI **lifespan** startup (your `lifespan` code).\n3. It listens on host/port (default `127.0.0.1:8000`).\n4. For each request: parse HTTP → build scope → `await app(scope, receive, send)` → write response → log one access line.\n5. With `uvicorn[standard]` it uses **uvloop** (a faster event loop) and **httptools** (a fast C HTTP parser) when available, and **watchfiles** for `--reload`.',
    when:
      'Always — every time you run a FastAPI app. `fastapi dev` and `fastapi run` start Uvicorn under the hood.',
    whenNot:
      'You do not put Uvicorn alone on the public internet for big production sites without thinking about TLS, process management and scaling — usually a reverse proxy or cloud load balancer sits in front (Module 16).',
    where:
      'Local development (`--reload`), Docker containers (`fastapi run` / `uvicorn --host 0.0.0.0`), and production with several workers (`--workers 4`) or under Gunicorn/Kubernetes.',
    analogy:
      'Uvicorn is the restaurant’s front door and host: it greets every guest (connection), writes the order on a standard ticket (scope), passes it to the kitchen (FastAPI), and carries the dish back.',
    explanation: [
      {
        heading: 'Useful options',
        body: '- `--host 127.0.0.1` / `--host 0.0.0.0` — which network interface to listen on.\n- `--port 8000` — which port.\n- `--reload` — restart when code changes (development only).\n- `--workers 4` — run several processes (production; not with `--reload`).\n- `--log-level debug` — more detailed logs.',
      },
      {
        heading: 'Reading the logs',
        body: '`INFO: 127.0.0.1:36354 - "GET / HTTP/1.1" 200 OK` = client address and port, method, path, HTTP version, status. One line per request.',
      },
    ],
    syntax: 'uvicorn <module>:<variable> [--host H] [--port P] [--reload] [--workers N]',
    examples: [
      {
        id: 'uvicorn-cli-run',
        title: 'Run an app with Uvicorn and call it',
        language: 'bash',
        description: 'Start Uvicorn, send two requests with curl (one to a missing path), then stop it with CTRL+C. Below is the real server log.',
        code: `uvicorn main:app --port 8000
# in a second terminal:
curl http://127.0.0.1:8000/
curl http://127.0.0.1:8000/nope`,
        request: 'GET http://127.0.0.1:8000/\nGET http://127.0.0.1:8000/nope',
        output: `INFO:     Started server process [1930]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
INFO:     127.0.0.1:36354 - "GET / HTTP/1.1" 200 OK
INFO:     127.0.0.1:36370 - "GET /nope HTTP/1.1" 404 Not Found
INFO:     Shutting down
INFO:     Waiting for application shutdown.
INFO:     Application shutdown complete.
INFO:     Finished server process [1930]`,
        outputNote: 'Real Uvicorn 0.55 log (port changed to 8000 for clarity). Process ids and client ports will differ. `main.py` returns {"message": "Hello, FastAPI!"} at /.',
      },
      {
        id: 'uvicorn-programmatic',
        title: 'Start Uvicorn from Python code',
        language: 'python',
        filename: 'main.py',
        description: 'Handy for running with the IDE “Run” button: `python main.py` starts the server.',
        code: `import uvicorn
from fastapi import FastAPI

app = FastAPI()


@app.get("/")
def read_root():
    return {"message": "Hello, FastAPI!"}


if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)`,
        lineByLine: [
          { lines: '1', text: 'Import Uvicorn as a library.' },
          { lines: '12', text: 'Only run the server when the file is executed directly, not when imported.' },
          { lines: '13', text: 'Pass the import string "main:app" (required for reload=True), host, port and reload flag.' },
        ],
        run: 'python main.py',
        outputNote: 'Produces the same log lines as the CLI example, plus reloader messages because reload=True.',
      },
    ],
    commonMistakes: [
      {
        mistake: '`ERROR: Error loading ASGI app. Could not import module "mian".`',
        why: 'The module part of `module:app` must match the file name (without .py) and you must run the command from the folder containing it.',
        fix: 'Check spelling and current directory: `uvicorn main:app`.',
      },
      {
        mistake: '`ERROR: [Errno 98] ... address already in use`',
        why: 'Another process (often an old Uvicorn) is already using that port.',
        fix: 'Stop the old server (CTRL+C) or choose another port: `--port 8001`.',
      },
      {
        mistake: 'Using `--reload` in production.',
        why: 'The file watcher costs resources and is meant for development; it also conflicts with `--workers`.',
        fix: 'Use `fastapi run` or `uvicorn main:app --workers N` without reload in production.',
      },
    ],
    bestPractices: [
      'Install `uvicorn[standard]` (included in `fastapi[standard]`) for uvloop, httptools and watchfiles.',
      'Development: `fastapi dev main.py`. Production: `fastapi run` or `uvicorn` with workers behind a proxy.',
    ],
    realWorld:
      'In a Docker container the last line of the Dockerfile is typically `CMD ["fastapi", "run", "app/main.py", "--port", "80"]`, which starts Uvicorn listening on all interfaces inside the container.',
    quiz: [
      {
        question: 'In `uvicorn main:app`, what is `app`?',
        options: ['The file name', 'The variable holding the FastAPI instance inside main.py', 'A Uvicorn option', 'The folder name'],
        answer: 1,
        explanation: 'module:attribute — Uvicorn imports `main` and uses its `app` attribute.',
      },
      {
        question: 'What does `uvicorn[standard]` add?',
        options: ['A database', 'uvloop, httptools, watchfiles and other speed/dev extras', 'Django', 'Swagger UI'],
        answer: 1,
        explanation: 'The standard extra installs optional speedups and the reload watcher.',
      },
      {
        question: 'Default host and port for Uvicorn?',
        options: ['0.0.0.0:80', '127.0.0.1:8000', 'localhost:3000', '127.0.0.1:5000'],
        answer: 1,
        explanation: 'Uvicorn defaults to 127.0.0.1:8000.',
      },
    ],
  },
  {
    id: 'starlette',
    moduleId: 'm03',
    groupId: 'm03-internals',
    title: 'Starlette',
    summary: 'The lightweight ASGI toolkit under FastAPI: routing, requests, responses, middleware, WebSockets and test client.',
    kind: 'tool',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['what-is-asgi'],
    related: ['how-fastapi-works', 'pydantic-role', 'custom-responses', 'what-is-middleware'],
    keywords: ['starlette', 'asgi toolkit', 'request', 'response', 'routing'],
    learningObjectives: [
      'Describe what Starlette provides to FastAPI',
      'Write a tiny pure-Starlette app and compare it with FastAPI',
      'Know which FastAPI imports are really Starlette classes',
    ],
    what:
      '**Starlette** is a small, fast ASGI *toolkit/framework* by Encode (the authors of Uvicorn and httpx). It provides routing, `Request`/`Response` classes, middleware, WebSockets, background tasks, static files, templates and a test client. FastAPI *is* a Starlette subclass and adds typing-driven features on top.',
    why:
      'FastAPI did not reinvent the web layer. Using Starlette means FastAPI gets a battle-tested ASGI core, and you can use any Starlette feature directly when you need low-level control.',
    how:
      '- In Starlette you receive a `Request` and read values yourself: `request.path_params["user_id"]`, `request.query_params.get("verbose")` (strings).\n- In FastAPI you **declare** parameters with types; FastAPI reads them from the Starlette `Request`, validates them with Pydantic, and passes real Python values to you.\n- Many FastAPI imports are re-exports of Starlette: `fastapi.Request`, `fastapi.responses.JSONResponse`, `HTMLResponse`, `RedirectResponse`, `fastapi.testclient.TestClient`, `fastapi.staticfiles.StaticFiles`.',
    when:
      'Use Starlette features inside FastAPI for: custom responses, middleware, mounting static files, WebSockets, and accessing the raw `Request`.',
    whenNot:
      'You would choose plain Starlette over FastAPI only for very small/low-level services where you do not want validation or OpenAPI docs.',
    where:
      'Every FastAPI app. When you `from fastapi import Request` or `from fastapi.responses import HTMLResponse` you are using Starlette.',
    analogy:
      'Starlette is the car’s engine and chassis; FastAPI is the dashboard, cruise control and safety systems built on top. You drive FastAPI, but the engine is Starlette.',
    explanation: [
      {
        heading: 'Starlette vs FastAPI in one comparison',
        body: '- **Parameters**: Starlette — read manually from `request`, always strings (unless a path convertor like `{id:int}`). FastAPI — typed function parameters, validated.\n- **Invalid input**: Starlette — your code must handle it (or a non-matching convertor gives 404). FastAPI — automatic 422 with details.\n- **Docs**: Starlette — none built in. FastAPI — OpenAPI + Swagger UI + ReDoc.',
      },
    ],
    syntax: 'from starlette.applications import Starlette\nfrom starlette.routing import Route\n\nasync def handler(request): ...\napp = Starlette(routes=[Route("/path", handler)])',
    examples: [
      {
        id: 'pure-starlette-app',
        title: 'A pure Starlette app',
        language: 'python',
        filename: 'star_app.py',
        description: 'No FastAPI here. Notice how you read parameters from the request object yourself and build the response explicitly.',
        code: `from starlette.applications import Starlette
from starlette.requests import Request
from starlette.responses import JSONResponse
from starlette.routing import Route


async def read_user(request: Request):
    user_id = request.path_params["user_id"]   # already an int thanks to {user_id:int}
    verbose = request.query_params.get("verbose", "no")  # always a string
    return JSONResponse({"user_id": user_id, "verbose": verbose})


app = Starlette(routes=[Route("/users/{user_id:int}", read_user)])`,
        lineByLine: [
          { lines: '7', text: 'Starlette handlers receive one argument: the Request.' },
          { lines: '8', text: 'Path params come from a dict; `{user_id:int}` is a Starlette path convertor.' },
          { lines: '9', text: 'Query params are always strings; no automatic validation.' },
          { lines: '10', text: 'You must wrap the result in a Response class yourself.' },
          { lines: '13', text: 'Routes are passed as a list instead of decorators.' },
        ],
        executionSteps: [
          'GET /users/7 matches the route; the int convertor turns "7" into 7.',
          'read_user reads the query parameter manually (default "no").',
          'JSONResponse serialises the dict.',
          'GET /users/abc does not match the int convertor → Starlette returns a plain 404.',
        ],
        run: 'uvicorn star_app:app',
        request: 'GET /users/7\nGET /users/7?verbose=yes\nGET /users/abc',
        output: `GET /users/7            → 200 {"user_id":7,"verbose":"no"}
GET /users/7?verbose=yes → 200 {"user_id":7,"verbose":"yes"}
GET /users/abc          → 404 Not Found`,
        outputNote: 'Real responses captured with Starlette 1.10 TestClient.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Installing a different Starlette version by hand.',
        why: 'FastAPI pins a compatible Starlette range; forcing another version can break imports.',
        fix: 'Let pip resolve Starlette as a FastAPI dependency.',
      },
      {
        mistake: 'Reading `request.query_params` in FastAPI endpoints for normal parameters.',
        why: 'You lose validation, conversion and docs.',
        fix: 'Declare typed parameters instead; keep `Request` for special cases.',
      },
    ],
    bestPractices: [
      'Import from `fastapi` (e.g. `fastapi.responses`) — it re-exports Starlette classes for you.',
      'Read Starlette’s docs for middleware, responses and WebSockets details.',
    ],
    realWorld:
      'A FastAPI service needs to serve a React build folder. It uses Starlette’s `StaticFiles` via `app.mount("/", StaticFiles(directory="dist", html=True))` — a Starlette feature used directly inside FastAPI.',
    quiz: [
      {
        question: 'What is the relationship between FastAPI and Starlette?',
        options: ['They are unrelated', 'FastAPI subclasses Starlette', 'Starlette subclasses FastAPI', 'Starlette is a database'],
        answer: 1,
        explanation: '`class FastAPI(Starlette)`.',
      },
      {
        question: 'In Starlette, what type is `request.query_params.get("page")`?',
        options: ['int', 'str (or None)', 'bool', 'It depends on the type hint'],
        answer: 1,
        explanation: 'Starlette does not convert query values; FastAPI does with type hints.',
      },
      {
        question: 'Which FastAPI import is actually a Starlette class?',
        options: ['fastapi.Depends', 'fastapi.responses.HTMLResponse', 'pydantic.BaseModel', 'fastapi.Query'],
        answer: 1,
        explanation: 'Response classes come from Starlette and are re-exported by FastAPI.',
      },
    ],
  },
  {
    id: 'pydantic-role',
    moduleId: 'm03',
    groupId: 'm03-internals',
    title: 'Pydantic’s Role in FastAPI',
    summary: 'Pydantic turns type hints into validation, conversion, serialization and JSON Schema — the engine behind FastAPI’s data handling.',
    kind: 'tool',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['python-type-hints', 'python-classes-oop'],
    related: ['fastapi-type-validation', 'fastapi-serialization', 'automatic-docs', 'pydantic-basemodel'],
    keywords: ['pydantic', 'basemodel', 'validation', 'pydantic-core', 'json schema'],
    learningObjectives: [
      'List the four jobs Pydantic does for FastAPI',
      'Create a Pydantic model and see conversion, validation and schema output',
      'Know that pydantic-core is written in Rust',
    ],
    what:
      '**Pydantic** is a data-validation library. You write a class that inherits from `BaseModel` and declare fields with type hints. Pydantic then **parses** input data into that shape, **converts** compatible values, **rejects** invalid ones with detailed errors, **serialises** objects back to dicts/JSON, and **describes** the shape as JSON Schema.',
    why:
      'FastAPI needs all four jobs on every request: validate input, convert types, produce JSON output, and describe the API for `/docs`. Pydantic does them from one class definition, so they always agree.',
    how:
      'For FastAPI, Pydantic is used in four places:\n1. **Request validation** — path, query, header, cookie and body values.\n2. **Conversion** — `"42"` → `42`, `"2024-05-17"` → `date(2024, 5, 17)`.\n3. **Response serialization/filtering** — `response_model` or return type annotations.\n4. **JSON Schema** — embedded in the OpenAPI document that powers `/docs`.\n\nSince Pydantic v2 the core logic lives in **pydantic-core**, written in Rust, which makes validation much faster than v1.',
    when:
      'Any time data crosses a boundary: HTTP requests, responses, config files, environment variables (pydantic-settings), messages from queues, ML model inputs.',
    whenNot:
      'Inside pure internal logic, simple dataclasses or plain objects can be enough; you do not need to validate data you just created yourself.',
    where:
      'FastAPI request/response models, settings management, LLM structured outputs, data pipelines.',
    analogy:
      'Pydantic is a passport-control officer: it checks each traveller (piece of data) against the rules, fixes small formatting issues (writes the date the standard way), and refuses entry with a clear reason when something is wrong.',
    explanation: [
      {
        heading: 'Lax conversion by default',
        body: 'By default Pydantic is *lax*: it converts sensible values (`"9.5"` → `9.5`, `"true"` → `True`) but rejects nonsense (`"free"` for a float). You can make fields strict when needed (Module 6).',
      },
      {
        heading: 'Deep dive later',
        body: 'Module 6 covers Pydantic fully: `Field`, validators, nested models, serialization options. Here you just need to know its role.',
      },
    ],
    syntax: 'from pydantic import BaseModel\n\nclass Model(BaseModel):\n    field: type\n    optional_field: type = default',
    examples: [
      {
        id: 'pydantic-four-jobs',
        title: 'Pydantic’s jobs in one script',
        language: 'python',
        filename: 'pydantic_demo.py',
        description: 'Runs without FastAPI: parsing/conversion, validation errors, serialization and JSON Schema.',
        code: `from pydantic import BaseModel, ValidationError


class Product(BaseModel):
    name: str
    price: float
    in_stock: bool = True


# 1. Parsing + conversion: "9.5" (text) becomes 9.5 (float)
p = Product(name="Mug", price="9.5")
print(p)
print(p.model_dump())
print(p.model_dump_json())

# 2. Validation: bad data raises a detailed error
try:
    Product(name="Mug", price="free")
except ValidationError as e:
    print(e.error_count(), "error:", e.errors()[0]["msg"])

# 3. JSON Schema: the same class describes itself (FastAPI uses this for /docs)
print(Product.model_json_schema())`,
        lineByLine: [
          { lines: '4-7', text: 'The model: two required fields and one with a default.' },
          { lines: '11', text: 'The string "9.5" is converted to the float 9.5.' },
          { lines: '13-14', text: 'Serialise to a dict and to a JSON string.' },
          { lines: '17-20', text: '"free" cannot become a float → ValidationError with a readable message.' },
          { lines: '23', text: 'The JSON Schema FastAPI embeds in /openapi.json.' },
        ],
        run: 'python pydantic_demo.py',
        output: `name='Mug' price=9.5 in_stock=True
{'name': 'Mug', 'price': 9.5, 'in_stock': True}
{"name":"Mug","price":9.5,"in_stock":true}
1 error: Input should be a valid number, unable to parse string as a number
{'properties': {'name': {'title': 'Name', 'type': 'string'}, 'price': {'title': 'Price', 'type': 'number'}, 'in_stock': {'default': True, 'title': 'In Stock', 'type': 'boolean'}}, 'required': ['name', 'price'], 'title': 'Product', 'type': 'object'}`,
        outputNote: 'Real output (Pydantic 2.14).',
        runnable: true,
        packages: ['pydantic'],
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using Pydantic v1 methods such as `.dict()` and `.json()`.',
        why: 'They are deprecated in v2 (they still work but warn).',
        fix: 'Use `.model_dump()` and `.model_dump_json()`.',
      },
      {
        mistake: 'Expecting a missing field to be `None`.',
        why: 'A field without a default is **required**; missing it is a validation error.',
        fix: 'Give a default (`= None`) to make it optional.',
      },
    ],
    bestPractices: [
      'Define separate models for input and output (e.g. `UserCreate` vs `UserOut`).',
      'Keep validation rules on the model, not scattered in endpoint code.',
    ],
    realWorld:
      'A loan-scoring API defines `LoanApplication(BaseModel)` with `income: float`, `age: int` and `employment_years: int`. Pydantic rejects malformed applications before they reach the ML model, and the same class appears in `/docs` for the frontend team.',
    quiz: [
      {
        question: 'What does `Product(name="Mug", price="9.5").price` return?',
        options: ['"9.5"', '9.5 (float)', 'A ValidationError', 'None'],
        answer: 1,
        explanation: 'Lax mode converts the numeric string to a float.',
      },
      {
        question: 'Which Pydantic output powers FastAPI’s `/docs` schemas?',
        options: ['model_dump()', 'JSON Schema', 'repr()', 'pickle'],
        answer: 1,
        explanation: 'FastAPI embeds each model’s JSON Schema inside the OpenAPI document.',
      },
      {
        question: 'Pydantic v2’s core validation engine is written in…',
        options: ['JavaScript', 'Rust', 'Go', 'Pure Python'],
        answer: 1,
        explanation: 'pydantic-core is a Rust library with Python bindings.',
      },
    ],
  },
];
