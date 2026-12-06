import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'what-is-middleware',
    moduleId: 'm11',
    groupId: 'm11-basics',
    title: 'What Is Middleware (and Why It Is Required)?',
    summary: 'Middleware is code that wraps your whole app: it sees every request before your endpoints and every response after them.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['http-request', 'http-response', 'first-endpoint'],
    related: ['middleware-request-lifecycle', 'custom-middleware', 'middleware-execution-order', 'cors', 'dependency-injection'],
    keywords: ['middleware', 'cross-cutting concerns', 'wrapper', 'interceptor', 'filter', 'pipeline', 'onion'],
    learningObjectives: [
      'Define middleware in plain words',
      'Explain why cross-cutting jobs belong in middleware instead of every endpoint',
      'Name common middleware used in real FastAPI projects',
      'Know when middleware is the wrong tool (use a dependency instead)',
    ],
    what:
      "**Middleware** is a piece of code that sits *between* the server (Uvicorn) and your endpoints. Every request passes **through** it on the way in, and every response passes **through** it on the way out.\n\nA *request* is the message a client sends (method, URL, headers, body). A *response* is what your API sends back (status code, headers, body). Middleware can read or change both — or even answer the request itself without ever calling your endpoint.\n\nIn FastAPI the simplest middleware is an `async` function decorated with `@app.middleware(\"http\")` that receives the `request` and a `call_next` function that passes the request further inward.",
    why:
      "Some jobs must happen for **every** request, no matter which endpoint handles it. These are called *cross-cutting concerns*:\n\n- logging every request (method, path, status, duration)\n- measuring how long requests take\n- adding security headers to every response\n- allowing browsers from other websites to call the API (CORS)\n- rejecting requests with a fake `Host` header\n- compressing large responses\n- catching unexpected crashes and returning a clean 500\n\nWithout middleware you would copy the same code into 50 endpoints — and forget it in the 51st. Middleware writes it **once**, in **one place**, and it applies everywhere automatically. That is why it is required in any serious API.",
    how:
      "1. Uvicorn receives raw bytes from the network and turns them into an ASGI request.\n2. The request enters the **outermost** middleware. It can run code *before* (e.g. start a timer).\n3. The middleware calls `call_next(request)`, which hands the request to the next layer inward — another middleware, or finally the router and your endpoint.\n4. Your endpoint runs and returns a response.\n5. The response travels back **outward** through the same layers in reverse order. Each middleware can run code *after* (e.g. add an `X-Process-Time` header).\n6. The outermost middleware returns the final response to Uvicorn, which sends it to the client.",
    when:
      'Use middleware for logic that applies to (almost) **all** requests and only needs the raw request/response: logging, timing, headers, CORS, compression, host checking, request ids, global error catching.',
    whenNot:
      "Do **not** use middleware for logic that only some endpoints need, or that needs validated data (the parsed body, the current user object). Use a **dependency** (`Depends`) for that — dependencies run per-route, are type-checked, show up in the docs and are easy to override in tests. Also avoid reading the request body in middleware: it is slow and tricky.",
    where:
      "Every production FastAPI service: `CORSMiddleware` so the React/Vue frontend can call the API, `GZipMiddleware` for large JSON, `TrustedHostMiddleware` behind a domain, logging/timing middleware feeding Datadog or Grafana, and request-id middleware for tracing a request across microservices. ML APIs use timing middleware to monitor model latency.",
    analogy:
      'Middleware is like the **security desk and reception** of an office building. Every visitor passes the desk on the way in (badge check, sign-in time) and again on the way out (sign-out time). The people working upstairs (your endpoints) never have to check badges themselves.',
    explanation: [
      {
        heading: 'Why middleware is required: the copy-paste problem',
        body: "Imagine you want to log the duration of every request. Without middleware:\n\n```python\n@app.get(\"/users\")\ndef users():\n    start = time.perf_counter()\n    ...\n    log(time.perf_counter() - start)\n\n@app.get(\"/orders\")\ndef orders():\n    start = time.perf_counter()   # same code again...\n```\n\nWith middleware you write it **once** and it also covers 404s, validation errors and routes added later by teammates.",
      },
      {
        heading: 'Middleware vs dependencies',
        body: "- **Runs for** — middleware: every request (even 404s). Dependency: only routes that declare it.\n- **Sees** — middleware: the raw request and the final response. Dependency: validated parameters, and it can return values to the endpoint.\n- **Can change the response** — middleware: yes. Dependency: not directly.\n- **Shows in OpenAPI docs** — middleware: no. Dependency: yes (e.g. security schemes).\n\nRule of thumb: **global & raw → middleware; per-route & typed → dependency.**",
      },
      {
        heading: 'Middleware you get for free',
        body: "FastAPI/Starlette ship ready-made middleware: `CORSMiddleware`, `TrustedHostMiddleware`, `GZipMiddleware`, `HTTPSRedirectMiddleware`. FastAPI also adds its own internal layers automatically (an error middleware that turns crashes into 500, and an exception middleware that runs your exception handlers).",
      },
    ],
    visual: {
      type: 'custom',
      title: 'The middleware onion',
      caption: 'Requests travel inward through each layer; responses travel outward in reverse.',
      component: 'middleware-onion',
    },
    syntax: '@app.middleware("http")\nasync def my_middleware(request: Request, call_next):\n    # before the endpoint\n    response = await call_next(request)\n    # after the endpoint\n    return response',
    examples: [
      {
        id: 'mw-first-timing',
        title: 'Your first middleware: time every request',
        language: 'python',
        filename: 'main.py',
        description: 'One middleware adds an `X-Process-Time` header to every response — including endpoints written later.',
        code: `import time

from fastapi import FastAPI, Request

app = FastAPI()


@app.middleware("http")
async def add_process_time_header(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    elapsed = time.perf_counter() - start
    response.headers["X-Process-Time"] = f"{elapsed:.4f}"
    return response


@app.get("/fast")
def fast():
    return {"speed": "fast"}


@app.get("/slow")
def slow():
    time.sleep(0.25)  # pretend to do 250 ms of work
    return {"speed": "slow"}`,
        lineByLine: [
          { lines: '8', text: 'Register an HTTP middleware. FastAPI will call this function for every HTTP request.' },
          { lines: '9', text: '`request` is the incoming request; `call_next` is a function that passes it to the next layer (eventually your endpoint).' },
          { lines: '10', text: 'Code BEFORE `call_next` runs on the way in.' },
          { lines: '11', text: 'Hand the request inward and wait for the response. Must be awaited.' },
          { lines: '12-13', text: 'Code AFTER `call_next` runs on the way out: compute the duration and add a header.' },
          { lines: '14', text: 'Always return the response, or the client gets nothing.' },
        ],
        executionSteps: [
          'Uvicorn receives `GET /slow` and passes it to the middleware.',
          'The middleware records the start time and calls `call_next(request)`.',
          'The router finds `slow()`, which sleeps 250 ms and returns a dict.',
          'The dict becomes a JSON response that flows back to the middleware.',
          'The middleware measures 0.25 s, sets `X-Process-Time`, and returns the response.',
        ],
        run: 'fastapi dev main.py',
        request: 'GET /fast\nGET /slow',
        output: `/fast 200 X-Process-Time: 0.0015
/slow 200 X-Process-Time: 0.2520`,
        outputNote: 'Captured with TestClient (FastAPI 0.165). Exact timings vary by machine.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Forgetting to `return response` at the end of the middleware.',
        why: 'The middleware returns `None`, so Starlette has no response to send and the request fails.',
        fix: 'Always end with `return response` (or return your own Response object).',
      },
      {
        mistake: 'Putting per-route logic (e.g. "is the user an admin?") in middleware.',
        why: 'Middleware runs for every request, cannot see validated parameters and is invisible in the docs.',
        fix: 'Use a dependency (`Depends(require_admin)`) on the routes that need it.',
      },
      {
        mistake: 'Calling `call_next` without `await`.',
        why: '`call_next` is a coroutine function; without `await` you get a coroutine object, not a response.',
        fix: 'Write `response = await call_next(request)`.',
      },
    ],
    bestPractices: [
      'Keep middleware small, fast and focused on one job.',
      'Use built-in middleware (CORS, GZip, TrustedHost) instead of writing your own.',
      'Prefer dependencies for anything route-specific or that needs typed data.',
      'Never do slow blocking work (like `time.sleep` or `requests.get`) inside async middleware — it slows down every request.',
    ],
    realWorld:
      'A fintech company adds three middleware to its FastAPI payments API: a request-id middleware (so a support engineer can find all log lines for one failed payment), a timing middleware that sends latency to Grafana, and `CORSMiddleware` that allows only `https://app.bank.com`. Not a single endpoint contains logging or CORS code.',
    quiz: [
      {
        question: 'Which job is the best fit for middleware?',
        options: ['Checking that the current user owns order 42', 'Adding an X-Request-ID header to every response', 'Validating the JSON body of POST /orders', 'Loading a product from the database'],
        answer: 1,
        explanation: 'Adding a header to every response is global and needs only the raw response — a perfect middleware job. The others are route-specific and belong in dependencies or endpoints.',
      },
      {
        question: 'What does `await call_next(request)` do?',
        options: ['Skips the endpoint', 'Passes the request to the next layer and waits for its response', 'Sends the response to the client', 'Restarts the server'],
        answer: 1,
        explanation: '`call_next` hands the request inward (next middleware or the router/endpoint) and returns the response that comes back.',
      },
      {
        question: 'Code written AFTER `await call_next(request)` runs…',
        options: ['before the endpoint', 'only on errors', 'after the endpoint has produced a response', 'never'],
        answer: 2,
        explanation: 'Anything after `call_next` runs on the way back out, once the response exists.',
      },
    ],
    challenge: {
      title: 'Add a "Powered-By" header',
      description: 'Write an `@app.middleware("http")` that adds the header `X-Powered-By: FastAPI-Course` to every response.',
      starterCode: 'from fastapi import FastAPI, Request\n\napp = FastAPI()\n\n# your middleware here\n\n\n@app.get("/")\ndef home():\n    return {"ok": True}\n',
      hints: ['Call `await call_next(request)` to get the response.', 'Headers are set with `response.headers["Name"] = "value"`.'],
      solution: `from fastapi import FastAPI, Request

app = FastAPI()


@app.middleware("http")
async def powered_by(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Powered-By"] = "FastAPI-Course"
    return response


@app.get("/")
def home():
    return {"ok": True}`,
      solutionExplanation: 'The middleware lets the endpoint run, then modifies the response headers on the way out.',
    },
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'middleware-request-lifecycle',
    moduleId: 'm11',
    groupId: 'm11-basics',
    title: 'The Request and Response Lifecycle',
    summary: 'Follow one request from the network, through Uvicorn, every middleware layer, routing, validation and your endpoint — and back out again.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['what-is-middleware', 'uvicorn', 'asgi-vs-wsgi'],
    related: ['middleware-execution-order', 'custom-middleware', 'dependency-injection', 'error-flow-in-fastapi'],
    keywords: ['lifecycle', 'request flow', 'ASGI', 'call_next', 'middleware stack', 'ServerErrorMiddleware', 'ExceptionMiddleware'],
    learningObjectives: [
      'List the layers a request passes through in a FastAPI app',
      'Explain where middleware, routing, validation, dependencies and the endpoint fit',
      'Know the two internal middleware FastAPI always adds',
      'Understand that the response travels back through the same layers in reverse',
    ],
    what:
      "The **request/response lifecycle** is the full journey of one HTTP request: from the moment bytes arrive at the server until the response bytes leave. Knowing the order of the stops tells you *where* to put code (middleware? dependency? endpoint?) and *why* something did or did not run.",
    why:
      "Many confusing bugs are lifecycle bugs: \"why does my middleware not see the HTTPException?\", \"why did validation fail before my dependency ran?\", \"why does the 404 not have my CORS header?\". With the lifecycle in your head these questions answer themselves.",
    how:
      "For a request like `POST /orders`:\n\n1. **Uvicorn** (the ASGI server) parses the bytes into an ASGI *scope* (method, path, headers) and calls your app.\n2. **ServerErrorMiddleware** (added by FastAPI automatically, outermost) — catches any crash and turns it into a 500.\n3. **Your middleware**, outermost first (the *last* one you added).\n4. **ExceptionMiddleware** (automatic) — runs your `@app.exception_handler` functions for `HTTPException` and custom exceptions.\n5. **Router** — finds the route matching the method + path (or returns 404/405).\n6. **Validation & dependencies** — path/query/body parameters are parsed and validated by Pydantic and `Depends(...)` functions are resolved. FastAPI collects *all* validation errors; if there are any, it answers 422 and the endpoint never runs.\n7. **Your endpoint** runs (`async def` on the event loop, `def` in a thread pool).\n8. The return value is validated against `response_model` and serialized to JSON.\n9. The response flows **back out** through ExceptionMiddleware, your middleware (innermost first), ServerErrorMiddleware, Uvicorn → client.",
    when:
      'Think about the lifecycle whenever you decide where code should live, or when debugging "it never reached my endpoint" problems.',
    where:
      'Debugging CORS errors (CORS middleware runs before routing, so even 404s get CORS headers), placing auth (dependency, after routing), understanding why a 422 never reaches your endpoint, and why exception handlers do not catch errors raised inside middleware.',
    analogy:
      'An airport: check-in desk (Uvicorn) → security screening layers (middleware) → gate agent checks your boarding pass matches the flight (router + validation) → the plane (your endpoint). On arrival you pass back through passport control and customs (the response path) in reverse.',
    explanation: [
      {
        heading: 'Where each kind of code lives',
        body: "- **Middleware**: raw request/response, every request, before routing.\n- **Exception handlers**: convert exceptions into responses (run inside ExceptionMiddleware).\n- **Dependencies**: per route, after routing; resolved together with parameter validation, before the endpoint.\n- **Endpoint**: your business logic.\n- **response_model**: filters/validates what you return.",
      },
      {
        heading: 'A key consequence: HTTPException never reaches your middleware',
        body: "`HTTPException` raised in an endpoint is converted into a response by **ExceptionMiddleware**, which is *inside* your middleware. So your middleware receives a normal 403/404 **response**, not an exception. Only truly unhandled exceptions (e.g. `ZeroDivisionError`) bubble up to your middleware's `try/except`. You can see this in the error-handling middleware topic.",
      },
      {
        heading: 'Short-circuiting',
        body: 'A middleware may return a response **without** calling `call_next` — for example `TrustedHostMiddleware` returns 400 for a bad host, and `CORSMiddleware` answers preflight `OPTIONS` requests itself. In that case the inner layers and your endpoint never run.',
      },
    ],
    visual: {
      type: 'pipeline',
      title: 'Lifecycle of POST /orders',
      caption: 'The request moves left to right; the response returns right to left through the same layers.',
      stages: [
        { id: 'uvicorn', label: 'Uvicorn', icon: 'Server', color: 'slate', detail: 'Parses the HTTP bytes into an ASGI scope and calls the FastAPI app.' },
        { id: 'servererr', label: 'ServerErrorMiddleware', icon: 'ShieldAlert', color: 'rose', detail: 'Automatic outermost layer. Turns any unhandled crash into a 500 response.' },
        { id: 'user-mw', label: 'Your middleware', icon: 'Layers', color: 'lime', detail: 'CORS, logging, timing… The last one added runs first.' },
        { id: 'exc-mw', label: 'ExceptionMiddleware', icon: 'AlertTriangle', color: 'amber', detail: 'Runs your exception handlers for HTTPException and custom exceptions.' },
        { id: 'router', label: 'Router', icon: 'Route', color: 'indigo', detail: 'Matches method + path. No match → 404 (or 405 for a wrong method).' },
        { id: 'validate', label: 'Validation + Depends', icon: 'ShieldCheck', color: 'violet', detail: 'Pydantic parses path/query/body (422 on error); dependencies run.' },
        { id: 'endpoint', label: 'Endpoint', icon: 'FunctionSquare', color: 'emerald', detail: 'Your function runs and returns data.', output: '{"id": 1, "status": "created"}' },
      ],
    },
    examples: [
      {
        id: 'lifecycle-print-trace',
        title: 'Print the lifecycle',
        language: 'python',
        filename: 'main.py',
        description: 'A middleware, a dependency and an endpoint each print when they run, so you can see the order (and the way back out).',
        code: `from typing import Annotated

from fastapi import Depends, FastAPI, Request

app = FastAPI()


@app.middleware("http")
async def trace(request: Request, call_next):
    print("1. middleware: before")
    response = await call_next(request)
    print("4. middleware: after (status", response.status_code, ")")
    return response


def get_db():
    print("2. dependency runs")
    return "fake-db"


@app.get("/orders/{order_id}")
def read_order(order_id: int, db: Annotated[str, Depends(get_db)]):
    print("3. endpoint runs")
    return {"order_id": order_id}`,
        lineByLine: [
          { lines: '8-13', text: 'A middleware that prints before and after passing the request on.' },
          { lines: '16-18', text: 'A dependency. It runs after routing, while FastAPI is resolving the endpoint\'s parameters.' },
          { lines: '21-24', text: 'The endpoint receives the validated `order_id` and the dependency result.' },
        ],
        executionSteps: [
          'Middleware prints "before" and calls `call_next`.',
          'Router matches `/orders/{order_id}`; `order_id` is validated as int.',
          '`get_db()` runs, then the endpoint runs.',
          'The response travels back; middleware prints "after".',
          'For `/orders/abc`, the dependency still runs (FastAPI resolves dependencies and validates parameters in the same step and collects all errors), but `order_id` is invalid, so FastAPI returns 422 and the endpoint never runs. The middleware sees the 422 response.',
        ],
        run: 'fastapi dev main.py',
        request: 'GET /orders/5\nGET /orders/abc',
        output: `GET /orders/5
1. middleware: before
2. dependency runs
3. endpoint runs
4. middleware: after (status 200 )
GET /orders/abc
1. middleware: before
2. dependency runs
4. middleware: after (status 422 )`,
        outputNote: 'Captured with TestClient (FastAPI 0.165); the "GET ..." lines were printed by the test script.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Expecting a `try/except HTTPException` in middleware to catch 404s raised in endpoints.',
        why: 'HTTPException is converted to a response by ExceptionMiddleware, which sits inside your middleware.',
        fix: 'Check `response.status_code` after `call_next`, or use an exception handler.',
      },
      {
        mistake: 'Doing authentication in middleware and then needing the user object in the endpoint.',
        why: 'Middleware cannot inject typed values into endpoints; you end up with `request.state` hacks.',
        fix: 'Use a `get_current_user` dependency (see m10).',
      },
    ],
    bestPractices: [
      'Use the lifecycle to decide placement: global/raw → middleware, per-route/typed → dependency.',
      'Remember a validation error (422) means the endpoint never runs — but dependencies may already have run, so keep them free of side effects you would regret.',
      'Middleware sees every response, including 404, 405 and 422 — great for logging.',
    ],
    realWorld:
      'A team logged audit events inside their endpoints and could not understand why requests that failed with 404 (unknown route) or 422 (bad input) never appeared in the audit log. The lifecycle explains it: those requests never reach an endpoint. They moved request logging to middleware, which sees every request and every final status code.',
    quiz: [
      {
        question: 'A request to `/orders/abc` fails validation (expects int). Which of these is guaranteed NOT to run?',
        options: ['Your HTTP middleware', 'The endpoint function', 'ServerErrorMiddleware', 'The router'],
        answer: 1,
        explanation: 'Validation errors produce a 422 before the endpoint is called. Middleware and the router always run (the middleware even sees the 422 response).',
      },
      {
        question: 'Which internal layer runs your `@app.exception_handler` functions?',
        options: ['ServerErrorMiddleware', 'ExceptionMiddleware', 'Uvicorn', 'The router'],
        answer: 1,
        explanation: 'ExceptionMiddleware (inside your middleware) maps exceptions such as HTTPException to handlers. ServerErrorMiddleware is the last-resort 500 layer.',
      },
      {
        question: 'Can a middleware return a response without calling `call_next`?',
        options: ['No, it is required', 'Yes — the inner layers and endpoint then never run', 'Only for GET requests', 'Only in debug mode'],
        answer: 1,
        explanation: 'Short-circuiting is how TrustedHostMiddleware rejects bad hosts and how CORSMiddleware answers preflight requests.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'custom-middleware',
    moduleId: 'm11',
    groupId: 'm11-basics',
    title: 'Custom Middleware with @app.middleware("http")',
    summary: 'Write your own middleware as a decorated async function: run code before and after every request and share data via request.state.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['what-is-middleware', 'python-decorators', 'python-async-await'],
    related: ['basehttpmiddleware', 'pure-asgi-middleware', 'middleware-execution-order', 'request-logging-middleware', 'timing-middleware'],
    keywords: ['@app.middleware', 'call_next', 'request.state', 'request id', 'X-Request-ID', 'custom header'],
    learningObjectives: [
      'Write an HTTP middleware with @app.middleware("http")',
      'Modify response headers after the endpoint runs',
      'Pass data from middleware to endpoints with request.state',
      'Return an early response to block a request',
    ],
    what:
      "`@app.middleware(\"http\")` turns an `async def` function into middleware. The function always has the same shape: it receives `request` and `call_next`, optionally does something, awaits `call_next(request)` to get the response, optionally changes it, and returns it.",
    why:
      "It is the quickest way to add app-wide behaviour — a request id, a custom header, a simple maintenance switch — in a few lines, without learning ASGI internals.",
    how:
      "1. FastAPI wraps your function in Starlette's `BaseHTTPMiddleware` and adds it to the middleware stack.\n2. For each HTTP request it calls your function with a `Request` object and `call_next`.\n3. Code before `await call_next(request)` runs on the way in. You can store values on `request.state` (a free-form object attached to this one request).\n4. `call_next` runs the rest of the app and gives you a `Response`.\n5. You can edit `response.headers`, then return it — or return a completely different response.",
    when:
      'Quick, app-wide tweaks: request ids, custom headers, simple logging/timing, maintenance mode, blocking a path prefix.',
    whenNot:
      'When you need configuration options or reuse across projects (use a `BaseHTTPMiddleware` class), maximum performance or streaming/websocket support (use a pure ASGI middleware), or per-route logic (use dependencies).',
    where:
      'Startups and internal tools often have a `middleware.py` with 2–3 of these functions: request id, timing, and a maintenance flag.',
    analogy:
      'A stamp machine at the post office: every letter that goes in gets a tracking number stamped on it, and every reply that comes out gets the same number stamped on the envelope.',
    explanation: [
      {
        heading: 'The anatomy',
        body: "```python\n@app.middleware(\"http\")          # only \"http\" is supported here\nasync def name(request, call_next):\n    ...                            # before\n    response = await call_next(request)\n    ...                            # after\n    return response\n```",
      },
      {
        heading: 'Sharing data with request.state',
        body: '`request.state` is an empty object you can attach attributes to (`request.state.request_id = "abc"`). The same `Request` data is visible to the endpoint if it declares a `request: Request` parameter. Use it sparingly — dependencies are usually clearer.',
      },
      {
        heading: 'Blocking a request early',
        body: "```python\n@app.middleware(\"http\")\nasync def maintenance(request: Request, call_next):\n    if MAINTENANCE_MODE and request.url.path != \"/health\":\n        return JSONResponse({\"detail\": \"Down for maintenance\"}, status_code=503)\n    return await call_next(request)\n```\nThe endpoint never runs for blocked requests.",
      },
    ],
    syntax: '@app.middleware("http")\nasync def my_mw(request: Request, call_next):\n    response = await call_next(request)\n    response.headers["X-Something"] = "value"\n    return response',
    examples: [
      {
        id: 'custom-mw-request-id',
        title: 'Request-ID middleware + a reusable class',
        language: 'python',
        filename: 'main.py',
        description: 'A function middleware generates a request id, shares it via `request.state`, and returns it in a header. A second, class-based middleware (see next topic) adds an app version header.',
        code: `import uuid

from fastapi import FastAPI, Request
from starlette.middleware.base import BaseHTTPMiddleware

app = FastAPI()


# Style 1: a decorated function
@app.middleware("http")
async def add_request_id(request: Request, call_next):
    request_id = str(uuid.uuid4())[:8]
    request.state.request_id = request_id  # share data with the endpoint
    response = await call_next(request)
    response.headers["X-Request-ID"] = request_id
    return response


# Style 2: a BaseHTTPMiddleware class (reusable, configurable)
class AppVersionMiddleware(BaseHTTPMiddleware):
    def __init__(self, app, version: str):
        super().__init__(app)
        self.version = version

    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers["X-App-Version"] = self.version
        return response


app.add_middleware(AppVersionMiddleware, version="1.4.2")


@app.get("/hello")
def hello(request: Request):
    return {"message": "hi", "request_id": request.state.request_id}`,
        lineByLine: [
          { lines: '10-11', text: 'A function middleware registered with the decorator.' },
          { lines: '12', text: 'Generate a short random id for this request.' },
          { lines: '13', text: 'Store it on `request.state` so the endpoint can read it.' },
          { lines: '14-16', text: 'Let the app run, then echo the id in a response header so clients and logs can correlate.' },
          { lines: '20-28', text: 'The same idea as a class: `dispatch` replaces the function body, and `__init__` accepts configuration (`version`).' },
          { lines: '31', text: '`add_middleware(Class, **options)` registers the class and passes the options to `__init__`.' },
          { lines: '34-36', text: 'The endpoint reads the id from `request.state`.' },
        ],
        executionSteps: [
          'The request enters `AppVersionMiddleware` (added last → outermost), which calls inward.',
          '`add_request_id` creates an id, stores it on `request.state`, calls inward.',
          '`hello()` returns the id inside the JSON body.',
          '`add_request_id` adds `X-Request-ID` on the way out.',
          '`AppVersionMiddleware` adds `X-App-Version` and the response is sent.',
        ],
        run: 'fastapi dev main.py',
        request: 'GET /hello',
        output: `200 {'message': 'hi', 'request_id': '04ed4b2c'}
X-Request-ID: 04ed4b2c
X-App-Version: 1.4.2`,
        outputNote: 'Captured with TestClient (FastAPI 0.165). The request id is random and differs on every request.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Writing `@app.middleware("https")` or `@app.middleware()`.',
        why: 'The only supported middleware type for the decorator is `"http"`.',
        fix: 'Always use `@app.middleware("http")` (it handles both HTTP and HTTPS traffic).',
      },
      {
        mistake: 'Reading `await request.body()` in middleware for logging.',
        why: 'It loads the entire body into memory for every request (huge uploads!) and adds latency.',
        fix: 'Log method, path, status and timing only; log bodies in specific endpoints if really needed.',
      },
      {
        mistake: 'Using blocking calls (`time.sleep`, `requests.get`) inside the async middleware.',
        why: 'The middleware runs on the event loop; blocking it freezes every request (see m13).',
        fix: 'Use async libraries (`httpx.AsyncClient`, `asyncio.sleep`) or `run_in_threadpool`.',
      },
    ],
    bestPractices: [
      'Name middleware after what it does (`add_request_id`, `log_requests`).',
      'Prefix custom headers clearly (`X-Request-ID`, `X-Process-Time`).',
      'Keep middleware code tiny; move logic into helper functions you can unit-test.',
    ],
    realWorld:
      'When a customer reports "my checkout failed", support asks for the `X-Request-ID` shown in the browser dev tools. Engineers search the logs for that id and see every log line from that request across the API — a pattern used by Stripe, GitHub and most large APIs.',
    quiz: [
      {
        question: 'How does an endpoint read a value that middleware stored with `request.state.user_agent = ...`?',
        options: ['It is passed as a keyword argument automatically', 'Declare `request: Request` and read `request.state.user_agent`', 'Through `os.environ`', 'It cannot'],
        answer: 1,
        explanation: 'The endpoint receives the same request; `request.state` holds whatever the middleware attached.',
      },
      {
        question: 'What happens if a middleware returns `JSONResponse(..., status_code=503)` without calling `call_next`?',
        options: ['The endpoint runs anyway', 'The client gets the 503 and the endpoint never runs', 'FastAPI raises an error', 'The response is ignored'],
        answer: 1,
        explanation: 'Returning early short-circuits the stack — useful for maintenance mode or blocking requests.',
      },
      {
        question: 'Which argument is NOT part of a decorator middleware signature?',
        options: ['request', 'call_next', 'response', 'None — all are required'],
        answer: 2,
        explanation: 'The signature is `(request, call_next)`. You get the response by awaiting `call_next(request)`.',
      },
    ],
    challenge: {
      title: 'Maintenance mode',
      description: 'Write middleware that returns 503 `{"detail": "Down for maintenance"}` for every path except `/health` when a global `MAINTENANCE = True`.',
      starterCode: 'from fastapi import FastAPI, Request\nfrom fastapi.responses import JSONResponse\n\nMAINTENANCE = True\napp = FastAPI()\n\n\n@app.get("/health")\ndef health():\n    return {"status": "ok"}\n',
      hints: ['Check `request.url.path`.', 'Return a JSONResponse early instead of calling `call_next`.'],
      solution: `from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

MAINTENANCE = True
app = FastAPI()


@app.middleware("http")
async def maintenance_mode(request: Request, call_next):
    if MAINTENANCE and request.url.path != "/health":
        return JSONResponse({"detail": "Down for maintenance"}, status_code=503)
    return await call_next(request)


@app.get("/health")
def health():
    return {"status": "ok"}`,
      solutionExplanation: 'The early return short-circuits the stack, but `/health` still passes so load balancers keep seeing the instance as alive.',
    },
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'basehttpmiddleware',
    moduleId: 'm11',
    groupId: 'm11-basics',
    title: 'Class-Based Middleware with BaseHTTPMiddleware (and Its Limitations)',
    summary: 'Subclass BaseHTTPMiddleware to build reusable, configurable middleware — and know the trade-offs that come with it.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['custom-middleware', 'python-classes-oop'],
    related: ['pure-asgi-middleware', 'middleware-execution-order', 'starlette'],
    keywords: ['BaseHTTPMiddleware', 'dispatch', 'add_middleware', 'contextvars', 'limitations', 'starlette middleware'],
    learningObjectives: [
      'Write a BaseHTTPMiddleware subclass with a dispatch method',
      'Pass configuration through add_middleware keyword arguments',
      'Explain the known limitations of BaseHTTPMiddleware',
    ],
    what:
      "`BaseHTTPMiddleware` is a Starlette base class. You subclass it and implement one method, `async def dispatch(self, request, call_next)`, which works exactly like a `@app.middleware(\"http\")` function. In fact, the decorator is just a shortcut that wraps your function in `BaseHTTPMiddleware`.",
    why:
      "A class can take **configuration** in `__init__` (an allowed list, a header name, a version string), can be **reused** across several apps or published in a package, and keeps related helper methods together.",
    how:
      "1. Create `class MyMiddleware(BaseHTTPMiddleware)`.\n2. Optionally accept options in `__init__(self, app, **options)` and call `super().__init__(app)`.\n3. Implement `async def dispatch(self, request, call_next)`.\n4. Register with `app.add_middleware(MyMiddleware, option=value)`. Starlette creates the instance once when the app starts, passing your options.",
    when:
      'Reusable middleware that needs options and works with the simple request → response model: headers, logging, simple auth gates, request ids.',
    whenNot:
      "Avoid it when you need: **streaming** large responses efficiently, **WebSocket** support, setting `contextvars` that outer code must see, or the lowest possible overhead. Write a pure ASGI middleware instead.",
    where:
      'Many third-party packages (e.g. request-id and Prometheus metrics middleware) started as BaseHTTPMiddleware subclasses before moving to pure ASGI for performance.',
    analogy:
      'The decorator middleware is a sticky note with instructions; a BaseHTTPMiddleware class is a printed form with blanks you fill in (the options) — reusable in every office.',
    explanation: [
      {
        heading: 'Known limitations of BaseHTTPMiddleware',
        body: "- **Only HTTP**: it ignores WebSocket connections and lifespan events.\n- **Extra overhead**: it wraps the inner app in extra tasks and memory streams, so it is slower than pure ASGI middleware.\n- **contextvars do not propagate outward**: a `ContextVar` set inside the endpoint is not visible in `dispatch` after `call_next` (demo below).\n- **Response is opaque**: you get a streaming response object; reading the body to modify it means consuming the stream yourself.\n\nFor most apps these do not matter. For high-traffic or streaming apps, prefer pure ASGI middleware.",
      },
      {
        heading: 'Demo: the contextvars limitation',
        body: "```python\nuser_var = ContextVar(\"user\", default=\"unset\")\n\n@app.middleware(\"http\")          # BaseHTTPMiddleware under the hood\nasync def read_after(request, call_next):\n    response = await call_next(request)\n    print(\"middleware sees after call_next:\", user_var.get())\n    return response\n\n@app.get(\"/\")\nasync def ep():\n    user_var.set(\"alice\")\n    return {}\n```\nReal output (Starlette 1.10): `middleware sees after call_next: unset` — the value set in the endpoint is lost.",
      },
    ],
    syntax: 'class MyMiddleware(BaseHTTPMiddleware):\n    async def dispatch(self, request, call_next):\n        response = await call_next(request)\n        return response\n\napp.add_middleware(MyMiddleware)',
    examples: [
      {
        id: 'basehttp-blocklist',
        title: 'A configurable IP blocklist middleware',
        language: 'python',
        filename: 'main.py',
        description: 'The class receives a list of blocked client IPs as an option. TestClient reports its client host as "testclient", so we block that name to demonstrate.',
        code: `from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware


class BlocklistMiddleware(BaseHTTPMiddleware):
    def __init__(self, app, blocked: list[str]):
        super().__init__(app)
        self.blocked = set(blocked)

    async def dispatch(self, request: Request, call_next):
        client_ip = request.client.host if request.client else ""
        if client_ip in self.blocked:
            return JSONResponse({"detail": "Your IP is blocked"}, status_code=403)
        return await call_next(request)


def make_app(blocked: list[str]) -> FastAPI:
    app = FastAPI()
    app.add_middleware(BlocklistMiddleware, blocked=blocked)

    @app.get("/")
    def home():
        return {"ok": True}

    return app


strict_app = make_app(blocked=["testclient"])   # TestClient's client host is "testclient"
open_app = make_app(blocked=["10.0.0.66"])`,
        lineByLine: [
          { lines: '6-9', text: 'Accept the option `blocked`, call the parent constructor, and store the list as a set for fast lookups.' },
          { lines: '11-15', text: '`dispatch` checks the client host and short-circuits with 403 if it is blocked; otherwise it continues inward.' },
          { lines: '18-26', text: 'A small factory builds an app with the middleware configured by keyword argument.' },
          { lines: '29-30', text: 'The same class, two different configurations.' },
        ],
        executionSteps: [
          'At startup Starlette builds `BlocklistMiddleware(app, blocked=[...])` once per app.',
          'For every request, `dispatch` reads `request.client.host`.',
          'Blocked → returns 403 immediately; the endpoint never runs.',
          'Not blocked → `call_next` runs the endpoint and the 200 response is returned.',
        ],
        run: 'fastapi dev main.py',
        request: 'GET /   (sent by TestClient, client host "testclient")',
        output: `strict_app -> 403 {"detail":"Your IP is blocked"}
open_app   -> 200 {"ok":true}`,
        outputNote: 'Captured with TestClient (FastAPI 0.165). In production `request.client.host` is the real IP (or the proxy IP — see proxy headers in m16).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Forgetting `super().__init__(app)` in a custom `__init__`.',
        why: 'The base class never stores the inner app, so `call_next` fails.',
        fix: 'Always call `super().__init__(app)` first.',
      },
      {
        mistake: 'Creating the middleware instance yourself: `app.add_middleware(MyMiddleware(app))`.',
        why: '`add_middleware` expects the **class** and builds the instance itself.',
        fix: 'Pass the class and options: `app.add_middleware(MyMiddleware, option=1)`.',
      },
      {
        mistake: 'Using BaseHTTPMiddleware for streaming downloads or server-sent events at scale.',
        why: 'The extra wrapping adds overhead per chunk.',
        fix: 'Use a pure ASGI middleware for streaming-heavy apps.',
      },
    ],
    bestPractices: [
      'Use classes for middleware that needs options or will be reused.',
      'Keep `dispatch` short; put logic in normal methods.',
      'Know the limitations and switch to pure ASGI when performance or streaming matters.',
    ],
    realWorld:
      'A SaaS company ships an internal Python package `company-middleware` with `RequestIdMiddleware` and `AuditMiddleware(service_name=...)`. Every team adds them to their FastAPI service with one line each, configured with their own service name.',
    quiz: [
      {
        question: 'Which method must a BaseHTTPMiddleware subclass implement?',
        options: ['__call__', 'dispatch', 'handle', 'process_request'],
        answer: 1,
        explanation: '`dispatch(self, request, call_next)` is the hook BaseHTTPMiddleware calls for every HTTP request.',
      },
      {
        question: 'How do you pass options to a middleware class?',
        options: ['Global variables only', 'As keyword arguments to `app.add_middleware(Cls, key=value)`', 'Through request.state', 'Through environment variables only'],
        answer: 1,
        explanation: '`add_middleware` forwards keyword arguments to the class constructor.',
      },
      {
        question: 'Which is a real limitation of BaseHTTPMiddleware?',
        options: ['It cannot add headers', 'It does not handle WebSocket connections', 'It cannot return early', 'It only works with def endpoints'],
        answer: 1,
        explanation: 'It only handles HTTP. It also adds overhead and does not propagate contextvars outward.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'pure-asgi-middleware',
    moduleId: 'm11',
    groupId: 'm11-basics',
    title: 'Pure ASGI Middleware',
    summary: 'The lowest-level, fastest form of middleware: a class with __call__(scope, receive, send) that works for HTTP, streaming and WebSockets.',
    kind: 'pattern',
    difficulty: 'advanced',
    estimatedMinutes: 20,
    prerequisites: ['basehttpmiddleware', 'what-is-asgi'],
    related: ['middleware-execution-order', 'streaming-responses', 'websockets'],
    keywords: ['ASGI middleware', 'scope', 'receive', 'send', 'send_wrapper', 'MutableHeaders', 'http.response.start'],
    learningObjectives: [
      'Describe the ASGI call signature (scope, receive, send)',
      'Write a pure ASGI middleware that adds response headers',
      'Pass non-HTTP traffic (websocket, lifespan) through untouched',
    ],
    what:
      "**ASGI** (Asynchronous Server Gateway Interface) is the contract between servers like Uvicorn and apps like FastAPI. An ASGI app is just an async callable `app(scope, receive, send)`:\n\n- `scope` — a dict describing the connection (`type`, `method`, `path`, `headers`…)\n- `receive` — an async function to read incoming messages (request body chunks)\n- `send` — an async function to send outgoing messages (`http.response.start` with status + headers, then `http.response.body` chunks)\n\nA *pure ASGI middleware* is an ASGI app that wraps another ASGI app.",
    why:
      'It has none of BaseHTTPMiddleware\'s limitations: no extra tasks, works with streaming responses chunk by chunk, can handle WebSockets, and contextvars behave normally. All of Starlette\'s built-in middleware (CORS, GZip, TrustedHost) are written this way.',
    how:
      "1. `__init__(self, app)` stores the inner app.\n2. `__call__(self, scope, receive, send)` is called once per connection.\n3. If `scope[\"type\"] != \"http\"`, pass through: `await self.app(scope, receive, send)`.\n4. To modify the response, wrap `send` in your own `send_wrapper(message)` that edits the `http.response.start` message (status/headers) before forwarding it.\n5. Call the inner app with your wrapper: `await self.app(scope, receive, send_wrapper)`.",
    when:
      'High-traffic APIs, streaming responses, WebSocket-aware middleware, reusable libraries, or whenever you hit a BaseHTTPMiddleware limitation.',
    whenNot:
      'For quick app-specific tweaks the decorator is simpler and more readable. Do not reach for ASGI first as a beginner.',
    where:
      "Starlette's own `CORSMiddleware`, `GZipMiddleware`, `TrustedHostMiddleware`; OpenTelemetry's ASGI instrumentation; Sentry's ASGI integration.",
    analogy:
      'BaseHTTPMiddleware is ordering from a menu (convenient, fixed options). Pure ASGI is walking into the kitchen: more work, but full control over every ingredient as it goes out.',
    explanation: [
      {
        heading: 'The messages a response is made of',
        body: "An HTTP response is sent as messages:\n\n```text\n{\"type\": \"http.response.start\", \"status\": 200, \"headers\": [(b\"content-type\", b\"application/json\"), ...]}\n{\"type\": \"http.response.body\", \"body\": b'{\"ok\":true}', \"more_body\": False}\n```\n\nTo add a header you only need to touch the first message. `starlette.datastructures.MutableHeaders(scope=message)` gives you a friendly dict-like view of those raw byte pairs.",
      },
      {
        heading: 'Always pass through what you do not handle',
        body: 'The lifespan protocol (startup/shutdown) and WebSockets flow through the same middleware. If you forget the `scope["type"]` check and assume HTTP, your app may fail to start or break WebSockets.',
      },
    ],
    syntax: 'class MyASGIMiddleware:\n    def __init__(self, app):\n        self.app = app\n\n    async def __call__(self, scope, receive, send):\n        if scope["type"] != "http":\n            await self.app(scope, receive, send)\n            return\n        ...\n        await self.app(scope, receive, send_wrapper)',
    examples: [
      {
        id: 'asgi-security-headers',
        title: 'Security headers as pure ASGI middleware',
        language: 'python',
        filename: 'main.py',
        description: 'Adds two common security headers to every HTTP response without using BaseHTTPMiddleware.',
        code: `from fastapi import FastAPI
from starlette.datastructures import MutableHeaders
from starlette.types import ASGIApp, Message, Receive, Scope, Send


class SecurityHeadersMiddleware:
    """Pure ASGI middleware: no BaseHTTPMiddleware, works with streaming too."""

    def __init__(self, app: ASGIApp):
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send):
        if scope["type"] != "http":  # ignore websocket / lifespan
            await self.app(scope, receive, send)
            return

        async def send_wrapper(message: Message):
            if message["type"] == "http.response.start":
                headers = MutableHeaders(scope=message)
                headers["X-Content-Type-Options"] = "nosniff"
                headers["X-Frame-Options"] = "DENY"
            await send(message)

        await self.app(scope, receive, send_wrapper)


app = FastAPI()
app.add_middleware(SecurityHeadersMiddleware)


@app.get("/")
def home():
    return {"ok": True}`,
        lineByLine: [
          { lines: '2-3', text: '`MutableHeaders` edits raw ASGI headers; `starlette.types` gives type hints for the ASGI pieces.' },
          { lines: '9-10', text: 'Store the inner ASGI app (the next layer).' },
          { lines: '12', text: 'Called once per connection with the ASGI triple.' },
          { lines: '13-15', text: 'Pass non-HTTP traffic (lifespan, websocket) straight through.' },
          { lines: '17-22', text: 'Wrap `send`: when the response headers message goes out, add two security headers, then forward it.' },
          { lines: '24', text: 'Run the inner app, giving it our wrapped `send`.' },
          { lines: '28', text: 'Registered exactly like any other middleware.' },
        ],
        executionSteps: [
          'Uvicorn calls the middleware with an HTTP scope.',
          'The middleware calls the inner app with `send_wrapper`.',
          'The endpoint returns `{"ok": true}`; Starlette sends `http.response.start`.',
          '`send_wrapper` intercepts it, adds `X-Content-Type-Options` and `X-Frame-Options`, and forwards it.',
          'The body message passes through unchanged.',
        ],
        run: 'fastapi dev main.py',
        request: 'GET /',
        output: `200 {'ok': True}
x-content-type-options: nosniff
x-frame-options: DENY`,
        outputNote: 'Captured with TestClient (FastAPI 0.165). httpx lower-cases header names when printing.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Not checking `scope["type"]`.',
        why: 'Lifespan and WebSocket messages have different shapes; treating them as HTTP crashes startup or sockets.',
        fix: 'Pass through anything that is not `"http"` (unless you intentionally handle it).',
      },
      {
        mistake: 'Modifying headers in the `http.response.body` message.',
        why: 'Headers are already sent with `http.response.start`; changing them later has no effect.',
        fix: 'Only touch headers when `message["type"] == "http.response.start"`.',
      },
    ],
    bestPractices: [
      'Use pure ASGI for reusable, performance-sensitive or streaming-aware middleware.',
      'Use `MutableHeaders` instead of manipulating raw byte tuples by hand.',
      'Type-hint with `starlette.types` (`Scope`, `Receive`, `Send`, `Message`).',
    ],
    realWorld:
      'An LLM chat API streams tokens with server-sent events. Its BaseHTTPMiddleware-based logging added noticeable per-chunk overhead; rewriting it as pure ASGI middleware (only wrapping `send` to record the status code) restored smooth streaming.',
    quiz: [
      {
        question: 'Which three arguments does an ASGI app receive?',
        options: ['request, response, next', 'scope, receive, send', 'app, request, call_next', 'environ, start_response, body'],
        answer: 1,
        explanation: 'ASGI apps are `async def app(scope, receive, send)`. (`environ, start_response` is the older WSGI interface.)',
      },
      {
        question: 'To add a response header in pure ASGI middleware you modify…',
        options: ['the scope', 'the `http.response.start` message in a send wrapper', 'the `http.response.body` message', 'request.state'],
        answer: 1,
        explanation: 'Status and headers travel in `http.response.start`; you intercept it in a wrapped `send`.',
      },
      {
        question: 'Why check `scope["type"] != "http"` first?',
        options: ['To speed up GET requests', 'To pass lifespan and WebSocket traffic through untouched', 'Because HTTPS has a different type', 'It is optional style'],
        answer: 1,
        explanation: 'Middleware also receives lifespan and websocket scopes; mishandling them breaks startup or sockets.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'middleware-execution-order',
    moduleId: 'm11',
    groupId: 'm11-basics',
    title: 'Middleware Execution Order',
    summary: 'The LAST middleware you add becomes the OUTERMOST layer and runs FIRST on the request — proven with real output.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['custom-middleware'],
    related: ['middleware-request-lifecycle', 'cors', 'error-handling-middleware', 'pure-asgi-middleware'],
    keywords: ['middleware order', 'stack', 'add_middleware order', 'onion', 'outermost', 'user_middleware'],
    learningObjectives: [
      'Predict the order middleware runs in',
      'Explain why the last added is the outermost',
      'Decide where to place CORS, error handling and logging in the stack',
    ],
    what:
      "When you register several middleware, they form **layers**. Each new one (via `app.add_middleware(...)` or `@app.middleware(\"http\")`) is wrapped **around** the existing ones. So the **last added** is the **outermost** layer: it runs **first** on the request and **last** on the response.",
    why:
      "Order changes behaviour. If CORS is *inside* an error middleware, error responses may lack CORS headers and the browser hides the real error. If timing is inside compression, you do not measure compression time. You must know the order to place things correctly.",
    how:
      "Starlette keeps a list `app.user_middleware`. `add_middleware` **inserts at position 0** (the front). When the app starts, it builds the stack from that list: the first item in the list wraps everything else. Result: register A, then B, then C → list is `[C, B, A]` → request flows C → B → A → endpoint → A → B → C.",
    when:
      'Every time you add more than one middleware. Read your `add_middleware` calls bottom-to-top to know the request order.',
    where:
      'Typical production order (outermost first): error/timing/logging → CORS → TrustedHost → GZip → your app. In code that means adding them in reverse: GZip first, CORS near the end, logging last.',
    analogy:
      'Putting on coats: the last coat you put on is the outermost one — and it is the first thing the rain (the request) hits.',
    explanation: [
      {
        heading: 'Reading the order from your code',
        body: "```python\napp.add_middleware(A)   # added 1st -> innermost\napp.add_middleware(B)\napp.add_middleware(C)   # added last -> outermost, runs first\n```\nRequest: **C → B → A → endpoint**. Response: **A → B → C**.",
      },
      {
        heading: 'Decorator middleware follow the same rule',
        body: 'Each `@app.middleware("http")` call also inserts at the front. The function defined **lower** in the file is added later and therefore runs **first**. Mixing decorators and `add_middleware` still follows "last registered = outermost".',
      },
      {
        heading: 'Where FastAPI\'s own layers go',
        body: 'Whatever you add, `ServerErrorMiddleware` is always outside all of yours and `ExceptionMiddleware` is always inside all of yours.',
      },
    ],
    visual: {
      type: 'sequence',
      title: 'Three middleware added in order: first, second, third',
      caption: 'The last added ("third") is outermost.',
      actors: [
        { id: 'client', label: 'Client', icon: 'Globe', color: 'sky' },
        { id: 'third', label: 'third added', icon: 'Layers', color: 'lime' },
        { id: 'second', label: 'second added', icon: 'Layers', color: 'teal' },
        { id: 'first', label: 'first added', icon: 'Layers', color: 'emerald' },
        { id: 'ep', label: 'Endpoint', icon: 'FunctionSquare', color: 'amber' },
      ],
      steps: [
        { from: 'client', to: 'third', label: 'GET /', detail: 'The request hits the outermost layer — the middleware added last.' },
        { from: 'third', to: 'second', label: 'call inner app', detail: '"third added: before" is printed, then it passes the request inward.' },
        { from: 'second', to: 'first', label: 'call inner app', detail: '"second added: before" is printed.' },
        { from: 'first', to: 'ep', label: 'call endpoint', detail: '"first added: before" is printed — the first-added middleware is innermost.' },
        { from: 'ep', to: 'first', label: '200 response', detail: 'The endpoint returns; "first added: after" prints first on the way out.' },
        { from: 'first', to: 'second', label: 'response', detail: '"second added: after".' },
        { from: 'second', to: 'third', label: 'response', detail: '"third added: after".' },
        { from: 'third', to: 'client', label: '200 OK', detail: 'The outermost layer finishes last and the response reaches the client.' },
      ],
    },
    examples: [
      {
        id: 'mw-order-decorators',
        title: 'Two decorator middleware: which runs first?',
        language: 'python',
        filename: 'main.py',
        description: 'A is defined first, B second. B was registered last, so B is outermost.',
        code: `from fastapi import FastAPI, Request

app = FastAPI()


@app.middleware("http")
async def middleware_a(request: Request, call_next):
    print("A: before")
    response = await call_next(request)
    print("A: after")
    return response


@app.middleware("http")
async def middleware_b(request: Request, call_next):
    print("B: before")
    response = await call_next(request)
    print("B: after")
    return response


@app.get("/")
def home():
    print("   endpoint runs")
    return {"ok": True}`,
        lineByLine: [
          { lines: '6-11', text: 'Middleware A is registered first → it becomes the inner layer.' },
          { lines: '14-19', text: 'Middleware B is registered second → it is wrapped around A → outermost.' },
          { lines: '22-25', text: 'The endpoint prints when it runs.' },
        ],
        executionSteps: [
          'B (outermost) prints "B: before" and calls inward.',
          'A prints "A: before" and calls inward.',
          'The endpoint runs.',
          'A prints "A: after", then B prints "B: after".',
        ],
        run: 'fastapi dev main.py',
        request: 'GET /',
        output: `B: before
A: before
   endpoint runs
A: after
B: after
{'ok': True}`,
        outputNote: 'Real output with FastAPI 0.165 / Starlette 1.10 using TestClient.',
      },
      {
        id: 'mw-order-add-middleware',
        title: 'add_middleware three times, and the user_middleware list',
        language: 'python',
        filename: 'order.py',
        description: 'A tiny pure-ASGI middleware that prints its name, added three times. We also print `app.user_middleware` to see Starlette\'s internal order.',
        code: `from fastapi import FastAPI
from starlette.types import ASGIApp, Receive, Scope, Send


class Tag:
    """A tiny pure-ASGI middleware that prints its name."""

    def __init__(self, app: ASGIApp, name: str):
        self.app = app
        self.name = name

    async def __call__(self, scope: Scope, receive: Receive, send: Send):
        if scope["type"] == "http":
            print(f"{self.name}: before")
        await self.app(scope, receive, send)
        if scope["type"] == "http":
            print(f"{self.name}: after")


app = FastAPI()
app.add_middleware(Tag, name="first added")
app.add_middleware(Tag, name="second added")
app.add_middleware(Tag, name="third added")


@app.get("/")
def home():
    print("   endpoint runs")
    return {"ok": True}


if __name__ == "__main__":
    from fastapi.testclient import TestClient

    TestClient(app).get("/")
    print([m.kwargs["name"] for m in app.user_middleware])`,
        lineByLine: [
          { lines: '5-17', text: 'A pure ASGI middleware that prints before and after the inner app runs.' },
          { lines: '21-23', text: 'Register three instances in order: first, second, third.' },
          { lines: '35', text: '`app.user_middleware` is the list Starlette builds the stack from — first item = outermost.' },
        ],
        run: 'python order.py',
        output: `third added: before
second added: before
first added: before
   endpoint runs
first added: after
second added: after
third added: after
['third added', 'second added', 'first added']`,
        outputNote: 'Real output with Starlette 1.10. `add_middleware` inserts at index 0, so the list is reversed.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Adding `CORSMiddleware` first and an error-catching middleware afterwards.',
        why: 'The error middleware is then outside CORS; the 500 response it builds never passes through CORS, so the browser blocks it and shows a misleading "CORS error".',
        fix: 'Add CORSMiddleware **last** so it is outermost (or at least outside anything that builds responses).',
      },
      {
        mistake: 'Assuming the order in the file equals execution order.',
        why: 'It is the reverse: last registered runs first.',
        fix: 'Read registrations bottom-to-top, or print `app.user_middleware`.',
      },
    ],
    bestPractices: [
      'Register middleware in one place (e.g. `setup_middleware(app)`) so the order is visible.',
      'Put CORS outermost (add it last) so every response — including errors — gets CORS headers.',
      'Put timing/logging outside compression if you want total time.',
      'Add a comment like `# added last = runs first` next to your registrations.',
    ],
    realWorld:
      'A frontend team saw "CORS error" in the browser for a request that actually crashed with a 500. The backend had a custom error middleware added after CORSMiddleware, making it the outer layer, so its 500 responses lacked CORS headers. Moving `add_middleware(CORSMiddleware, ...)` to the end revealed the real 500 error.',
    quiz: [
      {
        question: 'You call `app.add_middleware(X)` then `app.add_middleware(Y)`. Which runs first on an incoming request?',
        options: ['X', 'Y', 'Both at the same time', 'It is random'],
        answer: 1,
        explanation: 'Y was added last, so it wraps X and is the outermost layer.',
      },
      {
        question: 'On the way OUT (response), which order do X and Y run their "after" code?',
        options: ['X then Y', 'Y then X', 'Only Y runs', 'Only X runs'],
        answer: 0,
        explanation: 'The inner layer (X) finishes first, then the outer layer (Y).',
      },
      {
        question: 'Why should CORSMiddleware usually be added last?',
        options: ['It is faster that way', 'So it is outermost and adds CORS headers to every response, including errors from other middleware', 'FastAPI requires it', 'It must run after the endpoint'],
        answer: 1,
        explanation: 'Being outermost ensures every response passes through it on the way out.',
      },
    ],
  },
];
