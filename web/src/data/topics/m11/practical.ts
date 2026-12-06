import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'request-logging-middleware',
    moduleId: 'm11',
    groupId: 'm11-practical',
    title: 'Request Logging Middleware',
    summary: 'Log one clean line per request — client, method, path, status and duration — for every request, including 404s and 422s.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['custom-middleware'],
    related: ['timing-middleware', 'logging-errors', 'error-handling-middleware'],
    keywords: ['access log', 'request logging', 'logging module', 'structured logging', 'observability', 'audit'],
    learningObjectives: [
      'Write middleware that logs every request with Python\'s logging module',
      'Include status code and duration in the log line',
      'Know what NOT to log (passwords, tokens, bodies)',
    ],
    what:
      "**Request logging** (an *access log*) records one line per request: who called, which method and path, what status came back and how long it took. Middleware is the natural place because it sees every request and every final status code.",
    why:
      "Logs are how you answer production questions: \"Why did this user get a 500 at 14:03?\", \"Which endpoint is slow?\", \"Are we being scraped?\". Uvicorn prints a basic access log, but your own middleware can add timings, request ids and user info in a format your log system understands.",
    how:
      "1. Get a logger: `logger = logging.getLogger(\"access\")`.\n2. In middleware, record the start time and client IP.\n3. Await `call_next(request)`.\n4. Log method, path, status and duration with `logger.info(...)`.\n5. Configure logging once at startup (`logging.basicConfig` or a dict config) so the lines go to stdout, a file or a log collector.",
    when:
      'Every non-trivial API. In production, ship logs to a central system (Grafana Loki, ELK, Datadog, CloudWatch).',
    whenNot:
      'Do not log request bodies, passwords, tokens, cookies or full credit-card numbers. Do not log with `print()` in production — it has no levels, timestamps or routing.',
    where:
      'Every company backend; logs are often JSON ("structured logging") so you can search by field: `status>=500 AND path="/checkout"`.',
    analogy:
      'A building\'s visitor log book: who came in, which office they visited, when they left — one line per visit, never what they said inside.',
    explanation: [
      {
        heading: 'Use %-style arguments, not f-strings',
        body: '`logger.info("%s %s -> %s", method, path, status)` formats the message only if the log level is enabled, and log tools can group identical message templates. f-strings work, but lose both benefits.',
      },
      {
        heading: 'Structured (JSON) logs',
        body: "In production many teams log JSON:\n\n```python\nlogger.info(json.dumps({\"method\": request.method, \"path\": request.url.path,\n                        \"status\": response.status_code, \"ms\": round(ms, 1)}))\n```\nLibraries like `structlog` or `python-json-logger` make this cleaner.",
      },
      {
        heading: 'Uvicorn already logs requests',
        body: 'Uvicorn\'s access log prints lines like `INFO: 127.0.0.1:52344 - "GET /items/5 HTTP/1.1" 200 OK`. Custom middleware is useful when you need duration, request ids or a specific format; you can then disable Uvicorn\'s access log with `--no-access-log` to avoid duplicates.',
      },
    ],
    examples: [
      {
        id: 'logging-mw',
        title: 'Access-log middleware',
        language: 'python',
        filename: 'main.py',
        description: 'Logs client, method, path, status and duration for every request — including validation errors and unknown routes.',
        code: `import logging
import time

from fastapi import FastAPI, Request

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
logger = logging.getLogger("access")

app = FastAPI()


@app.middleware("http")
async def log_requests(request: Request, call_next):
    start = time.perf_counter()
    client_ip = request.client.host if request.client else "-"
    response = await call_next(request)
    ms = (time.perf_counter() - start) * 1000
    logger.info(
        '%s %s %s -> %s (%.1f ms)',
        client_ip, request.method, request.url.path, response.status_code, ms,
    )
    return response


@app.get("/items/{item_id}")
def read_item(item_id: int):
    return {"item_id": item_id}`,
        lineByLine: [
          { lines: '6', text: 'Configure logging once: level INFO and a simple format.' },
          { lines: '7', text: 'A named logger ("access") so you can filter or route these lines separately.' },
          { lines: '14-15', text: 'Record the start time and the client IP (`request.client` can be None in some setups).' },
          { lines: '16', text: 'Run the rest of the app.' },
          { lines: '17-21', text: 'Compute milliseconds and log one line using %-style arguments.' },
        ],
        executionSteps: [
          'Every request enters `log_requests` first.',
          'The app produces a 200, 422 or 404 response.',
          'The middleware logs a line with the final status and duration.',
        ],
        run: 'fastapi dev main.py',
        request: 'GET /items/5\nGET /items/abc\nGET /nope',
        output: `INFO access: testclient GET /items/5 -> 200 (1.4 ms)
INFO access: testclient GET /items/abc -> 422 (0.5 ms)
INFO access: testclient GET /nope -> 404 (0.3 ms)`,
        outputNote: 'Real output via TestClient (client host is "testclient"). The test client\'s own HTTP log lines were removed for clarity; durations vary.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Logging `await request.body()` or headers wholesale.',
        why: 'Leaks passwords, tokens and personal data into logs (a common compliance violation) and slows every request.',
        fix: 'Log only method, path, status, duration, request id and (if needed) a user id.',
      },
      {
        mistake: 'Using `print()` instead of `logging`.',
        why: 'No levels, timestamps, handlers or filtering; hard to ship to a log system.',
        fix: 'Use `logging.getLogger(__name__)` and configure handlers once.',
      },
    ],
    bestPractices: [
      'One line per request with method, path, status, duration and request id.',
      'Use named loggers and configure logging at startup.',
      'Prefer structured JSON logs in production.',
      'Never log secrets or bodies.',
    ],
    realWorld:
      'An on-call engineer gets an alert "5xx rate above 2%". Searching the access logs for `status>=500` shows all failures are `POST /checkout` taking ~30 s — pointing straight to a slow payment provider.',
    quiz: [
      {
        question: 'Why is middleware a good place for access logging?',
        options: ['It runs only for successful requests', 'It sees every request and its final status code', 'It can read the database', 'It is required by FastAPI'],
        answer: 1,
        explanation: 'Middleware wraps everything, so it even logs 404s and 422s that never reach an endpoint.',
      },
      {
        question: 'Which of these should you NOT log?',
        options: ['The path', 'The status code', 'The Authorization header value', 'The duration'],
        answer: 2,
        explanation: 'Tokens in logs can be stolen and replayed. Never log credentials.',
      },
      {
        question: 'What is an advantage of `logger.info("%s", value)` over an f-string?',
        options: ['It is required', 'Formatting is skipped when the level is disabled and templates can be grouped', 'It is shorter', 'It encrypts the value'],
        answer: 1,
        explanation: 'Lazy %-formatting saves work and keeps a stable message template for log tools.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'timing-middleware',
    moduleId: 'm11',
    groupId: 'm11-practical',
    title: 'Timing Middleware (X-Process-Time)',
    summary: 'Measure how long each request takes and return it in an X-Process-Time header — the classic first middleware.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 10,
    prerequisites: ['custom-middleware'],
    related: ['request-logging-middleware', 'cors-allowed-headers', 'async-performance'],
    keywords: ['X-Process-Time', 'latency', 'perf_counter', 'Server-Timing', 'response time', 'monitoring'],
    learningObjectives: [
      'Measure request duration with time.perf_counter',
      'Add the duration as a response header',
      'Expose the header to browsers when needed',
    ],
    what:
      "A **timing middleware** records the time before `call_next` and after it, and adds the difference to the response — traditionally as `X-Process-Time` (seconds). The `X-` prefix marks a custom, non-standard header.",
    why:
      'Latency (how long a request takes) is one of the most important health signals of an API. A header makes it visible in browser dev tools, curl and tests without any extra tooling; the same measurement can feed your logs and metrics.',
    how:
      "1. `start = time.perf_counter()` — a high-resolution clock for measuring durations (do not use `time.time()`, which can jump when the system clock changes).\n2. `response = await call_next(request)`.\n3. `elapsed = time.perf_counter() - start`.\n4. `response.headers[\"X-Process-Time\"] = f\"{elapsed:.4f}\"`.\n\nNote: for streaming responses this measures time until the response **starts**, not until the last byte is sent.",
    when:
      'Development and production debugging, performance tests, quick latency checks.',
    whenNot:
      'For serious monitoring use metrics (Prometheus histograms, OpenTelemetry traces) rather than parsing headers. Consider hiding detailed timings from public clients if they could help attackers (e.g. timing attacks on login).',
    where:
      'FastAPI\'s own documentation uses this as the canonical middleware example; many APIs return `Server-Timing` or `X-Response-Time` headers.',
    analogy:
      'A stopwatch at a restaurant: started when the order is taken, stopped when the plate leaves the kitchen, and the time is written on the receipt.',
    explanation: [
      {
        heading: 'perf_counter vs time.time',
        body: '`time.perf_counter()` is monotonic (never goes backwards) and has the best available resolution — made for measuring durations. `time.time()` is wall-clock time and can jump due to NTP corrections.',
      },
      {
        heading: 'Let the browser read it',
        body: 'JavaScript can only read custom response headers that are exposed via CORS: `CORSMiddleware(..., expose_headers=["X-Process-Time"])`.',
      },
    ],
    examples: [
      {
        id: 'timing-mw',
        title: 'X-Process-Time on a fast and a slow endpoint',
        language: 'python',
        filename: 'main.py',
        description: 'The slow endpoint sleeps 250 ms in a `def` function (running in the thread pool); the header shows the difference.',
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
          { lines: '10', text: 'Start a high-resolution timer.' },
          { lines: '11', text: 'Run the rest of the app.' },
          { lines: '12-13', text: 'Compute elapsed seconds and format with 4 decimals in a header.' },
          { lines: '22-25', text: '`time.sleep` is OK here because this is a plain `def` endpoint, which FastAPI runs in a worker thread (see m13).' },
        ],
        executionSteps: [
          'Request enters the middleware; timer starts.',
          'Endpoint runs (≈0 ms or ≈250 ms).',
          'Middleware computes the elapsed time and sets the header.',
        ],
        run: 'fastapi dev main.py',
        request: 'curl -i http://127.0.0.1:8000/slow',
        output: `/fast 200 X-Process-Time: 0.0015
/slow 200 X-Process-Time: 0.2520`,
        outputNote: 'Real output via TestClient (FastAPI 0.165). Numbers vary per machine.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using `time.time()` for durations.',
        why: 'Wall-clock time can jump (NTP sync), producing negative or wrong durations.',
        fix: 'Use `time.perf_counter()`.',
      },
      {
        mistake: 'Putting `time.sleep()` in an `async def` endpoint to "simulate" work.',
        why: 'It blocks the event loop and every other request (see the m13 experiment).',
        fix: 'Use `await asyncio.sleep()` in async code, or a plain `def` endpoint.',
      },
    ],
    bestPractices: [
      'Use perf_counter, format consistently (seconds with 4 decimals or milliseconds).',
      'Combine timing with logging so slow requests are searchable.',
      'Use proper metrics/tracing (Prometheus, OpenTelemetry) for dashboards and alerts.',
    ],
    realWorld:
      'An ML team adds X-Process-Time to its prediction API. A load test shows the header jump from 15 ms to 900 ms when batch size exceeds 64 — revealing that the model was being re-loaded under memory pressure.',
    quiz: [
      {
        question: 'Which clock should you use to measure request duration?',
        options: ['time.time()', 'datetime.now()', 'time.perf_counter()', 'time.sleep()'],
        answer: 2,
        explanation: 'perf_counter is monotonic and high-resolution, designed for measuring intervals.',
      },
      {
        question: 'Where is the elapsed time computed?',
        options: ['Before call_next', 'After await call_next(request)', 'In the endpoint', 'In Uvicorn'],
        answer: 1,
        explanation: 'You need the response to exist, so the measurement happens after call_next returns.',
      },
      {
        question: 'Browser JavaScript cannot read X-Process-Time from another origin. Fix?',
        options: ['Rename it', 'Add it to expose_headers in CORSMiddleware', 'Use allow_credentials', 'Return it in the body only'],
        answer: 1,
        explanation: 'Custom response headers must be exposed via `Access-Control-Expose-Headers`.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'error-handling-middleware',
    moduleId: 'm11',
    groupId: 'm11-practical',
    title: 'Error Handling Middleware',
    summary: 'Catch unhandled exceptions in middleware, log the full traceback, and return a clean JSON 500 — and learn why HTTPException never reaches it.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['custom-middleware', 'python-exceptions'],
    related: ['global-exception-handler', 'logging-errors', 'error-flow-in-fastapi', 'middleware-execution-order'],
    keywords: ['error middleware', 'try except', 'unhandled exception', '500', 'catch-all', 'logger.exception'],
    learningObjectives: [
      'Wrap call_next in try/except to catch crashes',
      'Return a safe JSON 500 response while logging the traceback',
      'Explain why HTTPException responses pass through as normal responses',
      'Compare error middleware with an Exception handler',
    ],
    what:
      "**Error-handling middleware** wraps `call_next` in `try/except Exception`. If any code inside the app crashes with an *unhandled* exception (a bug such as `ZeroDivisionError` or `KeyError`), the middleware logs it and returns a controlled JSON 500 response instead of a bare \"Internal Server Error\" text.",
    why:
      "Your API should always answer with a consistent JSON shape — even when it crashes — and it must never show stack traces or secrets to clients. Catching errors in one place also guarantees every crash is logged with its traceback.",
    how:
      "1. `try: return await call_next(request)`.\n2. `except Exception:` → `logger.exception(...)` (logs the message **plus** the traceback) → `return JSONResponse(status_code=500, content={...})`.\n3. `HTTPException` and validation errors are already converted to responses *inside* (by ExceptionMiddleware), so they arrive as normal 4xx responses and pass straight through.",
    when:
      'When you want catch-all behaviour that also covers errors from other middleware, or need extra context (request id, timing) around errors.',
    whenNot:
      'For most apps, `@app.exception_handler(Exception)` (module 12) is the simpler, idiomatic choice. Avoid catching exceptions only to hide them — always log them.',
    where:
      'Platform teams often ship a combined "request context" middleware that sets a request id, times the request and converts crashes into a standard error envelope.',
    analogy:
      'A safety net under a trapeze: performers (endpoints) handle their own routine mistakes (HTTPException), but if someone really falls (a bug), the net catches them and the show continues.',
    explanation: [
      {
        heading: 'Why the 403 passed through untouched',
        body: 'In the example, `/secret` raises `HTTPException(403)`. That exception is turned into a response by FastAPI\'s ExceptionMiddleware, which sits **inside** your middleware. So your `try` block receives a normal response object, not an exception. Only exceptions no handler knows about bubble up to your `except`.',
      },
      {
        heading: 'Middleware vs @app.exception_handler(Exception)',
        body: "- **Exception handler**: idiomatic, receives the exception object, integrates with FastAPI. Errors raised *inside other middleware* may bypass it.\n- **Middleware**: catches crashes from inner middleware too, but must be ordered correctly (it only catches errors from layers *inside* it).\n\nMany projects use the exception handler (m12) and keep middleware for logging/timing.",
      },
    ],
    examples: [
      {
        id: 'error-mw',
        title: 'Catch-all error middleware',
        language: 'python',
        filename: 'main.py',
        description: 'A division by zero crashes the endpoint; the middleware logs it and returns JSON. An HTTPException passes through as a normal 403.',
        code: `import logging

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse

logger = logging.getLogger("errors")
app = FastAPI()


@app.middleware("http")
async def catch_unhandled_errors(request: Request, call_next):
    try:
        return await call_next(request)
    except Exception:
        logger.exception("Unhandled error on %s %s", request.method, request.url.path)
        return JSONResponse(
            status_code=500,
            content={"error": "internal_error", "message": "Something went wrong."},
        )


@app.get("/divide")
def divide(a: int, b: int):
    return {"result": a / b}


@app.get("/secret")
def secret():
    raise HTTPException(status_code=403, detail="Forbidden")`,
        lineByLine: [
          { lines: '12-13', text: 'Try to run the rest of the app normally.' },
          { lines: '14-15', text: 'Any unhandled exception lands here. `logger.exception` logs the message AND the full traceback.' },
          { lines: '16-19', text: 'Return a safe, generic JSON 500 — no internal details for the client.' },
          { lines: '22-24', text: '`b=0` raises ZeroDivisionError — a bug nobody handled.' },
          { lines: '27-29', text: 'An expected error, converted to a 403 response before it ever reaches the middleware.' },
        ],
        executionSteps: [
          '`/divide?a=10&b=2` → 200 `{"result": 5.0}`; no exception.',
          '`/divide?a=10&b=0` → ZeroDivisionError bubbles up to the middleware, which logs the traceback and returns 500 JSON.',
          '`/secret` → HTTPException is handled inside; the middleware just sees a 403 response.',
        ],
        run: 'fastapi dev main.py',
        request: 'GET /divide?a=10&b=2\nGET /divide?a=10&b=0\nGET /secret',
        output: `/divide?a=10&b=2 -> 200 {'result': 5.0}
Unhandled error on GET /divide
Traceback (most recent call last):
  File ".../main.py", line 13, in catch_unhandled_errors
    return await call_next(request)
  ... (about 30 framework frames from starlette/fastapi/anyio omitted) ...
  File ".../main.py", line 24, in divide
    return {"result": a / b}
                      ~~^~~
ZeroDivisionError: division by zero
/divide?a=10&b=0 -> 500 {'error': 'internal_error', 'message': 'Something went wrong.'}
/secret -> 403 {'detail': 'Forbidden'}`,
        outputNote: 'Real output via TestClient (FastAPI 0.165). The traceback has been shortened (framework frames removed, paths abbreviated); the first and last frames are genuine.',
      },
    ],
    commonMistakes: [
      {
        mistake: '`except Exception: pass` or returning 500 without logging.',
        why: 'The bug becomes invisible; you get user complaints but no traceback.',
        fix: 'Always `logger.exception(...)` inside the except block.',
      },
      {
        mistake: 'Returning `str(exc)` or the traceback to the client.',
        why: 'Leaks file paths, SQL, secrets — useful to attackers.',
        fix: 'Return a generic message plus a request id; keep details in logs.',
      },
      {
        mistake: 'Expecting the middleware to catch HTTPException.',
        why: 'It is converted to a response inside; there is no exception left to catch.',
        fix: 'Inspect `response.status_code` if you need to react to 4xx responses.',
      },
    ],
    bestPractices: [
      'Log with `logger.exception` (includes traceback).',
      'Return a consistent JSON error envelope with a request id.',
      'Prefer `@app.exception_handler(Exception)` unless you specifically need middleware.',
    ],
    realWorld:
      'A payments API returns `{"error": "internal_error", "request_id": "..."}` for every crash. Customers quote the request id; engineers find the full traceback in Sentry/Datadog in seconds — and no stack trace was ever exposed publicly.',
    quiz: [
      {
        question: 'An endpoint raises HTTPException(404). What does a try/except Exception around call_next see?',
        options: ['The HTTPException', 'A normal 404 response object', 'A 500 error', 'Nothing — the request is dropped'],
        answer: 1,
        explanation: 'ExceptionMiddleware (inside yours) converts it into a response first.',
      },
      {
        question: 'Which call logs the traceback along with the message?',
        options: ['logger.info', 'logger.error without args', 'logger.exception inside an except block', 'print'],
        answer: 2,
        explanation: '`logger.exception` logs at ERROR level and appends the current exception\'s traceback.',
      },
      {
        question: 'What should the 500 response body contain?',
        options: ['The full traceback', 'The exception message with file paths', 'A generic message (and optionally a request id)', 'The database password for debugging'],
        answer: 2,
        explanation: 'Never leak internals; give clients a generic message and a reference id.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'trusted-host-middleware',
    moduleId: 'm11',
    groupId: 'm11-practical',
    title: 'Trusted Hosts (TrustedHostMiddleware)',
    summary: 'Reject requests whose Host header is not one of your domains — a cheap defence against Host-header attacks.',
    kind: 'tool',
    difficulty: 'intermediate',
    estimatedMinutes: 10,
    prerequisites: ['what-is-middleware', 'http-headers'],
    related: ['gzip-https-redirect-middleware', 'production-servers', 'cors'],
    keywords: ['TrustedHostMiddleware', 'Host header', 'allowed_hosts', 'host header injection', '400 Invalid host header'],
    learningObjectives: [
      'Explain what the Host header is and why it can be forged',
      'Configure TrustedHostMiddleware with exact and wildcard hosts',
      'Remember to allow test hosts in development',
    ],
    what:
      "Every HTTP/1.1 request carries a `Host` header saying which domain the client wants (`Host: api.myshop.com`). `TrustedHostMiddleware` checks it against `allowed_hosts` and answers **400 Invalid host header** for anything else.",
    why:
      "The Host header is set by the client and can be faked. If your app builds absolute URLs from it (password-reset links, redirects, `request.url_for`), an attacker can send `Host: evil.com` and make your app generate links pointing to their site (*Host-header injection*). It also blocks bots that hit your server by raw IP.",
    how:
      "`app.add_middleware(TrustedHostMiddleware, allowed_hosts=[\"api.myshop.com\", \"*.myshop.com\"])`.\n\n- Exact names match exactly.\n- `*.myshop.com` matches any subdomain.\n- `\"*\"` (the default) allows everything.\n- A non-matching host short-circuits with 400; your endpoints never run.",
    when:
      'Production deployments with known domain names, especially if you generate absolute URLs.',
    whenNot:
      'If a reverse proxy (Nginx, a cloud load balancer) already enforces allowed hosts, this is defence in depth rather than essential. Remember to include `localhost`/`testserver` where needed for development and tests.',
    where:
      'Django has the same idea built in (`ALLOWED_HOSTS`). FastAPI services behind Kubernetes ingresses commonly add it too.',
    analogy:
      'A mail room that only accepts letters addressed to your company name — anything addressed to someone else goes straight back.',
    explanation: [
      {
        heading: 'Host vs Origin',
        body: "- `Host` — which **server/domain** the request is addressed to (`api.myshop.com`). Checked by TrustedHostMiddleware.\n- `Origin` — which **website** the calling JavaScript came from (`https://myshop.com`). Checked by CORS.\n\nThey answer different questions, so production apps often use both.",
      },
      {
        heading: 'Configure per environment',
        body: "```python\n# settings: ALLOWED_HOSTS=api.myshop.com,*.myshop.com\nhosts = [h.strip() for h in settings.allowed_hosts.split(\",\")]\napp.add_middleware(TrustedHostMiddleware, allowed_hosts=hosts)\n```\nIn development include `localhost` and `127.0.0.1`; in tests include `testserver`.",
      },
    ],
    examples: [
      {
        id: 'trusted-host',
        title: 'Allow only your domains',
        language: 'python',
        filename: 'main.py',
        description: '`testserver` is the default host TestClient uses, so we allow it for the demo.',
        code: `from fastapi import FastAPI
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.testclient import TestClient

app = FastAPI()
app.add_middleware(
    TrustedHostMiddleware,
    allowed_hosts=["api.myshop.com", "*.myshop.com", "testserver"],
)


@app.get("/small")
def small():
    return {"msg": "tiny"}


client = TestClient(app)
for host in ("api.myshop.com", "eu.myshop.com", "evil.com"):
    r = client.get("/small", headers={"Host": host})
    print(f"Host: {host:15} -> {r.status_code} {r.text}")`,
        lineByLine: [
          { lines: '2', text: 'FastAPI re-exports Starlette\'s middleware under `fastapi.middleware.*`.' },
          { lines: '6-9', text: 'Exact domain, any subdomain, and TestClient\'s default host.' },
          { lines: '18-20', text: 'Send requests with different Host headers.' },
        ],
        run: 'python main.py',
        output: `Host: api.myshop.com  -> 200 {"msg":"tiny"}
Host: eu.myshop.com   -> 200 {"msg":"tiny"}
Host: evil.com        -> 400 Invalid host header`,
        outputNote: 'Real output, Starlette 1.10.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Forgetting `localhost`/`127.0.0.1` or `testserver`.',
        why: 'Local development or tests suddenly get 400 Invalid host header.',
        fix: 'Load allowed hosts from settings per environment.',
      },
      {
        mistake: 'Confusing TrustedHost with CORS.',
        why: 'TrustedHost checks which domain was requested (Host); CORS checks which website is calling (Origin).',
        fix: 'Use both when appropriate; they solve different problems.',
      },
    ],
    bestPractices: [
      'Set allowed hosts from configuration (e.g. `ALLOWED_HOSTS` env var).',
      'Combine with HTTPS and a reverse proxy in production.',
    ],
    realWorld:
      'A password-reset email in a startup\'s app contained `https://evil.com/reset?token=...` after an attacker sent a forged Host header to the reset endpoint. Adding TrustedHostMiddleware (and building links from a configured base URL) closed the hole.',
    quiz: [
      {
        question: 'What does TrustedHostMiddleware check?',
        options: ['The Origin header', 'The Host header', 'The client IP', 'The User-Agent'],
        answer: 1,
        explanation: 'It validates the Host header against allowed_hosts.',
      },
      {
        question: 'What response does a request with a disallowed host get?',
        options: ['403 Forbidden', '404 Not Found', '400 Invalid host header', '421 Misdirected'],
        answer: 2,
        explanation: 'Real output: `400 Invalid host header`.',
      },
      {
        question: 'Does `"*.myshop.com"` allow `eu.myshop.com`?',
        options: ['Yes', 'No', 'Only over HTTPS', 'Only with CORS'],
        answer: 0,
        explanation: 'The wildcard prefix matches subdomains (real output: 200).',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'gzip-https-redirect-middleware',
    moduleId: 'm11',
    groupId: 'm11-practical',
    title: 'GZipMiddleware and HTTPSRedirectMiddleware',
    summary: 'Compress large responses automatically, and redirect plain-HTTP requests to HTTPS.',
    kind: 'tool',
    difficulty: 'intermediate',
    estimatedMinutes: 10,
    prerequisites: ['what-is-middleware', 'http-headers'],
    related: ['trusted-host-middleware', 'production-servers', 'middleware-execution-order'],
    keywords: ['GZipMiddleware', 'compression', 'Accept-Encoding', 'Content-Encoding', 'minimum_size', 'HTTPSRedirectMiddleware', '307 redirect'],
    learningObjectives: [
      'Enable gzip compression with a sensible minimum size',
      'Understand Accept-Encoding / Content-Encoding',
      'Redirect HTTP to HTTPS and know when the proxy should do it instead',
    ],
    what:
      "- **GZipMiddleware** compresses response bodies with gzip when the client sends `Accept-Encoding: gzip` and the body is at least `minimum_size` bytes. The response gets `Content-Encoding: gzip`.\n- **HTTPSRedirectMiddleware** redirects any `http://` (or `ws://`) request to the same URL on `https://` (or `wss://`) with a **307** status.",
    why:
      'Large JSON responses (lists, reports, ML batch predictions) compress very well — often 5–10× smaller — saving bandwidth and speeding up slow connections. HTTPS-only traffic protects tokens and cookies from being read on the network.',
    how:
      "GZip: `app.add_middleware(GZipMiddleware, minimum_size=1000, compresslevel=5)`. Small responses are left alone because compressing tiny bodies costs CPU for no gain.\n\nHTTPS redirect: `app.add_middleware(HTTPSRedirectMiddleware)`. It looks at the request's scheme; if it is `http`, it returns `307 Temporary Redirect` with `Location: https://...` (307 keeps the method and body).",
    when:
      'GZip: APIs returning large JSON/text responses when no proxy compresses for you. HTTPS redirect: apps exposed directly to the internet without a proxy doing the redirect.',
    whenNot:
      "Behind Nginx/Traefik/a cloud load balancer, compression and HTTPS redirects are usually done there; doing it twice wastes CPU. **Careful:** if TLS ends at a proxy, the app sees `http` and HTTPSRedirectMiddleware would redirect forever — run Uvicorn with `--proxy-headers` (and correct `--forwarded-allow-ips`) so the original scheme is respected. Do not gzip already-compressed data (images, zip files).",
    where:
      'Analytics/report APIs returning megabytes of JSON; small deployments on a single VM with Uvicorn exposed directly.',
    analogy:
      'GZip is vacuum-packing clothes before shipping: same clothes, smaller box. HTTPS redirect is a sign on the back door: "please use the secure front entrance".',
    explanation: [
      {
        heading: 'How content negotiation works',
        body: "1. The browser sends `Accept-Encoding: gzip, deflate, br` (\"I can unzip these\").\n2. GZipMiddleware compresses the body (if big enough) and adds `Content-Encoding: gzip` and `Vary: Accept-Encoding`.\n3. The browser (or httpx) decompresses automatically — your frontend code sees normal JSON.\n\nThe Starlette defaults are `minimum_size=500` and `compresslevel=9` (maximum compression, most CPU). A middle level like 5–6 is usually a better trade-off.",
      },
      {
        heading: 'Where these belong in production',
        body: 'In most deployments a reverse proxy (Nginx, Traefik, Caddy) or cloud load balancer terminates TLS, redirects HTTP to HTTPS and compresses responses. Use these middleware when the app is exposed directly, or when you cannot configure the proxy. See `production-servers` (m16).',
      },
    ],
    examples: [
      {
        id: 'gzip-httpsredirect',
        title: 'Compression and HTTPS redirect in action',
        language: 'python',
        filename: 'main.py',
        description: 'A small response stays uncompressed; a 3.3 KB response is gzipped to 463 bytes. A plain-HTTP request is redirected to HTTPS.',
        code: `from fastapi import FastAPI
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.middleware.httpsredirect import HTTPSRedirectMiddleware
from fastapi.testclient import TestClient

app = FastAPI()
app.add_middleware(GZipMiddleware, minimum_size=1000, compresslevel=5)


@app.get("/small")
def small():
    return {"msg": "tiny"}


@app.get("/big")
def big():
    return {"rows": ["row number %d" % i for i in range(200)]}


client = TestClient(app)
for path in ("/small", "/big"):
    r = client.get(path, headers={"Accept-Encoding": "gzip"})
    print(path, "content-encoding:", r.headers.get("content-encoding"),
          "| bytes on the wire:", r.headers.get("content-length"),
          "| bytes after unzip:", len(r.content))

secure_app = FastAPI()
secure_app.add_middleware(HTTPSRedirectMiddleware)


@secure_app.get("/login")
def login():
    return {"ok": True}


r = TestClient(secure_app).get("http://example.com/login?next=/home", follow_redirects=False)
print(r.status_code, "Location:", r.headers["location"])`,
        lineByLine: [
          { lines: '7', text: 'Compress responses of 1000+ bytes; level 5 balances speed and size (1–9).' },
          { lines: '15-17', text: 'A response of about 3.3 KB of repetitive JSON — compresses very well.' },
          { lines: '21-24', text: 'Ask for gzip like a browser does and compare compressed vs decompressed size (httpx decompresses automatically).' },
          { lines: '26-27', text: 'A separate app that forces HTTPS.' },
          { lines: '35-36', text: 'Send a plain-HTTP request and do not follow the redirect so we can inspect it.' },
        ],
        run: 'python main.py',
        output: `/small content-encoding: None | bytes on the wire: 14 | bytes after unzip: 14
/big content-encoding: gzip | bytes on the wire: 463 | bytes after unzip: 3300
307 Location: https://example.com/login?next=/home`,
        outputNote: 'Real output, Starlette 1.10.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using HTTPSRedirectMiddleware behind a TLS-terminating proxy without proxy headers.',
        why: 'The app always sees `http`, so every request is redirected — an infinite redirect loop.',
        fix: 'Let the proxy redirect, or run Uvicorn with `--proxy-headers` and trusted `--forwarded-allow-ips`.',
      },
      {
        mistake: 'Setting `minimum_size=0`.',
        why: 'Tiny responses get bigger and slower after compression.',
        fix: 'Keep the default (500 bytes) or use around 1000 bytes.',
      },
    ],
    bestPractices: [
      'Prefer compression and HTTPS redirect at the reverse proxy / load balancer.',
      'Use GZipMiddleware when the app is served directly or the proxy does not compress.',
      'Add HSTS headers (`Strict-Transport-Security`) once HTTPS works everywhere.',
    ],
    realWorld:
      'A dashboard endpoint returned 4 MB of JSON per page load. Enabling GZipMiddleware cut it to about 400 KB and page load on mobile dropped from 6 s to 1.2 s — with one line of code.',
    quiz: [
      {
        question: 'When does GZipMiddleware compress a response?',
        options: ['Always', 'When the client accepts gzip and the body is at least minimum_size bytes', 'Only for images', 'Only for POST requests'],
        answer: 1,
        explanation: 'Real output: the 14-byte response was not compressed; the 3300-byte one was.',
      },
      {
        question: 'Which status code does HTTPSRedirectMiddleware use?',
        options: ['301', '302', '307', '308'],
        answer: 2,
        explanation: 'Real output: 307, which preserves the method and body.',
      },
      {
        question: 'Why can HTTPSRedirectMiddleware cause an infinite loop behind a proxy?',
        options: ['Proxies block 307', 'TLS ends at the proxy, so the app sees http on every request unless proxy headers are trusted', 'Uvicorn does not support HTTPS', 'Because of gzip'],
        answer: 1,
        explanation: 'Without forwarded-scheme information the app never sees https.',
      },
    ],
  },
];
