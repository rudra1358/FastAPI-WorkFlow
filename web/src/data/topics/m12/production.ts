import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'error-response-structure',
    moduleId: 'm12',
    groupId: 'm12-production',
    title: 'Error Response Structures (Consistent Envelope and RFC 9457)',
    summary: 'Give every error — 404, 405, 422, business errors and crashes — the same JSON shape, or adopt the RFC 9457 "problem details" standard.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['custom-exception-handlers', 'validation-errors', 'global-exception-handler'],
    related: ['custom-exceptions', 'error-flow-in-fastapi', 'choosing-error-status-codes'],
    keywords: ['error envelope', 'error format', 'problem details', 'RFC 9457', 'RFC 7807', 'application/problem+json', 'error code', 'consistent errors'],
    learningObjectives: [
      'Explain why one consistent error format matters',
      'Implement an error envelope covering HTTPException, routing errors, validation errors and crashes',
      'Describe the RFC 9457 problem-details fields and media type',
    ],
    what:
      "An **error envelope** is a fixed JSON shape used for *every* error response, for example:\n\n```json\n{\"error\": {\"code\": \"not_found\", \"message\": \"Item not found\", \"details\": [...]}}\n```\n\n**RFC 9457 \"Problem Details for HTTP APIs\"** (which replaced RFC 7807 in 2023) is the official standard for this. It uses the media type `application/problem+json` and the fields `type` (a URI identifying the problem kind), `title` (short summary), `status`, `detail` (explanation for this occurrence) and `instance` (URI of this occurrence), plus any extra members you need.",
    why:
      "Out of the box FastAPI returns `{\"detail\": \"...\"}` for HTTPException, `{\"detail\": [ ... ]}` for 422 and plain text for 500 — three shapes. Frontends then need special cases everywhere. A single structure lets clients write **one** error-handling function, gives support a stable `code` to search for, and documents cleanly in OpenAPI.",
    how:
      "1. Write a helper `error_response(status, code, message, details=None, headers=None)`.\n2. Register handlers for: `starlette.exceptions.HTTPException` (your raises + automatic 404/405), `RequestValidationError` (422), your `AppError` base class, and `Exception` (500).\n3. Each handler calls the helper, so every response has the same keys.\n4. For RFC 9457, return `media_type=\"application/problem+json\"` and the standard fields instead.",
    when:
      'Any API used by more than one client or team, and every public API.',
    whenNot:
      'If your API is consumed mainly by tools that already understand FastAPI\'s default format (some generated clients), changing it can break them — decide early and document it.',
    where:
      'Stripe returns `{"error": {"type", "code", "message", "param"}}`; many enterprise and government APIs use RFC 9457 problem details.',
    analogy:
      'Standard hospital discharge forms: whatever the illness, the same form layout, so every pharmacy knows where to look.',
    explanation: [
      {
        heading: 'Design checklist for your envelope',
        body: "- A stable, machine-readable `code` (`not_found`, `validation_error`, `insufficient_funds`).\n- A human-readable `message`.\n- Optional `details` (field errors for 422).\n- Optional `request_id` for support.\n- Never stack traces or internal messages.",
      },
      {
        heading: 'RFC 9457 problem details in practice',
        body: "```json\n{\n  \"type\": \"https://api.myshop.com/problems/out-of-stock\",\n  \"title\": \"Out of stock\",\n  \"status\": 409,\n  \"detail\": \"Only 2 units of SKU A-17 are left.\",\n  \"instance\": \"/orders/8812\"\n}\n```\n`type` defaults to `\"about:blank\"` when the status code alone explains the problem (then `title` should be the standard phrase, e.g. \"Not Found\").",
      },
    ],
    examples: [
      {
        id: 'error-envelope',
        title: 'One envelope for every error',
        language: 'python',
        filename: 'main.py',
        description: 'Four handlers share one helper. We test success, a raised 404, a 422, an unknown route, a wrong method and a crash.',
        code: `from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

app = FastAPI()


def error_response(status: int, code: str, message: str, details=None, headers=None):
    body = {"error": {"code": code, "message": message}}
    if details is not None:
        body["error"]["details"] = details
    return JSONResponse(status_code=status, content=body, headers=headers)


# Catches HTTPException raised by YOU *and* the 404/405 that Starlette raises itself
@app.exception_handler(StarletteHTTPException)
async def http_error(request: Request, exc: StarletteHTTPException):
    code = {401: "unauthorized", 403: "forbidden", 404: "not_found",
            405: "method_not_allowed"}.get(exc.status_code, "http_error")
    return error_response(exc.status_code, code, str(exc.detail), headers=exc.headers)


@app.exception_handler(RequestValidationError)
async def validation_error(request: Request, exc: RequestValidationError):
    details = [{"field": ".".join(map(str, e["loc"])), "message": e["msg"]} for e in exc.errors()]
    return error_response(422, "validation_error", "Request is invalid", details)


@app.exception_handler(Exception)
async def unexpected_error(request: Request, exc: Exception):
    return error_response(500, "internal_error", "An unexpected error occurred.")


@app.get("/items/{item_id}")
def read_item(item_id: int):
    if item_id != 1:
        raise HTTPException(404, "Item not found")
    return {"id": 1}


@app.get("/boom")
def boom():
    raise RuntimeError("database exploded")`,
        lineByLine: [
          { lines: '9-13', text: 'The single helper that defines the envelope.' },
          { lines: '17-21', text: 'Registered on Starlette\'s HTTPException so automatic 404/405 use the envelope too. `exc.headers` is preserved (e.g. WWW-Authenticate).' },
          { lines: '24-27', text: 'Validation errors become `details` entries with a dotted field path.' },
          { lines: '30-32', text: 'Crashes: generic message, no internals (add logging in real code — see the logging topic).' },
          { lines: '42-44', text: 'A crash whose message ("database exploded") must NOT reach the client.' },
        ],
        executionSteps: [
          'Each request either succeeds or raises.',
          'ExceptionMiddleware routes HTTPException/validation errors to their handlers; ServerErrorMiddleware routes the RuntimeError to the Exception handler.',
          'Every handler calls `error_response`, so all errors share one shape.',
        ],
        run: 'fastapi dev main.py',
        output: `GET    /items/1        200 {"id":1}
GET    /items/2        404 {"error":{"code":"not_found","message":"Item not found"}}
GET    /items/abc      422 {"error":{"code":"validation_error","message":"Request is invalid","details":[{"field":"path.item_id","message":"Input should be a valid integer, unable to parse string as an integer"}]}}
GET    /no-such-route  404 {"error":{"code":"not_found","message":"Not Found"}}
DELETE /items/1        405 {"error":{"code":"method_not_allowed","message":"Method Not Allowed"}}
GET    /boom           500 {"error":{"code":"internal_error","message":"An unexpected error occurred."}}`,
        outputNote: 'Real output via TestClient(app, raise_server_exceptions=False), FastAPI 0.165.',
      },
      {
        id: 'problem-details',
        title: 'RFC 9457 problem details',
        language: 'python',
        filename: 'problem.py',
        description: 'The same idea using the standard format and media type.',
        code: `from http import HTTPStatus

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

app = FastAPI()


@app.exception_handler(StarletteHTTPException)
async def problem_details(request: Request, exc: StarletteHTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        media_type="application/problem+json",
        content={
            "type": "about:blank",
            "title": HTTPStatus(exc.status_code).phrase,
            "status": exc.status_code,
            "detail": exc.detail,
            "instance": request.url.path,
        },
    )


@app.get("/orders/{order_id}")
def read_order(order_id: int):
    raise HTTPException(404, f"Order {order_id} does not exist")`,
        lineByLine: [
          { lines: '1', text: '`HTTPStatus(...).phrase` gives the standard title, e.g. "Not Found".' },
          { lines: '14', text: 'The RFC 9457 media type.' },
          { lines: '16-20', text: 'The five standard members.' },
        ],
        run: 'fastapi dev problem.py',
        request: 'GET /orders/42',
        output: `404 application/problem+json
{"type":"about:blank","title":"Not Found","status":404,"detail":"Order 42 does not exist","instance":"/orders/42"}`,
        outputNote: 'Real output via TestClient (FastAPI 0.165).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Formatting only HTTPException and forgetting 422 and 500.',
        why: 'Clients still see three different shapes.',
        fix: 'Cover HTTPException (Starlette class), RequestValidationError, your AppError and Exception.',
      },
      {
        mistake: 'Changing the error format after clients exist.',
        why: 'Breaks every frontend error handler.',
        fix: 'Decide the envelope early, document it, version breaking changes.',
      },
    ],
    bestPractices: [
      'One helper builds every error body.',
      'Stable `code` strings are part of your API contract.',
      'Consider RFC 9457 for public APIs.',
      'Document error responses in OpenAPI with `responses={404: {"model": ErrorOut}}`.',
    ],
    realWorld:
      'A frontend team at a marketplace replaced dozens of `if (err.detail)` / `if (err.message)` checks with one `showError(err.error.code, err.error.message)` function after the backend adopted a consistent envelope.',
    quiz: [
      {
        question: 'Which media type does RFC 9457 define?',
        options: ['application/json+error', 'application/problem+json', 'text/problem', 'application/error'],
        answer: 1,
        explanation: 'Problem details use `application/problem+json`.',
      },
      {
        question: 'Which handler registration makes unknown routes (404) use your envelope?',
        options: ['fastapi.HTTPException', 'starlette.exceptions.HTTPException', 'RequestValidationError', 'None — impossible'],
        answer: 1,
        explanation: 'Routing 404/405 are Starlette HTTPExceptions.',
      },
      {
        question: 'Why include a stable `code` in errors?',
        options: ['Decoration', 'Clients and support can branch/search on it even if the message text changes', 'It is required by HTTP', 'To replace status codes'],
        answer: 1,
        explanation: 'Messages change and get translated; codes are a stable contract.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'logging-errors',
    moduleId: 'm12',
    groupId: 'm12-production',
    title: 'Logging Errors (logging module and logger.exception)',
    summary: 'Use Python\'s logging module with levels, named loggers and logger.exception so every failure leaves a useful trace.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['python-exceptions'],
    related: ['global-exception-handler', 'request-logging-middleware', 'debugging-fastapi'],
    keywords: ['logging', 'logger.exception', 'log levels', 'getLogger', 'basicConfig', 'traceback', 'Sentry', 'structured logging'],
    learningObjectives: [
      'Create a named logger and configure it once',
      'Choose the right level: DEBUG, INFO, WARNING, ERROR, CRITICAL',
      'Use logger.exception to include tracebacks',
      'Avoid logging secrets',
    ],
    what:
      "Python's built-in **`logging`** module records messages with a **level** (DEBUG < INFO < WARNING < ERROR < CRITICAL), a logger **name** and a timestamp, and sends them to *handlers* (console, file, log service). `logger.exception(msg)` logs at ERROR level **and appends the current traceback** — use it inside `except` blocks.",
    why:
      'In production you cannot attach a debugger or watch the terminal. Logs are the only record of what went wrong, for which request, and where in the code. Good logs turn a vague bug report into a five-minute fix.',
    how:
      "1. At startup: `logging.basicConfig(level=logging.INFO, format=...)` (or `logging.config.dictConfig` for advanced setups).\n2. In each module: `logger = logging.getLogger(__name__)`.\n3. Expected problems: `logger.warning(...)` (e.g. rejected payment).\n4. Unexpected errors: inside `except`, `logger.exception(...)`.\n5. Messages below the configured level are dropped (e.g. DEBUG when level=INFO).",
    when:
      'Always — in handlers, services, background tasks, startup code.',
    whenNot:
      'Never log passwords, tokens, full card numbers or personal data. Avoid `print()` for diagnostics in services.',
    where:
      'Logs from containers go to stdout and are collected by Docker/Kubernetes into ELK, Loki, CloudWatch or Datadog; errors are also sent to Sentry with request context.',
    analogy:
      'A ship\'s logbook: routine entries (INFO), notable events (WARNING), emergencies with full details of what happened (ERROR + traceback).',
    explanation: [
      {
        heading: 'Which level when?',
        body: "- **DEBUG**: detailed internals for development (SQL queries, payloads in dev).\n- **INFO**: normal events (request handled, model loaded).\n- **WARNING**: something unusual but handled (retry, rejected input, slow call).\n- **ERROR**: an operation failed (exception) — use `logger.exception` in except blocks.\n- **CRITICAL**: the app cannot continue (database unreachable at startup).",
      },
      {
        heading: 'Uvicorn\'s loggers',
        body: 'Uvicorn logs via the loggers `uvicorn.error` (server messages) and `uvicorn.access` (one line per request). Configure them with `--log-level` or a `--log-config` file.',
      },
    ],
    examples: [
      {
        id: 'logging-levels-demo',
        title: 'INFO, WARNING and logger.exception',
        language: 'python',
        filename: 'payments.py',
        description: 'A charge function logs normal events, a rejected input and an unexpected KeyError with its traceback.',
        code: `import logging
import sys

logging.basicConfig(
    level=logging.INFO,
    format="%(levelname)-8s %(name)s | %(message)s",
    stream=sys.stdout,
)
logger = logging.getLogger("payments")


def charge(user_id: int, amount: float) -> None:
    logger.info("Charging user=%s amount=%.2f", user_id, amount)
    if amount <= 0:
        logger.warning("Rejected non-positive amount user=%s amount=%s", user_id, amount)
        return
    try:
        rate = {"EUR": 1.1}["USD"]  # bug: missing key
    except KeyError:
        logger.exception("Currency lookup failed for user=%s", user_id)


charge(7, 20)
charge(8, -5)
logger.debug("This DEBUG line is hidden because level=INFO")`,
        lineByLine: [
          { lines: '4-8', text: 'Configure once: INFO and above, a readable format, printed to stdout.' },
          { lines: '9', text: 'A named logger; in real modules use `logging.getLogger(__name__)`.' },
          { lines: '13', text: 'Normal event → INFO.' },
          { lines: '14-16', text: 'Expected bad input → WARNING, handled.' },
          { lines: '17-20', text: 'Unexpected bug → `logger.exception` adds the traceback automatically.' },
          { lines: '25', text: 'Below the configured level → not printed.' },
        ],
        run: 'python payments.py',
        output: `INFO     payments | Charging user=7 amount=20.00
ERROR    payments | Currency lookup failed for user=7
Traceback (most recent call last):
  File ".../payments.py", line 18, in charge
    rate = {"EUR": 1.1}["USD"]  # bug: missing key
           ~~~~~~~~~~~~^^^^^^^
KeyError: 'USD'
INFO     payments | Charging user=8 amount=-5.00
WARNING  payments | Rejected non-positive amount user=8 amount=-5`,
        outputNote: 'Real output, Python 3.13 (file path shortened).',
        runnable: true,
      },
    ],
    commonMistakes: [
      {
        mistake: '`logger.error(str(e))` inside except.',
        why: 'You lose the traceback — the most useful part.',
        fix: 'Use `logger.exception("context message")`.',
      },
      {
        mistake: 'Calling `logging.basicConfig` in many modules.',
        why: 'Only the first call has an effect; configuration becomes unpredictable.',
        fix: 'Configure logging once at application startup.',
      },
      {
        mistake: 'Logging request bodies or Authorization headers.',
        why: 'Secrets and personal data end up in log storage, often with wide access.',
        fix: 'Log identifiers (user id, order id, request id), never secrets.',
      },
    ],
    bestPractices: [
      'One logger per module with `getLogger(__name__)`.',
      'Configure handlers/levels once at startup; set level via environment variable.',
      'Use `logger.exception` in except blocks; include ids for context.',
      'In production, log JSON to stdout and ship it to a central system; use an error tracker for exceptions.',
    ],
    realWorld:
      'A checkout bug occurred only for customers in one country. The `logger.exception` entry included `user_id` and the traceback showed a missing currency key — the same bug as the demo — fixed within an hour.',
    quiz: [
      {
        question: 'What does `logger.exception("msg")` do differently from `logger.error("msg")`?',
        options: ['Logs at DEBUG level', 'Also appends the current traceback', 'Raises the exception again', 'Sends an email'],
        answer: 1,
        explanation: 'It logs at ERROR level with exception info (traceback).',
      },
      {
        question: 'Level is INFO. Which call produces no output?',
        options: ['logger.warning', 'logger.error', 'logger.debug', 'logger.critical'],
        answer: 2,
        explanation: 'DEBUG is below INFO and is filtered out.',
      },
      {
        question: 'A user enters a negative amount (handled). Best level?',
        options: ['DEBUG', 'WARNING (or INFO)', 'CRITICAL', 'ERROR with traceback'],
        answer: 1,
        explanation: 'It is expected and handled — not an error in your code.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'debugging-fastapi',
    moduleId: 'm12',
    groupId: 'm12-production',
    title: 'Debugging FastAPI: Tracebacks, Debug Mode, Breakpoints and Reload Logs',
    summary: 'Read a traceback from the bottom up, use debug=True only locally, set breakpoints in VS Code, and understand uvicorn --reload logs.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['run-dev-server', 'exceptions-in-apis'],
    related: ['logging-errors', 'global-exception-handler', 'auto-reload', 'response-validation-errors'],
    keywords: ['debugging', 'traceback', 'stack trace', 'debug mode', 'breakpoint', 'pdb', 'VS Code', 'launch.json', 'uvicorn --reload', 'WatchFiles'],
    learningObjectives: [
      'Read a Python traceback and find the line that failed',
      'Know what FastAPI(debug=True) does and why it is unsafe in production',
      'Debug a FastAPI app with breakpoints in VS Code (and breakpoint())',
      'Interpret uvicorn --reload log messages',
    ],
    what:
      "**Debugging** is finding out *why* code does something unexpected. For FastAPI the main tools are:\n\n- **Tracebacks** — the stack of function calls printed when an exception is not handled.\n- **Debug mode** — `FastAPI(debug=True)` returns the traceback in the 500 response.\n- **Breakpoints** — pause execution at a line and inspect variables (VS Code, PyCharm, or `breakpoint()` / pdb).\n- **Server logs** — Uvicorn (`fastapi dev` / `uvicorn --reload`) prints requests, reloads and tracebacks.",
    why:
      'Guessing wastes hours. A traceback tells you the exact file, line and call chain; a breakpoint shows the actual values. Knowing these tools turns "it doesn\'t work" into a concrete fix.',
    how:
      "**Reading a traceback**: start at the **last line** (exception type + message), then look at the **last frame that is in your code** — that is usually where to fix. Frames above it show who called it. Ignore long chains of framework frames (starlette, anyio) in between.\n\n**Debug mode**: `app = FastAPI(debug=True)` makes 500 responses contain the plain-text traceback. Use only locally.\n\n**Breakpoints**: run the app under a debugger (VS Code configuration below), click left of a line number to set a breakpoint, send a request from `/docs`, then inspect variables and step through.\n\n**Reload logs**: `fastapi dev` / `uvicorn --reload` watches files; on save it prints `WatchFiles detected changes ... Reloading...`, restarts the worker and shows tracebacks for failed requests.",
    when:
      'Any time behaviour differs from what you expect — before changing code at random.',
    whenNot:
      'Never run `debug=True` or `--reload` in production: debug leaks internals; reload wastes resources and can restart mid-request.',
    where:
      'Local development in VS Code/PyCharm; production debugging relies on logs, error trackers (Sentry) and request ids instead of breakpoints.',
    analogy:
      'A traceback is a trail of breadcrumbs from where the problem started (bottom) back to the entrance (top). A breakpoint is pausing a film to look closely at one frame.',
    explanation: [
      {
        heading: 'Reading a traceback: worked example',
        body: "```text\nTraceback (most recent call last):\n  File \"main.py\", line 10, in <module>\n    print(cart_total(cart))\n  File \"main.py\", line 6, in cart_total\n    return sum(load_price(p) for p in cart)\n  File \"main.py\", line 2, in load_price\n    return float(product[\"price\"])\n                 ~~~~~~~^^^^^^^^^\nKeyError: 'price'\n```\n1. Bottom line: `KeyError: 'price'` — a dict has no key \"price\".\n2. Last frame in our code: `load_price`, line 2, `product[\"price\"]`.\n3. Who called it: `cart_total`, line 6 — iterating over the cart.\n4. Conclusion: one cart item has no price (`{\"name\": \"Pen\"}`). Fix the data or use `.get()` with validation.",
      },
      {
        heading: 'Debug mode: real output',
        body: "Same buggy endpoint (`sum([]) / len([])`):\n\n```text\ndebug=False: 500 text/plain; charset=utf-8\nInternal Server Error\n\ndebug=True: 500 text/plain; charset=utf-8\nTraceback (most recent call last):\n  File \".../starlette/middleware/errors.py\", line 164, in __call__\n    await self.app(scope, receive, _send)\n  ...\n```\nWith debug on, anyone triggering the bug sees your code paths. Keep it off outside your laptop. Note: in debug mode Starlette's traceback response **replaces** your custom `Exception` handler, and browsers (which send `Accept: text/html`) get an HTML traceback page.",
      },
      {
        heading: 'Breakpoints in VS Code',
        body: "Create `.vscode/launch.json` (see the example), set a breakpoint in your endpoint, press **F5**, open `http://127.0.0.1:8000/docs` and send a request. Execution pauses on your line; hover variables, use the Debug Console, and step with F10/F11.\n\nWithout an IDE, put `breakpoint()` on a line and run Uvicorn **without** `--reload` in a terminal; the request pauses in the interactive `pdb` prompt (`n` next, `s` step, `p var` print, `c` continue).",
      },
      {
        heading: 'Uvicorn --reload logs: real output',
        body: "Starting, editing `main.py`, then sending a request:\n\n```text\nINFO:     Will watch for changes in these directories: ['/.../reloaddemo']\nINFO:     Uvicorn running on http://127.0.0.1:8022 (Press CTRL+C to quit)\nINFO:     Started reloader process [28595] using WatchFiles\nINFO:     Started server process [28597]\nINFO:     Waiting for application startup.\nINFO:     Application startup complete.\nWARNING:  WatchFiles detected changes in 'main.py'. Reloading...\nINFO:     Shutting down\nINFO:     Waiting for application shutdown.\nINFO:     Application shutdown complete.\nINFO:     Finished server process [28597]\nINFO:     Started server process [28615]\nINFO:     Waiting for application startup.\nINFO:     Application startup complete.\nINFO:     127.0.0.1:45744 - \"GET /avg HTTP/1.1\" 200 OK\n```\nIf you save a file with a syntax error, the new worker fails to import and the log shows that traceback instead — fix and save again.",
      },
      {
        heading: 'A debugging checklist',
        body: "1. Reproduce the bug with one request (Swagger UI, curl or a TestClient test).\n2. Read the status code and body; then the server log traceback.\n3. Find the last frame in your code; read the values involved.\n4. Add a breakpoint or a temporary log line to confirm your theory.\n5. Fix, then add a test that would have caught it.",
      },
    ],
    examples: [
      {
        id: 'traceback-reading',
        title: 'Produce and read a traceback',
        language: 'python',
        filename: 'main.py',
        description: 'A cart with one item missing its price. Run it and read the traceback from the bottom.',
        code: `def load_price(product: dict) -> float:
    return float(product["price"])


def cart_total(cart: list[dict]) -> float:
    return sum(load_price(p) for p in cart)


cart = [{"name": "Mug", "price": "9.50"}, {"name": "Pen"}]
print(cart_total(cart))`,
        lineByLine: [
          { lines: '1-2', text: 'Assumes every product has a "price" key.' },
          { lines: '5-6', text: 'Calls load_price for each item.' },
          { lines: '9', text: 'The second item has no price — the hidden bug.' },
        ],
        run: 'python main.py',
        output: `Traceback (most recent call last):
  File ".../main.py", line 10, in <module>
    print(cart_total(cart))
          ~~~~~~~~~~^^^^^^
  File ".../main.py", line 6, in cart_total
    return sum(load_price(p) for p in cart)
  File ".../main.py", line 6, in <genexpr>
    return sum(load_price(p) for p in cart)
               ~~~~~~~~~~^^^
  File ".../main.py", line 2, in load_price
    return float(product["price"])
                 ~~~~~~~^^^^^^^^^
KeyError: 'price'`,
        outputNote: 'Real output, Python 3.13 (paths shortened). The ~~~^^^ markers point at the exact failing expression.',
        runnable: true,
      },
      {
        id: 'vscode-launch-json',
        title: 'VS Code launch configuration for FastAPI',
        language: 'json',
        filename: '.vscode/launch.json',
        description: 'Runs Uvicorn under the VS Code Python debugger so breakpoints in your endpoints work.',
        code: `{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "FastAPI (debug)",
      "type": "debugpy",
      "request": "launch",
      "module": "uvicorn",
      "args": ["main:app", "--reload", "--port", "8000"],
      "jinja": true,
      "justMyCode": true
    }
  ]
}`,
        lineByLine: [
          { lines: '6', text: '`debugpy` is the debugger used by the VS Code Python extension.' },
          { lines: '8-9', text: 'Equivalent to running `python -m uvicorn main:app --reload --port 8000`.' },
          { lines: '11', text: 'Step only through your code, not library internals.' },
        ],
        run: 'Press F5 in VS Code, then open http://127.0.0.1:8000/docs',
        outputNote: 'Editor configuration; not executed here. If breakpoints are not hit with --reload, remove "--reload" from args.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Reading only the top of the traceback.',
        why: 'The top shows where the program started; the cause is at the bottom.',
        fix: 'Read bottom-up: exception message, then the last frame in your code.',
      },
      {
        mistake: 'Deploying with `debug=True` or `--reload`.',
        why: 'Leaks tracebacks publicly; reload restarts the server on file changes and wastes CPU.',
        fix: 'Use environment-based settings; run production servers without these flags (m16).',
      },
      {
        mistake: 'Using `breakpoint()` while the server runs in the background or under a process manager.',
        why: 'pdb waits for keyboard input that never comes — the request hangs.',
        fix: 'Use an IDE debugger, or run Uvicorn in the foreground without --reload when using pdb.',
      },
    ],
    bestPractices: [
      'Reproduce bugs with a failing test before fixing.',
      'Use IDE breakpoints instead of scattering print statements.',
      'Keep debug mode and reload strictly for local development.',
      'In production, rely on logs with request ids and an error tracker.',
    ],
    realWorld:
      'A junior developer spent a day adding prints to find why `/orders` returned 500. A senior opened the server log, read the last line (`KeyError: \'shipping_address\'`) and the last app frame (`services/orders.py`, line 88) — the fix took five minutes.',
    quiz: [
      {
        question: 'Where in a traceback is the actual exception message?',
        options: ['First line', 'Last line', 'Middle', 'It is not shown'],
        answer: 1,
        explanation: 'Python prints frames from outermost to innermost; the exception type and message come last.',
      },
      {
        question: 'What does FastAPI(debug=True) change?',
        options: ['Enables auto-reload', 'Returns tracebacks in 500 responses', 'Turns on DEBUG logging', 'Disables validation'],
        answer: 1,
        explanation: 'Real output: debug=True returns the traceback as plain text in the 500 response.',
      },
      {
        question: 'What does "WatchFiles detected changes in \'main.py\'. Reloading..." mean?',
        options: ['The app crashed', 'Uvicorn noticed a saved file and is restarting the worker with the new code', 'A request failed', 'The port is in use'],
        answer: 1,
        explanation: 'With --reload, file changes restart the server process automatically.',
      },
    ],
  },
];
