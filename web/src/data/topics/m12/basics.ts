import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'exceptions-in-apis',
    moduleId: 'm12',
    groupId: 'm12-basics',
    title: 'What Are Exceptions (in an API)?',
    summary: 'An exception is Python\'s way of saying "something went wrong, stop here" — in an API, every exception must end up as an HTTP response.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 12,
    prerequisites: ['python-exceptions', 'http-status-codes'],
    related: ['http-exception', 'error-flow-in-fastapi', 'custom-exceptions', 'global-exception-handler'],
    keywords: ['exception', 'raise', 'try except', 'error', 'traceback', 'expected vs unexpected errors'],
    learningObjectives: [
      'Explain what raising and catching an exception means',
      'Distinguish expected (client) errors from unexpected (server) errors',
      'Describe what FastAPI does with an exception nobody catches',
    ],
    what:
      "An **exception** is an object Python *raises* when something goes wrong (`ValueError`, `KeyError`, `ZeroDivisionError`…). Raising it immediately stops the current function and travels **up** the call stack until some `try/except` *catches* it. If nothing catches it, the program (or, in a web app, the request) fails.\n\nIn an API there are two kinds of problems:\n\n- **Expected errors** — the client did something wrong or asked for something impossible: unknown id, invalid data, missing token. You answer with a **4xx** status and a helpful message.\n- **Unexpected errors** — bugs or broken infrastructure: a typo, a crashed database. You answer with a **5xx** status and a generic message, and log the details.",
    why:
      'A web server must always send *some* response. Exceptions are how deep code (a service, a repository) can say "stop, this request cannot continue" without returning error flags through every function. FastAPI then turns the exception into a proper HTTP response.',
    how:
      "1. Code calls `raise SomeError(...)`.\n2. Python unwinds the stack looking for a matching `except`.\n3. In FastAPI, if your code does not catch it, FastAPI's exception layer checks for a registered **exception handler** for that exception type (`HTTPException` and validation errors have built-in handlers).\n4. If a handler exists, it builds a response (e.g. 404 JSON).\n5. If no handler exists, the error reaches the outermost layer, which logs the traceback and returns **500 Internal Server Error**.",
    when:
      'Raise exceptions whenever a request cannot be completed: resource not found, rule violated, permission missing.',
    whenNot:
      'Do not use exceptions for normal control flow you expect constantly (e.g. checking an optional field — use `if`). Do not catch exceptions just to hide them.',
    where:
      'Every endpoint and service layer: `raise HTTPException(404)` in a route, `raise InsufficientFundsError` in a service, Pydantic raising `ValidationError` for bad input.',
    analogy:
      'An exception is a fire alarm. Whoever hears it first and knows what to do (an `except` block or exception handler) responds. If nobody does, the whole building (request) is evacuated — a 500.',
    explanation: [
      {
        heading: 'Python refresher: try / except / else / finally',
        body: '`try` runs code that might fail; `except` handles a specific error; `else` runs only if nothing failed; `finally` always runs (cleanup). See the runnable example below.',
      },
      {
        heading: 'Expected vs unexpected — the golden rule',
        body: "- Expected (client's fault) → **4xx** + clear message the client can act on.\n- Unexpected (server's fault) → **500** + generic message; the details go to **logs**, never to the client.",
      },
      {
        heading: 'What happens with no handler (real output)',
        body: "A `def` endpoint computing `sum(scores) / len(scores)` with an empty list raises `ZeroDivisionError`. With no handler and `debug=False`, the client receives:\n\n```text\n500 text/plain; charset=utf-8\nInternal Server Error\n```\nThe traceback is printed to the server log only.",
      },
    ],
    visual: {
      type: 'custom',
      title: 'How errors travel through the application',
      caption: 'From raise, through exception handlers, to the response.',
      component: 'error-flow',
    },
    examples: [
      {
        id: 'exc-basics-runnable',
        title: 'Raising and catching exceptions',
        language: 'python',
        filename: 'exceptions_basics.py',
        description: 'A function that raises `ValueError` for bad input, and a loop that catches it.',
        code: `def parse_age(text: str) -> int:
    age = int(text)              # may raise ValueError
    if age < 0:
        raise ValueError("age cannot be negative")
    return age


for raw in ["25", "abc", "-3"]:
    try:
        age = parse_age(raw)
    except ValueError as exc:
        print(f"{raw!r:6} -> error: {exc}")
    else:
        print(f"{raw!r:6} -> ok: {age}")
    finally:
        print("       (finally always runs)")`,
        lineByLine: [
          { lines: '2', text: '`int("abc")` raises ValueError automatically.' },
          { lines: '3-4', text: 'We raise our own ValueError for a rule violation.' },
          { lines: '9-10', text: 'Code that might fail goes in `try`.' },
          { lines: '11-12', text: 'Catch ValueError and keep the exception object as `exc` to read its message.' },
          { lines: '13-14', text: '`else` runs only when no exception happened.' },
          { lines: '15-16', text: '`finally` runs in every case — ideal for cleanup.' },
        ],
        run: 'python exceptions_basics.py',
        output: `'25'   -> ok: 25
       (finally always runs)
'abc'  -> error: invalid literal for int() with base 10: 'abc'
       (finally always runs)
'-3'   -> error: age cannot be negative
       (finally always runs)`,
        runnable: true,
      },
    ],
    commonMistakes: [
      {
        mistake: 'A bare `except:` or `except Exception: pass` around everything.',
        why: 'Bugs disappear silently and you return wrong data with status 200.',
        fix: 'Catch specific exceptions you can handle; let the rest reach the global handler, which logs them.',
      },
      {
        mistake: 'Returning error dictionaries with status 200 (`return {"error": "not found"}`).',
        why: 'Clients, caches and monitoring think the request succeeded.',
        fix: 'Raise `HTTPException` with the right 4xx status.',
      },
    ],
    bestPractices: [
      'Raise early when a request cannot succeed.',
      'Map expected errors to 4xx with helpful messages; unexpected ones to a generic 500.',
      'Log unexpected errors with tracebacks.',
    ],
    realWorld:
      'In a food-delivery API, "restaurant closed" is an expected error (409 with a message shown to the user), while "Redis connection refused" is unexpected (500, generic message, alert to on-call).',
    quiz: [
      {
        question: 'An exception is raised in an endpoint and nothing handles it. What does the client receive (debug off)?',
        options: ['200 with null', '500 Internal Server Error', '404 Not Found', 'The full traceback'],
        answer: 1,
        explanation: 'Unhandled exceptions become 500 with a generic body; the traceback goes to the server log.',
      },
      {
        question: 'A user requests a product id that does not exist. This is…',
        options: ['An unexpected error → 500', 'An expected error → 404', 'Not an error → 200 with empty body', 'A validation error → 422'],
        answer: 1,
        explanation: 'It is the client asking for something that does not exist — an expected 4xx error.',
      },
      {
        question: 'When does a `finally` block run?',
        options: ['Only on errors', 'Only on success', 'Always', 'Never in async code'],
        answer: 2,
        explanation: '`finally` always runs, which makes it ideal for cleanup.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'http-exception',
    moduleId: 'm12',
    groupId: 'm12-basics',
    title: 'HTTPException: detail and headers',
    summary: 'Raise HTTPException(status_code, detail, headers) anywhere in a request to stop and return an error response.',
    kind: 'tool',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['exceptions-in-apis', 'status-codes-in-fastapi'],
    related: ['choosing-error-status-codes', 'custom-exception-handlers', 'oauth2-password-bearer', 'error-response-structure'],
    keywords: ['HTTPException', 'raise HTTPException', 'detail', 'headers', 'WWW-Authenticate', 'status module', '404'],
    learningObjectives: [
      'Raise HTTPException with a status code and detail',
      'Use a dict as detail for structured errors',
      'Add response headers such as WWW-Authenticate',
      'Know why you must raise, not return, an HTTPException',
    ],
    what:
      "`HTTPException` is FastAPI's built-in exception for **expected** HTTP errors. When you `raise HTTPException(status_code=404, detail=\"User not found\")`, FastAPI stops processing and sends `404` with the JSON body `{\"detail\": \"User not found\"}`.\n\n- `status_code` — the HTTP status (use `fastapi.status` constants for readability).\n- `detail` — anything JSON-serializable: a string, a dict or a list.\n- `headers` — optional extra response headers (e.g. `WWW-Authenticate` for 401, `Retry-After` for 429).",
    why:
      'It is the simplest correct way to return an error: one line, works from endpoints **and** from dependencies or helper functions called by them (because exceptions travel up the call stack).',
    how:
      "1. Your code raises `HTTPException`.\n2. It propagates up to FastAPI's exception layer.\n3. The built-in handler builds `JSONResponse({\"detail\": exc.detail}, status_code=exc.status_code, headers=exc.headers)`.\n4. Middleware sees a normal response; the client gets the error.",
    when:
      'Any expected error in a route or dependency: not found, forbidden, bad request, conflict, unauthorized.',
    whenNot:
      'Inside pure business/service code that should not know about HTTP — raise your own domain exceptions there and convert them with a handler (see custom exceptions).',
    where:
      '`get_current_user` dependencies raising 401, CRUD routes raising 404, ML APIs raising 400 for unsupported model versions.',
    analogy:
      'A referee\'s whistle: play stops immediately, and the referee shows a card (status code) and says why (detail).',
    explanation: [
      {
        heading: 'Raise, never return',
        body: "Returning the exception object is a classic bug. Real output for `return HTTPException(status_code=404, detail=\"nope\")`:\n\n```text\n/returned 200 {\"status_code\":404,\"detail\":\"nope\",\"headers\":null}\n```\n\nThe client gets **200** with a weird body. Always `raise`.",
      },
      {
        heading: 'Use the status module',
        body: '`from fastapi import status` → `status.HTTP_404_NOT_FOUND`, `status.HTTP_401_UNAUTHORIZED`… Your editor autocompletes them and the code reads clearly.',
      },
      {
        heading: 'fastapi.HTTPException vs starlette.exceptions.HTTPException',
        body: 'FastAPI\'s `HTTPException` is a subclass of Starlette\'s that also accepts any JSON-able `detail` and `headers`. Starlette raises *its own* version for automatic 404 (no route) and 405 (wrong method). That matters when you register handlers — see custom exception handlers.',
      },
    ],
    syntax: 'raise HTTPException(\n    status_code=status.HTTP_404_NOT_FOUND,\n    detail="Item not found",\n    headers={"X-Error": "..."},\n)',
    examples: [
      {
        id: 'http-exception-variants',
        title: 'detail as string, detail as dict, and headers',
        language: 'python',
        filename: 'main.py',
        description: 'Three endpoints showing the three ways you will use HTTPException.',
        code: `from fastapi import FastAPI, HTTPException, status

app = FastAPI()

users = {1: "alice", 2: "bob"}


@app.get("/users/{user_id}")
def read_user(user_id: int):
    if user_id not in users:
        raise HTTPException(status_code=404, detail="User not found")
    return {"id": user_id, "name": users[user_id]}


@app.get("/me")
def read_me(token: str | None = None):
    if token != "secret-token":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return {"name": "alice"}


@app.post("/orders")
def create_order(quantity: int):
    if quantity > 10:
        raise HTTPException(
            status_code=400,
            detail={"code": "too_many", "message": "Max 10 items per order", "max": 10},
        )
    return {"quantity": quantity}`,
        lineByLine: [
          { lines: '10-11', text: 'Unknown id → stop with 404 and a string detail.' },
          { lines: '17-22', text: 'Missing/wrong token → 401. The `WWW-Authenticate` header tells clients which auth scheme to use (required by the HTTP spec for 401).' },
          { lines: '28-32', text: 'A dict detail gives clients a machine-readable code plus extra data.' },
        ],
        executionSteps: [
          '`GET /users/9`: the id is not in `users`, so HTTPException(404) is raised.',
          'FastAPI\'s built-in handler converts it to JSON `{"detail": "User not found"}` with status 404.',
          '`GET /me` without a token: 401 plus the `WWW-Authenticate: Bearer` header.',
          '`POST /orders?quantity=50`: 400 with the dict detail serialized as JSON.',
        ],
        run: 'fastapi dev main.py',
        request: 'GET /users/1\nGET /users/9\nGET /me\nPOST /orders?quantity=50',
        output: `GET /users/1  -> 200 {'id': 1, 'name': 'alice'}
GET /users/9  -> 404 {'detail': 'User not found'}
GET /me       -> 401 {'detail': 'Not authenticated'} | WWW-Authenticate: Bearer
POST /orders?quantity=50 -> 400 {'detail': {'code': 'too_many', 'message': 'Max 10 items per order', 'max': 10}}`,
        outputNote: 'Real output via TestClient (FastAPI 0.165), printed as Python dicts with r.json().',
      },
    ],
    commonMistakes: [
      {
        mistake: '`return HTTPException(...)` instead of `raise`.',
        why: 'The object is serialized as a normal 200 response (real output above).',
        fix: 'Use `raise HTTPException(...)`.',
      },
      {
        mistake: 'Putting exception messages from the database or stack in `detail`.',
        why: 'Leaks internals (table names, SQL) to clients.',
        fix: 'Write short, user-facing messages; log internals separately.',
      },
      {
        mistake: '401 without `WWW-Authenticate`.',
        why: 'The HTTP spec expects it, and some clients rely on it.',
        fix: 'Add `headers={"WWW-Authenticate": "Bearer"}` for bearer-token auth.',
      },
    ],
    bestPractices: [
      'Use `fastapi.status` constants.',
      'Keep `detail` short and actionable; use a dict with a stable `code` for machine-readable errors.',
      'Raise from dependencies to protect many routes at once.',
    ],
    realWorld:
      'GitHub\'s API returns `404` with `{"message": "Not Found", "documentation_url": "..."}` for private repos you cannot see — the same idea as an HTTPException with a structured detail.',
    quiz: [
      {
        question: 'What does `raise HTTPException(status_code=404, detail="Nope")` send by default?',
        options: ['404 with {"error": "Nope"}', '404 with {"detail": "Nope"}', '200 with {"detail": "Nope"}', '500'],
        answer: 1,
        explanation: 'The default handler wraps the detail under the key "detail".',
      },
      {
        question: 'What happens if you `return HTTPException(...)`?',
        options: ['Same as raise', 'The client gets 200 with the exception serialized as JSON', 'A 500 error', 'A 404'],
        answer: 1,
        explanation: 'Real output: `200 {"status_code":404,"detail":"nope","headers":null}`.',
      },
      {
        question: 'Which header should usually accompany a 401?',
        options: ['Location', 'WWW-Authenticate', 'Retry-After', 'Content-Encoding'],
        answer: 1,
        explanation: '`WWW-Authenticate` tells the client how to authenticate.',
      },
    ],
    challenge: {
      title: 'Rate-limit message',
      description: 'Write `GET /search` that raises 429 with detail "Too many requests" and a `Retry-After: 30` header when a query parameter `q` equals "spam".',
      hints: ['429 is `status.HTTP_429_TOO_MANY_REQUESTS`.', 'Pass `headers={"Retry-After": "30"}`.'],
      solution: `from fastapi import FastAPI, HTTPException, status

app = FastAPI()


@app.get("/search")
def search(q: str):
    if q == "spam":
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many requests",
            headers={"Retry-After": "30"},
        )
    return {"results": [], "q": q}`,
      solutionExplanation: 'HTTPException headers are copied to the response, so clients know when to retry.',
    },
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'error-status-codes',
    moduleId: 'm12',
    groupId: 'm12-basics',
    title: 'HTTP Status Codes in Errors',
    summary: 'The 4xx and 5xx codes you will actually use in APIs, what each one means, and how clients react to them.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 12,
    prerequisites: ['http-status-codes'],
    related: ['choosing-error-status-codes', 'http-exception', 'rate-limiting'],
    keywords: ['4xx', '5xx', '400', '401', '403', '404', '405', '409', '422', '429', '500', '502', '503'],
    learningObjectives: [
      'Know the meaning of the common 4xx and 5xx codes',
      'Understand that 4xx = client must change something, 5xx = server problem',
      'Know which codes FastAPI produces automatically',
    ],
    what:
      "Error status codes come in two families:\n\n- **4xx — client errors**: the request was wrong or not allowed. Retrying the *same* request will fail again.\n- **5xx — server errors**: the request may have been fine, but the server failed. Retrying later might work.",
    why:
      'Status codes are the first thing clients, browsers, proxies, retry libraries and monitoring tools look at. The right code lets a frontend show the login page on 401, a "not found" page on 404, and lets a load balancer retry on 503.',
    how:
      "The codes you will use most:\n\n```text\n400 Bad Request          - request makes no sense for business rules\n401 Unauthorized         - not authenticated (no/invalid token)\n403 Forbidden            - authenticated, but not allowed\n404 Not Found            - resource or route does not exist\n405 Method Not Allowed   - route exists, wrong method (automatic)\n409 Conflict             - clashes with current state (duplicate email)\n422 Unprocessable Content- validation failed (automatic in FastAPI)\n429 Too Many Requests    - rate limit hit\n500 Internal Server Error- bug / unhandled exception (automatic)\n502 Bad Gateway          - upstream service returned garbage\n503 Service Unavailable  - temporarily down / overloaded / model not loaded\n504 Gateway Timeout      - upstream service too slow\n```",
    when:
      'Every error response. Pick the most specific code that matches the situation.',
    where:
      'Frontends branch on status (`if (res.status === 401) redirectToLogin()`); retry libraries retry 502/503/504 but not 4xx; dashboards alert on 5xx rate.',
    analogy:
      '4xx is a shop assistant saying "you filled the form in wrong" — fix it and try again. 5xx is "our card machine is broken" — not your fault, try later.',
    explanation: [
      {
        heading: 'Codes FastAPI sends for you',
        body: "- **404** when no route matches the path.\n- **405** when the path exists but not for that method.\n- **422** when request validation fails.\n- **500** when an exception is unhandled.\n\nReal output from one app:\n\n```text\nGET    /no-such-route  404\nDELETE /items/1        405\nGET    /items/abc      422\nGET    /boom           500\n```",
      },
      {
        heading: '401 vs 403 in one sentence',
        body: '401 = "I don\'t know who you are" (log in). 403 = "I know who you are, and you can\'t do this" (logging in again won\'t help).',
      },
    ],
    examples: [
      {
        id: 'status-codes-runnable',
        title: 'Look up status codes with the standard library',
        language: 'python',
        filename: 'codes.py',
        description: '`http.HTTPStatus` knows every standard code and its official phrase.',
        code: `from http import HTTPStatus

for code in (400, 401, 403, 404, 409, 422, 429, 500, 503):
    s = HTTPStatus(code)
    kind = "client error" if 400 <= code < 500 else "server error"
    print(code, s.phrase, "-", kind)`,
        lineByLine: [
          { lines: '1', text: '`HTTPStatus` is an enum of all standard status codes.' },
          { lines: '4', text: 'Look up a code to get its official reason phrase.' },
        ],
        run: 'python codes.py',
        output: `400 Bad Request - client error
401 Unauthorized - client error
403 Forbidden - client error
404 Not Found - client error
409 Conflict - client error
422 Unprocessable Content - client error
429 Too Many Requests - client error
500 Internal Server Error - server error
503 Service Unavailable - server error`,
        outputNote: 'Real output, Python 3.13. Note 422 is now officially "Unprocessable Content" (older docs say "Unprocessable Entity").',
        runnable: true,
      },
    ],
    commonMistakes: [
      {
        mistake: 'Returning 500 for client mistakes (e.g. letting a KeyError from bad input crash the endpoint).',
        why: 'Monitoring treats it as a server bug and clients cannot tell they should fix their request.',
        fix: 'Validate input and raise a 4xx deliberately.',
      },
      {
        mistake: 'Using 200 for everything with `{"success": false}` in the body.',
        why: 'Breaks HTTP semantics, caching and every standard client tool.',
        fix: 'Use real status codes.',
      },
    ],
    bestPractices: [
      'Pick the most specific code; when unsure between two 4xx codes, see the decision guide.',
      'Document the error codes each endpoint can return (`responses=` in the route decorator).',
      'Alert on 5xx rates, not on 4xx (which are often normal user behaviour).',
    ],
    realWorld:
      'An ML inference API returns 503 with `Retry-After` while the model is still loading at startup. The Kubernetes readiness probe and client retry logic both understand 503 and wait, instead of treating it as a crash.',
    quiz: [
      {
        question: 'Which family means "the server failed"?',
        options: ['2xx', '3xx', '4xx', '5xx'],
        answer: 3,
        explanation: '5xx codes are server errors.',
      },
      {
        question: 'A user tries to register with an email that already exists. Best code?',
        options: ['400', '404', '409', '500'],
        answer: 2,
        explanation: '409 Conflict: the request conflicts with the current state of the resource.',
      },
      {
        question: 'Which status does FastAPI return automatically for a wrong HTTP method on an existing path?',
        options: ['404', '405', '400', '422'],
        answer: 1,
        explanation: '405 Method Not Allowed.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'choosing-error-status-codes',
    moduleId: 'm12',
    groupId: 'm12-basics',
    title: '400 vs 401 vs 403 vs 404 vs 422 vs 500: Which One?',
    summary: 'A decision guide with a clear table and one real endpoint that produces each code in the right situation.',
    kind: 'decision',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['error-status-codes', 'http-exception'],
    related: ['validation-errors', 'authn-vs-authz', 'global-exception-handler', 'ml-error-handling-status-codes'],
    keywords: ['400 vs 422', '401 vs 403', '404', '500', 'which status code', 'decision', 'bad request', 'forbidden'],
    learningObjectives: [
      'Choose the correct status for any error situation',
      'Explain the difference between 400 and 422, and 401 and 403',
      'Know when to hide existence with 404 instead of 403',
    ],
    what:
      "A practical decision guide for the six codes beginners mix up most. Ask the questions **in this order**:\n\n1. Could the request even be parsed into the expected types/shape? No → **422**.\n2. Do we know who the caller is (valid token)? No → **401**.\n3. Does the requested resource exist? No → **404**.\n4. Is this caller allowed to do this to this resource? No → **403**.\n5. Is the (well-formed) request meaningful under business rules? No → **400** (or 409 for conflicts).\n6. Did our own code or infrastructure fail? → **500**.",
    why:
      'Consistent codes make your API predictable: frontends handle each case once, logs and dashboards are meaningful, and security is better (no hints for attackers).',
    how:
      "Decision table:\n\n```text\nCode | Means                         | Typical cause                         | Client should\n-----+-------------------------------+---------------------------------------+------------------------\n400  | Bad request (business rule)   | end_date before start_date, same text  | fix the request logic\n401  | Not authenticated             | missing/expired/invalid token          | log in / refresh token\n403  | Authenticated but not allowed | user edits someone else's document     | give up (or ask admin)\n404  | Not found                     | unknown id, unknown route              | check the id/URL\n422  | Validation failed             | wrong type, missing field, too short   | fix the field shown\n500  | Server bug / crash            | unhandled exception                    | retry later, report\n```\n\nFastAPI produces 422 and 500 automatically; you raise 400/401/403/404 yourself.",
    when:
      'Every time you write `raise HTTPException(...)`.',
    whenNot:
      'Do not invent creative codes (e.g. 418) for normal errors, and do not send 500 on purpose for client mistakes.',
    where:
      'Auth dependencies (401), ownership checks (403), CRUD lookups (404), business rules in services (400/409).',
    analogy:
      'A nightclub: 422 = your ID card is unreadable; 401 = you have no ID; 404 = that club does not exist; 403 = you have ID but you are not on the VIP list; 400 = you asked for a table for -3 people; 500 = the club caught fire.',
    explanation: [
      {
        heading: '400 vs 422',
        body: "- **422**: the data does not match the *schema* — wrong type, missing field, string too short. FastAPI/Pydantic produce it automatically.\n- **400**: the data matches the schema but violates a *business rule* your code checks (\"new text is identical to old text\", \"cannot cancel a shipped order\" — or 409 if it is a state conflict).",
      },
      {
        heading: '401 vs 403',
        body: "- **401 Unauthorized** (badly named — it really means *unauthenticated*): no token, expired token, bad signature. Include `WWW-Authenticate`.\n- **403 Forbidden**: valid identity, insufficient permission (wrong role, not the owner).",
      },
      {
        heading: '403 vs 404 for security',
        body: 'If revealing that a resource exists is itself a leak (private repos, other users\' invoices), return **404** to unauthorized callers instead of 403. GitHub does this for private repositories.',
      },
      {
        heading: 'Validation runs before your checks',
        body: 'Because validation happens before the endpoint runs, a request with an empty `text` AND no token gets **422**, not 401. If you need auth to win, do auth in a dependency that does not depend on the body — but most APIs accept this order.',
      },
    ],
    examples: [
      {
        id: 'status-decision-demo',
        title: 'One endpoint, every error code in the right place',
        language: 'python',
        filename: 'main.py',
        description: 'Editing a document: authentication → existence → permission → business rule. Validation (422) happens automatically before the function runs.',
        code: `from typing import Annotated

from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

app = FastAPI()

TOKENS = {"tok-alice": "alice", "tok-bob": "bob"}
DOCS = {1: {"owner": "alice", "text": "Alice's notes"}}


class Edit(BaseModel):
    text: str = Field(min_length=1)


@app.put("/docs/{doc_id}")
def edit_doc(doc_id: int, edit: Edit, authorization: Annotated[str | None, Header()] = None):
    user = TOKENS.get(authorization or "")
    if user is None:                                   # who are you?
        raise HTTPException(401, "Missing or invalid token",
                            headers={"WWW-Authenticate": "Bearer"})
    doc = DOCS.get(doc_id)
    if doc is None:                                    # does it exist?
        raise HTTPException(404, "Document not found")
    if doc["owner"] != user:                           # are you allowed?
        raise HTTPException(403, "You can only edit your own documents")
    if edit.text.strip() == doc["text"]:               # valid shape, but makes no sense
        raise HTTPException(400, "New text is identical to the current text")
    doc["text"] = edit.text
    return {"id": doc_id, "text": doc["text"]}`,
        lineByLine: [
          { lines: '12-13', text: 'Schema rule: text must have at least 1 character → violations become 422 automatically.' },
          { lines: '17', text: 'The token is read from the `Authorization` header (simplified — real apps use OAuth2PasswordBearer, m10).' },
          { lines: '18-21', text: 'Unknown token → 401 with WWW-Authenticate.' },
          { lines: '22-24', text: 'Unknown document → 404.' },
          { lines: '25-26', text: 'Known user, but not the owner → 403.' },
          { lines: '27-28', text: 'Schema-valid but pointless request → 400.' },
        ],
        executionSteps: [
          'FastAPI validates `doc_id` and the JSON body; failures → 422 before the function runs.',
          'The function checks authentication (401), existence (404), permission (403) and business rules (400) in that order.',
          'If all checks pass, the document is updated and 200 is returned.',
        ],
        run: 'fastapi dev main.py',
        request: 'PUT /docs/{id} with different tokens and bodies',
        output: `no token             -> 401 {"detail":"Missing or invalid token"}
bob edits alice doc  -> 403 {"detail":"You can only edit your own documents"}
unknown doc          -> 404 {"detail":"Document not found"}
empty text           -> 422 {"detail":[{"type":"string_too_short","loc":["body","text"],"msg":"String should have at least 1 character","input":"","ctx":{"min_length":1}}]}
same text            -> 400 {"detail":"New text is identical to the current text"}
ok                   -> 200 {"id":1,"text":"v2"}`,
        outputNote: 'Real output via TestClient (FastAPI 0.165). Test case labels were printed by the test script.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Returning 403 when the token is missing.',
        why: 'The client cannot tell it should log in.',
        fix: 'Missing/invalid credentials → 401; valid but not allowed → 403.',
      },
      {
        mistake: 'Raising 400 for type errors you could declare in the schema.',
        why: 'You duplicate what Pydantic does better, with less detailed messages.',
        fix: 'Declare constraints (`Field(gt=0)`, types) and let FastAPI return 422.',
      },
      {
        mistake: 'Checking permission before existence and returning 403 for ids that do not exist.',
        why: 'Inconsistent and confusing; or, conversely, leaks existence of private resources.',
        fix: 'Choose one policy deliberately: 404-then-403, or 404 for everything the caller may not see.',
      },
    ],
    bestPractices: [
      'Follow the order: 422 → 401 → 404 → 403 → 400/409 → 500.',
      'Put auth checks in dependencies so every route behaves the same.',
      'Use 404 instead of 403 when existence itself is sensitive.',
      'Never raise 500 deliberately — 500 means "bug".',
    ],
    realWorld:
      'A React app handles errors centrally: 401 → redirect to login, 403 → "You don\'t have access" page, 404 → "Not found" page, 422 → highlight form fields from `loc`, 400/409 → toast with `detail`, 500 → "Something went wrong, try again" with the request id.',
    quiz: [
      {
        question: 'A logged-in "viewer" tries to delete a project (only admins can). Code?',
        options: ['400', '401', '403', '404'],
        answer: 2,
        explanation: 'The user is authenticated but not allowed → 403.',
      },
      {
        question: 'The JSON body has `"quantity": "lots"` where an int is expected. Code?',
        options: ['400', '422', '500', '404'],
        answer: 1,
        explanation: 'A schema/type violation → FastAPI returns 422 automatically.',
      },
      {
        question: 'A booking request has end_date before start_date (both valid dates). Code?',
        options: ['422 always', '400 (business rule) — or 422 if you encode the rule in a Pydantic model validator', '401', '500'],
        answer: 1,
        explanation: 'It is a business rule. If you check it in your code, use 400; if you put it in a model validator, FastAPI reports it as 422. Both are defensible — be consistent.',
      },
      {
        question: 'Your endpoint crashes with AttributeError because of a typo. Code?',
        options: ['400', '404', '422', '500'],
        answer: 3,
        explanation: 'A bug in your code → 500 (and a log entry).',
      },
    ],
  },
];
