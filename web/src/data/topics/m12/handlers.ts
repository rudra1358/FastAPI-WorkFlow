import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'error-flow-in-fastapi',
    moduleId: 'm12',
    groupId: 'm12-handlers',
    title: 'How Errors Travel Through a FastAPI App',
    summary: 'Follow an exception from the line that raised it to the response: which layer catches HTTPException, validation errors, custom exceptions and crashes.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 12,
    prerequisites: ['exceptions-in-apis', 'middleware-request-lifecycle'],
    related: ['custom-exception-handlers', 'global-exception-handler', 'error-handling-middleware', 'validation-errors'],
    keywords: ['error flow', 'ExceptionMiddleware', 'ServerErrorMiddleware', 'exception handler lookup', 'MRO', 'propagation'],
    learningObjectives: [
      'Name the two layers where FastAPI converts exceptions to responses',
      'Explain how FastAPI picks the handler for an exception (by class hierarchy)',
      'Predict the response for each kind of error',
    ],
    what:
      "When something raises inside a request, FastAPI routes the exception through two internal layers:\n\n- **ExceptionMiddleware** (inside your middleware): looks up a handler for the exception's class — built-in ones for `HTTPException` and `RequestValidationError`, plus any you register with `@app.exception_handler`.\n- **ServerErrorMiddleware** (outermost): the last resort. It handles `Exception` / 500 — using your `@app.exception_handler(Exception)` if you registered one, otherwise a plain-text \"Internal Server Error\" — and logs the traceback.",
    why:
      'Knowing the path tells you where to plug in custom behaviour and explains surprises like "my middleware never sees the HTTPException" or "my handler for HTTPException does not catch 404 for unknown routes".',
    how:
      "1. Your code (endpoint, dependency, service) raises.\n2. The exception bubbles up to ExceptionMiddleware.\n3. It walks the exception's class hierarchy (MRO): e.g. `InsufficientFundsError` → `AppError` → `Exception`. The first class with a registered handler wins (handlers for plain `Exception`/500 are reserved for ServerErrorMiddleware).\n4. Handler found → it returns a response, which then flows out through your middleware normally.\n5. No handler → the exception keeps bubbling through your middleware (where a `try/except` could catch it) to ServerErrorMiddleware → 500.",
    when:
      'Use this mental model when designing your error handling or debugging why the wrong response came back.',
    where:
      'Every FastAPI app has these layers, even if you never register a handler.',
    analogy:
      'A hospital: the ward nurse (ExceptionMiddleware) handles known conditions with standard procedures. Anything unknown goes to the emergency room (ServerErrorMiddleware), which always takes the patient and writes a full report (traceback log).',
    explanation: [
      {
        heading: 'Which error goes where',
        body: "- `HTTPException` → built-in handler → `{\"detail\": ...}` with its status.\n- `RequestValidationError` (bad input) → built-in handler → 422 with error list.\n- Your custom exception with a handler → your handler's response.\n- Any other exception (bug) → ServerErrorMiddleware → 500.",
      },
      {
        heading: 'Handlers match subclasses',
        body: 'A handler registered for `AppError` also handles every subclass (`NotFoundError(AppError)`, `ConflictError(AppError)`). That is why a base exception class + one handler is such a common pattern.',
      },
      {
        heading: 'Two HTTPException classes',
        body: 'Starlette raises `starlette.exceptions.HTTPException` for automatic 404 (unknown route) and 405. FastAPI\'s `HTTPException` is a *subclass*. A handler registered for FastAPI\'s class does **not** catch Starlette\'s automatic 404s; a handler for Starlette\'s class catches **both**.',
      },
    ],
    visual: {
      type: 'custom',
      title: 'How errors travel through the application',
      caption: 'Step through an exception: raise → handler lookup → response, or fall through to the 500 layer.',
      component: 'error-flow',
    },
    examples: [
      {
        id: 'error-flow-handlers-classes',
        title: 'Which handler catches which 404?',
        language: 'python',
        filename: 'main.py',
        description: 'A handler registered for FastAPI\'s HTTPException catches our raised 404 but not Starlette\'s automatic route-not-found 404.',
        code: `from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse
from fastapi.testclient import TestClient

app = FastAPI()


@app.exception_handler(HTTPException)  # FastAPI's subclass only
async def h(request: Request, exc: HTTPException):
    return JSONResponse({"custom": exc.detail}, status_code=exc.status_code)


@app.get("/returned")
def returned():
    return HTTPException(status_code=404, detail="nope")


@app.get("/raised")
def raised():
    raise HTTPException(status_code=404, detail="nope")


c = TestClient(app, raise_server_exceptions=False)
for u in ("/returned", "/raised", "/missing-route"):
    r = c.get(u)
    print(u, r.status_code, r.text)`,
        lineByLine: [
          { lines: '8-10', text: 'A custom handler, registered for FastAPI\'s HTTPException class.' },
          { lines: '13-15', text: 'Bug: the exception is returned, not raised.' },
          { lines: '18-20', text: 'Correct: raised, so our handler formats it.' },
          { lines: '23-26', text: 'Call all three, plus a route that does not exist.' },
        ],
        run: 'python main.py',
        output: `/returned 200 {"status_code":404,"detail":"nope","headers":null}
/raised 404 {"custom":"nope"}
/missing-route 404 {"detail":"Not Found"}`,
        outputNote: 'Real output, FastAPI 0.165. The route-not-found 404 is Starlette\'s HTTPException, so it used the default handler.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Registering a handler for `fastapi.HTTPException` and expecting it to format all 404/405 responses.',
        why: 'Automatic routing errors use Starlette\'s base class.',
        fix: 'Register for `starlette.exceptions.HTTPException` to cover both.',
      },
      {
        mistake: 'Expecting a middleware try/except to see HTTPException.',
        why: 'It is converted into a response inside ExceptionMiddleware first.',
        fix: 'Use an exception handler, or check `response.status_code` in middleware.',
      },
    ],
    bestPractices: [
      'Register handlers on the Starlette HTTPException class for consistent formatting.',
      'Use a base exception class for your domain errors and one handler for it.',
      'Always have a final handler for unexpected `Exception` that logs and hides details.',
    ],
    realWorld:
      'A team standardised error JSON but kept seeing `{"detail": "Not Found"}` for typos in URLs. Switching their handler registration from `fastapi.HTTPException` to `starlette.exceptions.HTTPException` made every 404 use the standard envelope.',
    quiz: [
      {
        question: 'Which layer is the last resort that turns unhandled exceptions into 500?',
        options: ['ExceptionMiddleware', 'ServerErrorMiddleware', 'The router', 'Pydantic'],
        answer: 1,
        explanation: 'ServerErrorMiddleware is the outermost layer and handles anything left over.',
      },
      {
        question: 'You register a handler for `AppError`. `NotFoundError(AppError)` is raised. What happens?',
        options: ['500, because no exact match', 'The AppError handler runs', 'FastAPI raises a TypeError', 'The default HTTPException handler runs'],
        answer: 1,
        explanation: 'Handlers are looked up along the class hierarchy, so subclasses are covered.',
      },
      {
        question: 'Which class should a handler use to also catch automatic 404/405 errors?',
        options: ['fastapi.HTTPException', 'starlette.exceptions.HTTPException', 'Exception', 'RequestValidationError'],
        answer: 1,
        explanation: 'Starlette\'s HTTPException is the base class used for routing errors.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'custom-exceptions',
    moduleId: 'm12',
    groupId: 'm12-handlers',
    title: 'Custom Exceptions',
    summary: 'Define your own exception classes (InsufficientFundsError, AccountNotFoundError) so business code can fail without knowing anything about HTTP.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['python-classes-oop', 'http-exception'],
    related: ['custom-exception-handlers', 'service-layer', 'error-response-structure'],
    keywords: ['custom exception', 'domain exception', 'exception hierarchy', 'base exception class', 'business errors'],
    learningObjectives: [
      'Create an exception hierarchy with a base class',
      'Attach a status code and error code to each exception class',
      'Keep HTTP details out of the business/service layer',
    ],
    what:
      "A **custom exception** is a class that inherits from `Exception` (usually via your own base class). It names a specific problem in your domain: `InsufficientFundsError`, `AccountNotFoundError`, `ModelNotLoadedError`. Raising it says *what* went wrong in business terms; an exception handler later decides *how* to present it over HTTP.",
    why:
      "If your service functions raise `HTTPException`, they become tied to FastAPI — you cannot reuse them in a CLI, a background worker or tests without HTTP. Custom exceptions keep business logic clean, make errors searchable by name, and let one handler produce consistent responses.",
    how:
      "1. Define `class AppError(Exception)` with class attributes `status_code` and `code`.\n2. Create subclasses for each error type that override them.\n3. Raise them from business code with a human message.\n4. Register **one** handler for `AppError` that turns any subclass into JSON (next topic).",
    when:
      'As soon as you have a service layer or business rules beyond simple CRUD — especially when the same logic runs outside HTTP.',
    whenNot:
      'For a tiny app with logic inside the routes, `HTTPException` directly is fine.',
    where:
      'Clean-architecture / layered FastAPI projects: `app/core/errors.py` defines the hierarchy; `services/*.py` raise them; `main.py` registers handlers.',
    analogy:
      'Hospital departments describe problems in medical terms ("fractured tibia"); the billing desk translates them into standard billing codes. Services speak domain language; the handler translates to HTTP codes.',
    explanation: [
      {
        heading: 'A good exception hierarchy',
        body: "```python\nclass AppError(Exception):           # base: 400 by default\n    status_code = 400\n    code = \"app_error\"\n\nclass NotFoundError(AppError):       # 404 family\n    status_code = 404\n    code = \"not_found\"\n\nclass AccountNotFoundError(NotFoundError):\n    code = \"account_not_found\"\n\nclass ConflictError(AppError):       # 409 family\n    status_code = 409\n    code = \"conflict\"\n```\nKeep it shallow: a base, a few families, specific leaves.",
      },
      {
        heading: 'Carry useful data',
        body: 'Exceptions are objects — give them fields (`self.message`, `self.account_id`, `self.balance`) the handler can include in the response or logs.',
      },
    ],
    examples: [
      {
        id: 'custom-exc-bank',
        title: 'Domain exceptions in a tiny bank API',
        language: 'python',
        filename: 'main.py',
        description: 'The `withdraw` function knows nothing about HTTP; one handler converts any AppError into a JSON response.',
        code: `from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

app = FastAPI()


# 1. Your own exception classes (plain Python, no FastAPI imports needed)
class AppError(Exception):
    """Base class for every expected business error."""
    status_code = 400
    code = "app_error"

    def __init__(self, message: str):
        super().__init__(message)
        self.message = message


class InsufficientFundsError(AppError):
    status_code = 409
    code = "insufficient_funds"


class AccountNotFoundError(AppError):
    status_code = 404
    code = "account_not_found"


# 2. One handler converts ANY AppError into a JSON response
@app.exception_handler(AppError)
async def app_error_handler(request: Request, exc: AppError):
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": {"code": exc.code, "message": exc.message}},
    )


# 3. Business logic raises domain errors - it knows nothing about HTTP
balances = {"acc-1": 100}


def withdraw(account_id: str, amount: int) -> int:
    if account_id not in balances:
        raise AccountNotFoundError(f"Account {account_id} does not exist")
    if balances[account_id] < amount:
        raise InsufficientFundsError(f"Balance is {balances[account_id]}, cannot withdraw {amount}")
    balances[account_id] -= amount
    return balances[account_id]


@app.post("/accounts/{account_id}/withdraw")
def withdraw_endpoint(account_id: str, amount: int):
    return {"balance": withdraw(account_id, amount)}`,
        lineByLine: [
          { lines: '8-15', text: 'Base class with default status/code and a stored message.' },
          { lines: '18-25', text: 'Two specific errors overriding status and code.' },
          { lines: '29-34', text: 'One handler for the base class handles both subclasses.' },
          { lines: '41-47', text: 'Pure business logic: raises domain errors, returns the new balance.' },
          { lines: '50-52', text: 'The endpoint is a thin wrapper — no try/except needed.' },
        ],
        executionSteps: [
          'Withdraw 30 → balance 70, 200 OK.',
          'Withdraw 500 → `InsufficientFundsError` raised inside `withdraw`.',
          'It propagates out of the endpoint; ExceptionMiddleware finds the `AppError` handler via the class hierarchy.',
          'The handler builds a 409 JSON response.',
          'Unknown account → `AccountNotFoundError` → 404 via the same handler.',
        ],
        run: 'fastapi dev main.py',
        request: 'POST /accounts/acc-1/withdraw?amount=30\nPOST /accounts/acc-1/withdraw?amount=500\nPOST /accounts/acc-9/withdraw?amount=5',
        output: `200 {"balance":70}
409 {"error":{"code":"insufficient_funds","message":"Balance is 70, cannot withdraw 500"}}
404 {"error":{"code":"account_not_found","message":"Account acc-9 does not exist"}}`,
        outputNote: 'Real output via TestClient (FastAPI 0.165).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Inheriting from `BaseException` instead of `Exception`.',
        why: '`BaseException` is for system-exiting events (KeyboardInterrupt); generic handlers will not catch it.',
        fix: 'Always inherit from `Exception` (directly or via your base class).',
      },
      {
        mistake: 'One exception class per message (`UserNotFoundByEmailError`, `UserNotFoundByIdError`, …).',
        why: 'Explodes into dozens of classes with no added meaning.',
        fix: 'Use one class per *kind* of problem and pass details in the message/fields.',
      },
      {
        mistake: 'Forgetting to register a handler.',
        why: 'The custom exception becomes an unhandled 500.',
        fix: 'Register a handler for your base class at app startup.',
      },
    ],
    bestPractices: [
      'Create one base `AppError` with status and code attributes.',
      'Raise domain exceptions in services; translate to HTTP only in handlers.',
      'Use stable, machine-readable `code` strings clients can switch on.',
    ],
    realWorld:
      'A ride-hailing backend has `DriverUnavailableError`, `PaymentDeclinedError` and `SurgeChangedError`. The same service code runs in the FastAPI API and in a Celery worker; in the API, one handler maps them to 409/402/409 JSON; in the worker, they trigger retries.',
    quiz: [
      {
        question: 'Why raise custom exceptions in the service layer instead of HTTPException?',
        options: ['They are faster', 'So business logic does not depend on HTTP/FastAPI and can be reused elsewhere', 'HTTPException is deprecated', 'They skip validation'],
        answer: 1,
        explanation: 'Domain exceptions keep services framework-independent; handlers translate them to HTTP.',
      },
      {
        question: 'Your custom exceptions should inherit from…',
        options: ['BaseException', 'Exception (via your base class)', 'HTTPException always', 'object'],
        answer: 1,
        explanation: 'Inherit from Exception, usually through your own base class.',
      },
      {
        question: 'With one handler for AppError, how many handlers do you need for 10 subclasses?',
        options: ['10', '1', '11', '0'],
        answer: 1,
        explanation: 'The handler for the base class covers every subclass.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'custom-exception-handlers',
    moduleId: 'm12',
    groupId: 'm12-handlers',
    title: 'Exception Handlers with @app.exception_handler',
    summary: 'Register functions that turn a given exception type (or status code) into a response — and reuse FastAPI\'s defaults when you only want to add logging.',
    kind: 'tool',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['custom-exceptions', 'error-flow-in-fastapi'],
    related: ['validation-errors', 'global-exception-handler', 'error-response-structure', 'logging-errors'],
    keywords: ['exception_handler', 'add_exception_handler', 'http_exception_handler', 'request_validation_exception_handler', 'override default handler'],
    learningObjectives: [
      'Register a handler with @app.exception_handler(ExcClass)',
      'Override the default HTTPException handler',
      'Reuse FastAPI\'s default handlers from fastapi.exception_handlers',
      'Register handlers with app.add_exception_handler in an app factory',
    ],
    what:
      "An **exception handler** is an `async` function `(request, exc) -> Response` that FastAPI calls when a matching exception is raised during a request. You register it with the decorator `@app.exception_handler(SomeException)` or `app.add_exception_handler(SomeException, func)`. You can also register a handler for a status code: `@app.exception_handler(404)`.",
    why:
      'Handlers centralise error formatting: one place decides how every `AppError`, every 404, every validation error looks. Endpoints stay clean (no try/except everywhere) and responses stay consistent.',
    how:
      "1. Write `async def handler(request: Request, exc: MyError) -> Response`.\n2. Register it for the exception class.\n3. When `MyError` (or a subclass) escapes an endpoint/dependency, FastAPI calls the handler and sends its response.\n4. To keep the default format but add behaviour (like logging), call FastAPI's built-in handlers from `fastapi.exception_handlers`: `http_exception_handler` and `request_validation_exception_handler`.",
    when:
      'Custom domain exceptions, a consistent error envelope, logging of 4xx errors, translating library exceptions (e.g. SQLAlchemy `IntegrityError` → 409).',
    whenNot:
      'Do not handle errors that should crash loudly in development by silently returning 200. Avoid many overlapping handlers — prefer a small hierarchy.',
    where:
      'Typically in `main.py` or an `app/errors.py` with a `register_exception_handlers(app)` function called from the app factory.',
    analogy:
      'A call centre routing rules: "billing problems → billing team, technical problems → tech support". Each handler is a team that knows how to answer one kind of problem.',
    explanation: [
      {
        heading: 'Registering without decorators (app factory)',
        body: "```python\ndef register_exception_handlers(app: FastAPI) -> None:\n    app.add_exception_handler(AppError, app_error_handler)\n    app.add_exception_handler(StarletteHTTPException, http_error_handler)\n```\nCall it from `create_app()` — see `application-factory` (m07).",
      },
      {
        heading: 'Translating library exceptions',
        body: "```python\nfrom sqlalchemy.exc import IntegrityError\n\n@app.exception_handler(IntegrityError)\nasync def integrity_error(request, exc):\n    return JSONResponse({\"detail\": \"Resource already exists\"}, status_code=409)\n```\nNow a duplicate unique key becomes a clean 409 instead of a 500.",
      },
      {
        heading: 'Sync or async handlers',
        body: 'Handlers may be `def` or `async def`. Use `async def` unless you need blocking I/O (then FastAPI runs a `def` handler in the thread pool).',
      },
    ],
    syntax: '@app.exception_handler(MyError)\nasync def my_error_handler(request: Request, exc: MyError):\n    return JSONResponse(status_code=400, content={"detail": str(exc)})',
    examples: [
      {
        id: 'handler-reuse-defaults',
        title: 'Log every 4xx while keeping FastAPI\'s default bodies',
        language: 'python',
        filename: 'main.py',
        description: 'Override the HTTPException and validation handlers, log, then delegate to FastAPI\'s built-in handlers.',
        code: `import logging
import sys

from fastapi import FastAPI, HTTPException, Request
from fastapi.exception_handlers import (
    http_exception_handler,
    request_validation_exception_handler,
)
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s", stream=sys.stdout)
logger = logging.getLogger("api")
app = FastAPI()


@app.exception_handler(StarletteHTTPException)
async def log_http_errors(request: Request, exc: StarletteHTTPException):
    logger.info("HTTP %s on %s: %s", exc.status_code, request.url.path, exc.detail)
    return await http_exception_handler(request, exc)  # keep FastAPI's default body


@app.exception_handler(RequestValidationError)
async def log_validation_errors(request: Request, exc: RequestValidationError):
    logger.info("422 on %s: %d error(s)", request.url.path, len(exc.errors()))
    return await request_validation_exception_handler(request, exc)


@app.get("/items/{item_id}")
def read_item(item_id: int):
    if item_id > 100:
        raise HTTPException(status_code=404, detail="Item not found")
    return {"item_id": item_id}`,
        lineByLine: [
          { lines: '5-8', text: 'FastAPI exposes its default handlers so you can reuse them.' },
          { lines: '10', text: 'Import Starlette\'s HTTPException so the handler also covers automatic 404/405.' },
          { lines: '17-20', text: 'Log the error, then return exactly what FastAPI would have returned.' },
          { lines: '23-26', text: 'Same idea for validation errors; `exc.errors()` is the list of problems.' },
        ],
        executionSteps: [
          '`/items/500` raises HTTPException(404) → `log_http_errors` logs and delegates.',
          '`/items/abc` fails validation → `log_validation_errors` logs and delegates (422).',
          '`/missing` has no route → Starlette raises its HTTPException(404) → the same handler logs it.',
        ],
        run: 'fastapi dev main.py',
        request: 'GET /items/5\nGET /items/500\nGET /items/abc\nGET /missing',
        output: `   -> /items/5 200 {"item_id":5}
INFO HTTP 404 on /items/500: Item not found
   -> /items/500 404 {"detail":"Item not found"}
INFO 422 on /items/abc: 1 error(s)
   -> /items/abc 422 {"detail":[{"type":"int_parsing","loc":["path","item_id"],"msg":"Input should be a valid integer, unable to parse string as an integer","input":"abc"}]}
INFO HTTP 404 on /missing: Not Found
   -> /missing 404 {"detail":"Not Found"}`,
        outputNote: 'Real output via TestClient (FastAPI 0.165). Lines starting with "->" were printed by the test script; the test client\'s own HTTP log lines were removed.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Writing a handler that returns a dict instead of a Response.',
        why: 'Exception handlers must return a Response object; a dict fails.',
        fix: 'Return `JSONResponse(content=..., status_code=...)`.',
      },
      {
        mistake: 'Forgetting to pass `exc.headers` when overriding the HTTPException handler.',
        why: 'Headers like `WWW-Authenticate` are lost.',
        fix: '`JSONResponse(..., headers=exc.headers)` — or delegate to `http_exception_handler`.',
      },
    ],
    bestPractices: [
      'Register handlers in one function called at app creation.',
      'Handle `starlette.exceptions.HTTPException` to cover routing errors.',
      'Delegate to FastAPI\'s default handlers when you only add logging/metrics.',
      'Translate common library exceptions (IntegrityError, timeouts) into meaningful status codes.',
    ],
    realWorld:
      'An API team translates `httpx.TimeoutException` from calls to a payment provider into `504 {"error": {"code": "payment_provider_timeout"}}` with a single handler, so the frontend can show "Payment provider is slow, please retry".',
    quiz: [
      {
        question: 'What must an exception handler return?',
        options: ['A dict', 'A Response object (e.g. JSONResponse)', 'None', 'The exception'],
        answer: 1,
        explanation: 'Handlers produce the final response, so they must return a Response.',
      },
      {
        question: 'How can you keep FastAPI\'s default 422 body but add logging?',
        options: ['Impossible', 'Call `request_validation_exception_handler(request, exc)` from your handler', 'Raise the error again', 'Use middleware only'],
        answer: 1,
        explanation: '`fastapi.exception_handlers` exposes the defaults for reuse.',
      },
      {
        question: 'How do you register a handler inside an app factory without a decorator?',
        options: ['app.handlers.append(...)', 'app.add_exception_handler(ExcClass, handler)', 'app.include_handler(...)', 'You cannot'],
        answer: 1,
        explanation: '`add_exception_handler` is the non-decorator form.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'validation-errors',
    moduleId: 'm12',
    groupId: 'm12-handlers',
    title: 'Request Validation Errors (Customising 422)',
    summary: 'Understand FastAPI\'s default 422 error body and reshape it with a RequestValidationError handler.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['pydantic-field', 'custom-exception-handlers'],
    related: ['response-validation-errors', 'choosing-error-status-codes', 'error-response-structure', 'parameter-validation'],
    keywords: ['RequestValidationError', '422', 'Unprocessable Content', 'exc.errors()', 'loc', 'msg', 'type', 'custom validation response'],
    learningObjectives: [
      'Read the default 422 response: type, loc, msg, input, ctx',
      'Write a RequestValidationError handler that returns a simpler shape',
      'Decide whether to keep or change the default format',
    ],
    what:
      "When the path, query, headers, cookies or body do not match what your endpoint declares, FastAPI raises **`RequestValidationError`** before calling your function. The default handler returns **422 Unprocessable Content** with a list of errors. Each error has:\n\n- `type` — machine-readable error kind (`missing`, `int_parsing`, `greater_than_equal`…)\n- `loc` — where: `[\"body\", \"age\"]`, `[\"query\", \"page\"]`, `[\"path\", \"item_id\"]`\n- `msg` — a human message\n- `input` — the value received\n- `ctx` — extra details (e.g. `{\"ge\": 18}`)",
    why:
      "The default is detailed and great for developers, but your frontend or public API might want a different shape (e.g. `{\"field\": \"age\", \"message\": ...}`), a consistent envelope matching your other errors, or to hide the `input` echo (it may contain sensitive data like passwords).",
    how:
      "1. Register `@app.exception_handler(RequestValidationError)`.\n2. Read `exc.errors()` — a list of dicts with `type`, `loc`, `msg`, `input`, `ctx`.\n3. Transform it and return a `JSONResponse` with status 422 (keep 422 — clients expect it).",
    when:
      'When you standardise error bodies across the API or need frontend-friendly field names.',
    whenNot:
      'If your clients are happy with the standard FastAPI format (many generated clients understand it), keep the default — it is well documented in OpenAPI.',
    where:
      'Public APIs with a documented error contract; mobile apps mapping `field` to form inputs.',
    analogy:
      'The default 422 is a full lab report; your custom handler is the doctor\'s summary for the patient: "these two fields need fixing".',
    explanation: [
      {
        heading: 'Security note: input echo',
        body: 'The default body includes the rejected `input`. For a sign-up with a too-short password, the password is echoed back (and maybe logged by proxies). Custom handlers can drop `input` for sensitive fields.',
      },
      {
        heading: 'Pydantic ValidationError vs RequestValidationError',
        body: '`RequestValidationError` is raised by FastAPI for request data. If *your* code builds a Pydantic model manually (`Model(**data)`) and it fails, that raises `pydantic.ValidationError`, which is **not** handled automatically → 500. Catch it yourself or register a handler for it too.',
      },
    ],
    examples: [
      {
        id: 'validation-default',
        title: 'The default 422 body',
        language: 'python',
        filename: 'main.py',
        description: 'Missing `email` and an `age` below 18 produce two errors.',
        code: `from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI()


class SignUp(BaseModel):
    email: str
    age: int = Field(ge=18)


@app.post("/signup")
def signup(data: SignUp):
    return {"ok": True}`,
        lineByLine: [
          { lines: '7-9', text: 'Two rules: email is required, age must be at least 18.' },
          { lines: '12-14', text: 'The endpoint only runs if both rules pass.' },
        ],
        executionSteps: [
          'The body `{"age": 15}` arrives.',
          'Pydantic finds two problems and FastAPI raises RequestValidationError.',
          'The default handler responds 422 with both errors; `signup` never runs.',
        ],
        run: 'fastapi dev main.py',
        request: 'POST /signup\n{"age": 15}',
        output: `422
{
  "detail": [
    {
      "type": "missing",
      "loc": [
        "body",
        "email"
      ],
      "msg": "Field required",
      "input": {
        "age": 15
      }
    },
    {
      "type": "greater_than_equal",
      "loc": [
        "body",
        "age"
      ],
      "msg": "Input should be greater than or equal to 18",
      "input": 15,
      "ctx": {
        "ge": 18
      }
    }
  ]
}`,
        outputNote: 'Real output via TestClient (FastAPI 0.165 / Pydantic 2.14), pretty-printed with json.dumps(indent=2).',
      },
      {
        id: 'validation-custom',
        title: 'A friendlier 422 shape',
        language: 'python',
        filename: 'main.py',
        description: 'Same model, but a handler converts the errors into `{field, message}` pairs inside a standard envelope.',
        code: `from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

app = FastAPI()


@app.exception_handler(RequestValidationError)
async def validation_handler(request: Request, exc: RequestValidationError):
    fields = []
    for err in exc.errors():
        # loc looks like ("body", "age") -> keep the part after "body"/"query"/...
        field = ".".join(str(p) for p in err["loc"][1:]) or err["loc"][0]
        fields.append({"field": field, "message": err["msg"]})
    return JSONResponse(
        status_code=422,
        content={
            "error": {
                "code": "validation_error",
                "message": "Some fields are invalid.",
                "fields": fields,
            }
        },
    )


class SignUp(BaseModel):
    email: str
    age: int = Field(ge=18)


@app.post("/signup")
def signup(data: SignUp):
    return {"ok": True}`,
        lineByLine: [
          { lines: '9-10', text: 'Register a handler for request validation errors.' },
          { lines: '12', text: '`exc.errors()` returns the same list you saw in the default body.' },
          { lines: '14', text: 'Drop the first part of `loc` ("body") and join the rest (nested fields become "address.city").' },
          { lines: '15', text: 'Keep only field + message (no `input` echo).' },
          { lines: '16-25', text: 'Return 422 with an envelope matching the rest of the API.' },
        ],
        executionSteps: [
          'Validation fails as before.',
          'Instead of the default handler, `validation_handler` runs.',
          'It reshapes the error list and returns 422.',
        ],
        run: 'fastapi dev main.py',
        request: 'POST /signup\n{"age": 15}',
        output: `422
{
  "error": {
    "code": "validation_error",
    "message": "Some fields are invalid.",
    "fields": [
      {
        "field": "email",
        "message": "Field required"
      },
      {
        "field": "age",
        "message": "Input should be greater than or equal to 18"
      }
    ]
  }
}`,
        outputNote: 'Real output via TestClient (FastAPI 0.165).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Changing the status to 400 in the custom handler.',
        why: 'Clients and generated SDKs expect 422 for validation errors; mixing them up hides real 400 business errors.',
        fix: 'Keep 422; only change the body shape.',
      },
      {
        mistake: 'Returning `str(exc)` as the message.',
        why: 'It is a long, developer-oriented string, hard for frontends to map to fields.',
        fix: 'Iterate `exc.errors()` and build structured entries.',
      },
      {
        mistake: 'Assuming manual `Model(**data)` errors become 422.',
        why: 'That raises `pydantic.ValidationError`, not `RequestValidationError` → 500.',
        fix: 'Catch it and raise HTTPException(422/400), or register a handler for it.',
      },
    ],
    bestPractices: [
      'Keep status 422; standardise the body if you have an error envelope.',
      'Strip `input` for sensitive fields (passwords, tokens).',
      'Document your error shape in the OpenAPI `responses`.',
    ],
    realWorld:
      'A mobile banking app shows errors under each form field. The API\'s custom 422 handler returns `[{"field": "iban", "message": "..."}]`, which the app maps directly to inputs — and never echoes the PIN that failed validation.',
    quiz: [
      {
        question: 'In a validation error, `loc: ["query", "page"]` means…',
        options: ['The error is in the request body field "page"', 'The query parameter "page" is invalid', 'The page could not be found', 'A path parameter is missing'],
        answer: 1,
        explanation: '`loc` starts with where the value came from (query/path/body/header/cookie), then the field name.',
      },
      {
        question: 'Which exception class do you register to customise 422 responses?',
        options: ['pydantic.ValidationError', 'RequestValidationError', 'HTTPException', 'ValueError'],
        answer: 1,
        explanation: 'FastAPI raises RequestValidationError for invalid requests.',
      },
      {
        question: 'Why might you remove `input` from validation errors?',
        options: ['It is always empty', 'It can echo sensitive values like passwords', 'Pydantic requires it', 'It breaks JSON'],
        answer: 1,
        explanation: 'The rejected value is echoed back, which can leak secrets into responses and logs.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'response-validation-errors',
    moduleId: 'm12',
    groupId: 'm12-handlers',
    title: 'Response Validation Errors (When YOUR Data Is Wrong)',
    summary: 'If an endpoint returns data that does not match its response_model, FastAPI raises ResponseValidationError and the client gets a 500 — because it is a server bug.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 10,
    prerequisites: ['response-model', 'validation-errors'],
    related: ['global-exception-handler', 'debugging-fastapi', 'error-flow-in-fastapi'],
    keywords: ['ResponseValidationError', 'response_model', '500', 'output validation', 'serialization error'],
    learningObjectives: [
      'Explain why invalid response data is a 500, not a 422',
      'Recognise ResponseValidationError in tests and logs',
      'Fix the underlying mismatch',
    ],
    what:
      "FastAPI validates what your endpoint **returns** against `response_model` (or the return type annotation). If the data does not fit — a missing field, a wrong type — FastAPI raises **`ResponseValidationError`**. Because the client did nothing wrong, the response is **500 Internal Server Error**.",
    why:
      'It protects clients from receiving data that breaks your documented contract and catches bugs early (renamed columns, missing fields). It is a server-side error, so you must see it in logs and tests.',
    how:
      "1. Endpoint returns e.g. `{\"id\": 1, \"mail\": \"a@b.com\"}` with `response_model=UserOut(id, email)`.\n2. FastAPI validates → `email` missing → `ResponseValidationError`.\n3. No default handler turns it into JSON → client receives plain-text `500 Internal Server Error`, the traceback is logged.\n4. In tests, TestClient re-raises it so the test fails loudly with the details.",
    when:
      'Whenever you use response models (you should). Expect to meet this error during development.',
    where:
      'ORM models whose attributes do not match the schema, external API data passed through, refactors that rename fields.',
    analogy:
      'A quality inspector at the factory exit: if a product does not match the spec, it is not shipped — and it is the factory\'s fault, not the customer\'s.',
    explanation: [
      {
        heading: 'Real output: what the client sees',
        body: "```text\n500 Internal Server Error\n```\n(TestClient with `raise_server_exceptions=False`, FastAPI 0.165). Plain text — unless you have a global `Exception` handler.",
      },
      {
        heading: 'Real output: what your test sees',
        body: "With the default `TestClient(app)`, the error is re-raised in the test:\n\n```text\nResponseValidationError\n[{'type': 'missing', 'loc': ('response', 'email'), 'msg': 'Field required', 'input': {'id': 1, 'mail': 'a@b.com'}}]\n```\nThe `loc` starts with `response` — the bug is in what you returned.",
      },
    ],
    examples: [
      {
        id: 'response-validation-demo',
        title: 'A renamed key breaks the response contract',
        language: 'python',
        filename: 'main.py',
        description: 'The endpoint returns `mail` instead of `email`.',
        code: `from fastapi import FastAPI
from fastapi.exceptions import ResponseValidationError
from fastapi.testclient import TestClient
from pydantic import BaseModel

app = FastAPI()


class UserOut(BaseModel):
    id: int
    email: str


@app.get("/users/{user_id}", response_model=UserOut)
def read_user(user_id: int):
    return {"id": user_id, "mail": "a@b.com"}


try:
    TestClient(app).get("/users/1")   # default: re-raise server errors in tests
except ResponseValidationError as exc:
    print(type(exc).__name__)
    print(exc.errors())`,
        lineByLine: [
          { lines: '9-11', text: 'The response contract: id and email.' },
          { lines: '14-16', text: 'Bug: the dict uses `mail`.' },
          { lines: '19-23', text: 'TestClient re-raises server exceptions by default, so we can inspect the error.' },
        ],
        run: 'python main.py',
        output: `ResponseValidationError
[{'type': 'missing', 'loc': ('response', 'email'), 'msg': 'Field required', 'input': {'id': 1, 'mail': 'a@b.com'}}]`,
        outputNote: 'Real output, FastAPI 0.165. A real client would receive "500 Internal Server Error".',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Adding a handler that turns ResponseValidationError into 422.',
        why: '422 tells the client to fix its request, but the bug is on the server.',
        fix: 'Keep it a 500 (your global handler can format it), and fix the code.',
      },
      {
        mistake: 'Removing `response_model` to "make the error go away".',
        why: 'You lose filtering (may leak fields like password hashes) and documentation.',
        fix: 'Fix the data mapping (e.g. `model_config = ConfigDict(from_attributes=True)` for ORM objects).',
      },
    ],
    bestPractices: [
      'Always test endpoints so ResponseValidationError shows up in CI, not production.',
      'Let your global handler return the standard 500 envelope for it.',
    ],
    realWorld:
      'After a database migration renamed `full_name` to `name`, the `/profile` endpoint started returning 500s. The logged ResponseValidationError (`loc: ("response", "full_name")`) pointed straight to the schema that needed updating.',
    quiz: [
      {
        question: 'An endpoint returns data missing a field required by its response_model. Status?',
        options: ['422', '400', '500', '200 with partial data'],
        answer: 2,
        explanation: 'It is a server bug, so the client gets 500.',
      },
      {
        question: 'What does `loc` start with in a ResponseValidationError?',
        options: ['body', 'query', 'response', 'path'],
        answer: 2,
        explanation: 'Real output: `(\'response\', \'email\')`.',
      },
      {
        question: 'By default, what does TestClient do with server exceptions?',
        options: ['Returns 500 silently', 'Re-raises them in the test', 'Ignores them', 'Retries'],
        answer: 1,
        explanation: 'Use `TestClient(app, raise_server_exceptions=False)` to get the 500 response instead.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'global-exception-handler',
    moduleId: 'm12',
    groupId: 'm12-handlers',
    title: 'Global Exception Handling (Catch-All Without Leaking Internals)',
    summary: 'Register a handler for Exception that logs the full traceback for developers but returns only a safe, generic 500 to clients.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['custom-exception-handlers', 'logging-errors'],
    related: ['error-handling-middleware', 'error-response-structure', 'debugging-fastapi', 'response-validation-errors'],
    keywords: ['global exception handler', 'catch-all', 'Exception handler', '500', 'information leakage', 'raise_server_exceptions'],
    learningObjectives: [
      'Register @app.exception_handler(Exception)',
      'Log with logger.exception and return a generic body',
      'Explain why leaking stack traces is dangerous',
      'Test the handler with raise_server_exceptions=False',
    ],
    what:
      "A **global exception handler** is a handler registered for the base `Exception` class. It catches every exception no more specific handler dealt with — i.e. **bugs** — and decides what the client sees. In FastAPI it is executed by the outermost ServerErrorMiddleware.",
    why:
      "Without it, clients get a plain-text `Internal Server Error` that does not match your JSON error format. Worse, if someone enables debug mode or returns `str(exc)`, clients see **internals**: file paths, SQL queries, library versions, sometimes secrets — gold for attackers. The global handler keeps responses consistent and safe while preserving full details in logs.",
    how:
      "1. `@app.exception_handler(Exception)` async function.\n2. Inside: `logger.exception(\"Unhandled error on %s %s\", request.method, request.url.path)` — logs the traceback.\n3. Return `JSONResponse(status_code=500, content={\"error\": {\"code\": \"internal_error\", \"message\": \"An unexpected error occurred.\"}})`.\n4. Optionally include a request id so users can quote it to support.\n5. Note: Starlette still re-raises the exception after the handler runs so the server can log it; TestClient therefore needs `raise_server_exceptions=False` to see the response.",
    when:
      'Every production API.',
    whenNot:
      'Do not use it to handle *expected* errors — give them their own exceptions/handlers with proper 4xx codes.',
    where:
      'Usually combined with an error-tracking service (Sentry, Rollbar, Datadog) that captures the exception with request context.',
    analogy:
      'A receptionist trained for emergencies: calmly tells visitors "We\'re experiencing a problem, please try again" while privately calling the engineers with every detail.',
    explanation: [
      {
        heading: 'What leaking looks like',
        body: "In the example, the bug is a `KeyError` on a config dict that also contains `db_password`. A careless handler returning `str(exc)` or the traceback would reveal file paths and code like `config = {\"db_password\": \"hunter2\"}` from the traceback source lines. The safe handler returns only:\n\n```json\n{\"error\":{\"code\":\"internal_error\",\"message\":\"An unexpected error occurred.\"}}\n```",
      },
      {
        heading: 'Testing it',
        body: 'With the default `TestClient(app)`, the original exception is re-raised inside your test (helpful for debugging). To assert on the 500 JSON body, create `TestClient(app, raise_server_exceptions=False)`.',
      },
    ],
    examples: [
      {
        id: 'global-handler',
        title: 'Safe catch-all handler',
        language: 'python',
        filename: 'main.py',
        description: 'The endpoint has a KeyError bug. The handler logs everything and returns a generic JSON 500.',
        code: `import logging

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
logger = logging.getLogger("app")

app = FastAPI()


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    # Full details go to the LOG (for developers)...
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    # ...but the CLIENT only gets a safe, generic message.
    return JSONResponse(
        status_code=500,
        content={"error": {"code": "internal_error", "message": "An unexpected error occurred."}},
    )


@app.get("/report")
def report():
    config = {"db_password": "hunter2"}
    return {"total": config["db_host"]}  # bug: KeyError


if __name__ == "__main__":
    from fastapi.testclient import TestClient

    # raise_server_exceptions=False -> behave like a real server instead of
    # re-raising the error inside the test
    client = TestClient(app, raise_server_exceptions=False)
    r = client.get("/report")
    print(r.status_code, r.text)`,
        lineByLine: [
          { lines: '12-13', text: 'Register for the base Exception class: catches anything not handled more specifically.' },
          { lines: '15', text: '`logger.exception` logs at ERROR level with the full traceback.' },
          { lines: '17-20', text: 'The client gets a consistent, safe JSON body.' },
          { lines: '23-26', text: 'A buggy endpoint: the key does not exist.' },
          { lines: '33', text: 'Make TestClient return the 500 response instead of re-raising.' },
        ],
        executionSteps: [
          '`report()` raises KeyError.',
          'No specific handler matches, so ServerErrorMiddleware calls the Exception handler.',
          'The handler logs the traceback and returns the generic 500 JSON.',
        ],
        run: 'python main.py',
        output: `ERROR app: Unhandled error on GET /report
Traceback (most recent call last):
  File ".../starlette/middleware/errors.py", line 164, in __call__
    await self.app(scope, receive, _send)
  ... (about 30 framework frames omitted) ...
  File ".../main.py", line 26, in report
    return {"total": config["db_host"]}  # bug: KeyError
                     ~~~~~~^^^^^^^^^^^
KeyError: 'db_host'
500 {"error":{"code":"internal_error","message":"An unexpected error occurred."}}`,
        outputNote: 'Real output (FastAPI 0.165); the traceback was shortened (framework frames removed, paths abbreviated). Note the log shows the secret-containing source line — logs must be access-controlled too.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Returning `{"detail": str(exc)}` or `traceback.format_exc()` to the client.',
        why: 'Leaks internal details (paths, queries, values).',
        fix: 'Generic message + request id to the client; details to logs only.',
      },
      {
        mistake: 'Not logging inside the handler.',
        why: 'Once you handle the exception yourself, the bug can go unnoticed.',
        fix: 'Always `logger.exception(...)` (or report to Sentry).',
      },
      {
        mistake: 'Using the Exception handler for expected errors.',
        why: 'Everything becomes 500; clients cannot react properly.',
        fix: 'Expected errors get their own exception classes and 4xx handlers.',
      },
    ],
    bestPractices: [
      'Register exactly one catch-all handler that logs and returns a generic 500.',
      'Include a request id in the response and logs.',
      'Report to an error tracker in production.',
      'Test it with `raise_server_exceptions=False`.',
    ],
    realWorld:
      'A security scan of a startup\'s API triggered a crash that returned a Django-style debug page full of environment variables. After moving to FastAPI with a strict global handler, the same crash returns a generic JSON 500 with a request id, and the details land in Sentry.',
    quiz: [
      {
        question: 'What should a 500 response body contain?',
        options: ['The traceback', 'str(exc)', 'A generic message and optionally a request id', 'The SQL query that failed'],
        answer: 2,
        explanation: 'Never leak internals to clients.',
      },
      {
        question: 'Why use `raise_server_exceptions=False` in tests of the global handler?',
        options: ['To speed tests up', 'Because TestClient otherwise re-raises the original exception in the test', 'To disable logging', 'It is required for all tests'],
        answer: 1,
        explanation: 'By default TestClient surfaces server exceptions; disable that to inspect the 500 response.',
      },
      {
        question: 'Which exceptions reach the `Exception` handler?',
        options: ['All HTTPExceptions', 'Only exceptions no more specific handler dealt with', 'Only validation errors', 'Only errors in middleware'],
        answer: 1,
        explanation: 'More specific handlers (HTTPException, validation, AppError) run first.',
      },
    ],
  },
];
