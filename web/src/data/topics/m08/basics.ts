import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'dependency-injection',
    moduleId: 'm08',
    groupId: 'm08-basics',
    title: 'What Is Dependency Injection?',
    summary: 'Dependency injection means a piece of code receives the things it needs from outside instead of creating them itself — FastAPI does this for your endpoints with Depends().',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['python-functions', 'python-classes-oop', 'first-endpoint'],
    related: ['why-dependency-injection', 'depends', 'services-folder', 'dependency-overrides'],
    keywords: ['dependency injection', 'DI', 'inversion of control', 'dependency', 'Depends', 'provider'],
    learningObjectives: [
      'Define "dependency" and "injection" in plain words',
      'Show DI in plain Python (no framework)',
      'Describe what FastAPI’s DI system does for an endpoint',
    ],
    what:
      'A **dependency** is something your code needs to do its job: a database session, a settings object, an email sender, the current user.\n\n**Dependency injection (DI)** means that code does **not create** its dependencies itself; they are **given to it** ("injected") from outside — usually as function arguments or constructor parameters.\n\nIn FastAPI, an endpoint *declares* a dependency with `Depends(some_function)`. For every request FastAPI calls `some_function` (resolving *its* dependencies too) and passes the result into your endpoint.',
    why: 'If a function creates its own database connection or email client, you cannot reuse it with another one, and you cannot test it without a real database or mail server. When the dependency is handed in, you can pass the real thing in production and a fake in tests — the function does not change.',
    how:
      'Plain Python DI: `SignupService(mailer)` receives its mailer in `__init__` instead of doing `self.mailer = SMTPMailer()` inside.\n\nFastAPI DI, per request:\n1. FastAPI inspects the endpoint signature and finds parameters declared with `Depends(...)`.\n2. It builds a **dependency graph** (dependencies may have their own dependencies).\n3. It resolves the graph from the leaves up: reads query/header/body values the dependencies ask for, calls each dependency once (cached per request).\n4. It calls your endpoint with the results.\n5. After the response, it runs clean-up code of `yield` dependencies.',
    when: 'Whenever an endpoint needs shared logic or a resource: DB sessions, authentication, settings, pagination, services, feature flags, rate limiting.',
    whenNot: 'Do not wrap trivial values in dependencies just because you can — a simple query parameter is clearer as a normal parameter.',
    where: 'Every serious FastAPI app: `SessionDep`, `CurrentUser`, `SettingsDep` appear in almost every endpoint signature. DI also exists in Spring (Java), ASP.NET, Angular and NestJS.',
    analogy: 'A chef does not grow vegetables or forge knives before cooking. They say "I need onions and a sharp knife", and the kitchen staff puts them on the counter. The chef (endpoint) declares needs; the kitchen (FastAPI) provides them — and could hand over plastic practice knives during training (tests).',
    explanation: [
      {
        heading: 'Vocabulary',
        body: '- **Dependency / dependable** — the function or class you pass to `Depends()`.\n- **Dependant** — the endpoint (or other dependency) that needs it.\n- **Provider** — another name for a function that provides a value.\n- **Injection** — FastAPI passing the result into the dependant.\n- **Inversion of control** — the general idea: the framework calls your code and supplies what it needs, rather than your code assembling everything.',
      },
      {
        heading: 'What FastAPI adds on top of plain DI',
        body: 'FastAPI’s dependencies are full "mini endpoints": they can declare query, path, header, cookie and body parameters (validated and documented in OpenAPI), raise `HTTPException` to stop the request, be `async`, use `yield` for setup/teardown, and be replaced in tests with `app.dependency_overrides`.',
      },
    ],
    examples: [
      {
        id: 'di-plain-python',
        title: 'Dependency injection without any framework',
        language: 'python',
        filename: 'plain_di.py',
        description: 'The service receives its mailer from outside, so production and tests can give it different mailers.',
        code: `# Dependency injection without any framework


class EmailSender:
    def send(self, to: str, text: str) -> None:
        print(f"[SMTP] to={to}: {text}")


class FakeEmailSender:
    def __init__(self):
        self.sent = []

    def send(self, to: str, text: str) -> None:
        self.sent.append((to, text))


class SignupService:
    def __init__(self, mailer):          # the dependency is INJECTED from outside
        self.mailer = mailer

    def signup(self, email: str) -> None:
        self.mailer.send(email, "Welcome!")


# Production wiring
SignupService(EmailSender()).signup("asha@example.com")

# Test wiring: same service, fake dependency, nothing really sent
fake = FakeEmailSender()
SignupService(fake).signup("ravi@example.com")
print(fake.sent)`,
        lineByLine: [
          { lines: '4-6', text: 'The "real" dependency (imagine it talks to a mail server).' },
          { lines: '9-14', text: 'A fake with the same `send` method that just records calls.' },
          { lines: '17-19', text: 'The service does not create a mailer — it receives one.' },
          { lines: '26', text: 'Production: inject the real sender.' },
          { lines: '29-31', text: 'Test: inject the fake and inspect what would have been sent.' },
        ],
        output: `[SMTP] to=asha@example.com: Welcome!
[('ravi@example.com', 'Welcome!')]`,
        runnable: true,
      },
      {
        id: 'di-fastapi-first',
        title: 'The same idea in FastAPI',
        language: 'python',
        filename: 'main.py',
        description: 'Two endpoints declare that they need pagination; FastAPI calls the dependency and injects the result. (Explained in detail in the next topics.)',
        code: `from typing import Annotated

from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

app = FastAPI()


def pagination(skip: int = 0, limit: int = 10) -> dict:
    return {"skip": skip, "limit": min(limit, 100)}


@app.get("/items")
def list_items(page: Annotated[dict, Depends(pagination)]):
    return {"endpoint": "items", **page}


@app.get("/users")
def list_users(page: Annotated[dict, Depends(pagination)]):
    return {"endpoint": "users", **page}


client = TestClient(app)
print(client.get("/items").json())
print(client.get("/users?skip=20&limit=500").json())
print(client.get("/items?limit=abc").status_code)
print([p["name"] for p in app.openapi()["paths"]["/items"]["get"]["parameters"]])`,
        lineByLine: [
          { lines: '9-10', text: 'A dependency is just a function. Its parameters are read from the request (here: query parameters).' },
          { lines: '14', text: '`Depends(pagination)` — "before running me, call pagination and give me the result".' },
          { lines: '27', text: 'Dependency parameters are validated: "abc" → 422.' },
          { lines: '28', text: 'And documented: skip and limit appear as query parameters of /items.' },
        ],
        executionSteps: [
          'GET /users?skip=20&limit=500 arrives.',
          'FastAPI sees list_users needs pagination(), reads skip and limit from the query string and validates them.',
          'pagination returns {"skip": 20, "limit": 100} (capped).',
          'list_users is called with page = that dict and returns the JSON.',
        ],
        output: `{'endpoint': 'items', 'skip': 0, 'limit': 10}
{'endpoint': 'users', 'skip': 20, 'limit': 100}
422
['skip', 'limit']`,
      },
    ],
    commonMistakes: [
      { mistake: 'Calling the dependency yourself: `Depends(pagination())`.', why: 'You pass the *result* (a dict) instead of the function; FastAPI cannot call it.', fix: 'Pass the function object: `Depends(pagination)`.' },
      { mistake: 'Creating resources inside endpoints (`db = SessionLocal()` in each function).', why: 'Duplicated code, forgotten clean-up and untestable endpoints.', fix: 'Provide them with a dependency.' },
    ],
    bestPractices: [
      'Let endpoints declare what they need; keep creation logic in dependencies.',
      'Inject collaborators into services via their constructor.',
      'Think "what would I want to fake in a test?" — that should be a dependency.',
    ],
    realWorld: 'In a typical FastAPI SaaS backend, nearly every endpoint looks like `def handler(..., session: SessionDep, user: CurrentUser)`. Database handling and authentication exist exactly once, as dependencies, and tests replace both with fakes.',
    quiz: [
      { question: 'What does "injection" mean in dependency injection?', options: ['Inserting SQL', 'Giving code its dependencies from outside', 'Importing a module', 'Monkey-patching'], answer: 1, explanation: 'Dependencies are passed in rather than created internally.' },
      { question: 'Which is correct?', options: ['Depends(get_db())', 'Depends(get_db)', 'Depends("get_db")', 'Depends[get_db]'], answer: 1, explanation: 'Pass the callable; FastAPI calls it per request.' },
      { question: 'Can a FastAPI dependency read query parameters?', options: ['No', 'Yes, and they are validated and documented', 'Only headers', 'Only in classes'], answer: 1, explanation: 'Dependencies declare parameters exactly like endpoints.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'why-dependency-injection',
    moduleId: 'm08',
    groupId: 'm08-basics',
    title: 'Why Dependency Injection?',
    summary: 'DI removes duplicated code, centralises security and resource handling, and makes every endpoint testable with fakes.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 10,
    prerequisites: ['dependency-injection'],
    related: ['dependency-overrides', 'auth-dependency-basics', 'database-session-dependency', 'separating-business-logic'],
    keywords: ['benefits of DI', 'reuse', 'testability', 'separation of concerns', 'DRY'],
    learningObjectives: [
      'List the main benefits of DI in FastAPI',
      'Recognise code that should become a dependency',
    ],
    what: 'This topic is about the *reasons* to use DI. The short version: **write shared logic once, declare it where needed, swap it when testing.**',
    why:
      '1. **No duplication (DRY)** — authentication, pagination and DB session code is written once instead of copy-pasted into 50 endpoints.\n2. **Security by default** — a check attached to a router or app cannot be forgotten on new endpoints.\n3. **Resource safety** — `yield` dependencies always close sessions/files, even when errors happen.\n4. **Testability** — `app.dependency_overrides` replaces the database, auth or external APIs with fakes.\n5. **Documentation** — parameters used by dependencies appear in OpenAPI automatically.\n6. **Readability** — the endpoint signature lists exactly what it needs.',
    how: 'Spot repeated "preparation" code at the start of endpoints (reading a token, opening a session, parsing filters). Move it into a function, declare it with `Depends`, and reuse it.',
    when: 'As soon as two endpoints need the same preparation, or one endpoint needs something you would like to fake in tests.',
    whenNot: 'One-off logic used by a single endpoint and not worth faking can stay inline.',
    where: 'Authentication (`CurrentUser`), DB sessions (`SessionDep`), settings (`SettingsDep`), external API clients, permission checks.',
    explanation: [
      {
        heading: 'Before and after',
        body: 'Before (repeated in every endpoint):\n\n```python\n@app.get("/orders")\ndef orders(authorization: str | None = Header(None)):\n    if not authorization: raise HTTPException(401)\n    user = decode(authorization)\n    db = SessionLocal()\n    try:\n        ...\n    finally:\n        db.close()\n```\n\nAfter:\n\n```python\n@app.get("/orders")\ndef orders(user: CurrentUser, session: SessionDep):\n    ...\n```',
      },
    ],
    examples: [
      {
        id: 'why-di-override-preview',
        title: 'The testing superpower (preview)',
        language: 'python',
        filename: 'override_preview.py',
        description: 'The endpoint depends on a weather API client. In a test, a fake client is injected instead — no network, no cost. (Full topic: Dependency Overrides.)',
        code: `from typing import Annotated

from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient


class WeatherClient:
    def temperature(self, city: str) -> float:
        raise RuntimeError("would call a real, paid weather API over the network")


def get_weather_client() -> WeatherClient:
    return WeatherClient()


app = FastAPI()


@app.get("/advice/{city}")
def advice(city: str, weather: Annotated[WeatherClient, Depends(get_weather_client)]):
    t = weather.temperature(city)
    return {"city": city, "temp": t, "advice": "take a jacket" if t < 15 else "t-shirt weather"}


# ---- in a test ----
class FakeWeatherClient:
    def temperature(self, city: str) -> float:
        return 9.5


app.dependency_overrides[get_weather_client] = lambda: FakeWeatherClient()
client = TestClient(app)
print(client.get("/advice/Shimla").json())

app.dependency_overrides.clear()          # back to the real dependency
try:
    client.get("/advice/Shimla")
except RuntimeError as e:
    print("real client used again:", e)`,
        lineByLine: [
          { lines: '7-9', text: 'The real client (here it just raises to show when it is used).' },
          { lines: '12-13', text: 'The provider function that endpoints depend on.' },
          { lines: '27-29', text: 'A fake with the same method.' },
          { lines: '32', text: 'Tell FastAPI: whenever get_weather_client is needed, call this instead.' },
          { lines: '36-40', text: 'After clearing overrides the real client is used again (TestClient re-raises the server error).' },
        ],
        output: `{'city': 'Shimla', 'temp': 9.5, 'advice': 'take a jacket'}
real client used again: would call a real, paid weather API over the network`,
      },
    ],
    commonMistakes: [
      { mistake: 'Using global objects (a module-level `db` or `client`) directly in endpoints.', why: 'They cannot be replaced per test and may leak state between requests.', fix: 'Expose them through a dependency function.' },
    ],
    bestPractices: [
      'Everything that touches the outside world (DB, HTTP APIs, email, time) should come through a dependency.',
      'Put security checks in dependencies at router/app level.',
    ],
    realWorld: 'A payments team made their Stripe client a dependency. Their CI runs 600 API tests in seconds with a fake client, and only a handful of nightly tests hit Stripe’s sandbox.',
    quiz: [
      { question: 'Which is NOT a benefit of DI in FastAPI?', options: ['Less duplicated code', 'Easier testing with fakes', 'Automatically faster SQL queries', 'Centralised security checks'], answer: 2, explanation: 'DI organises code; it does not optimise queries.' },
      { question: 'What lets you swap a dependency in tests?', options: ['app.dependency_overrides', 'monkeypatching uvicorn', 'Editing main.py', 'Environment variables only'], answer: 0, explanation: 'dependency_overrides maps the original callable to a replacement.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'depends',
    moduleId: 'm08',
    groupId: 'm08-basics',
    title: 'Depends()',
    summary: 'Depends(callable) marks a parameter as "provided by calling this function (or class)"; FastAPI calls it per request and injects the result.',
    kind: 'tool',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['dependency-injection', 'python-type-hints'],
    related: ['creating-dependencies', 'sharing-dependencies-annotated', 'dependency-caching', 'router-level-dependencies'],
    keywords: ['Depends', 'Annotated', 'dependencies=[]', 'use_cache', 'scope', 'Security'],
    learningObjectives: [
      'Use Depends with Annotated (modern style)',
      'Know the three places Depends can be used',
      'Know Depends’ options: use_cache, scope',
    ],
    what: '`Depends` is a function imported from `fastapi`. `Depends(dep)` creates a marker that tells FastAPI: "the value of this parameter comes from calling `dep`". `dep` can be any *callable*: a function, an `async` function, a generator (with `yield`), a class, or an object with `__call__`.',
    why: 'It is the single, explicit hook into FastAPI’s DI system — readable in the signature and understood by FastAPI, OpenAPI and test overrides.',
    how:
      'Ways to use it:\n- **As a parameter (value needed):** `user: Annotated[User, Depends(get_current_user)]` — the modern, recommended style.\n- **Old style default value:** `user: User = Depends(get_current_user)` — still works, seen in older code.\n- **Side effect only:** `@app.get(..., dependencies=[Depends(verify_key)])`, `APIRouter(dependencies=[...])`, `FastAPI(dependencies=[...])` — value is ignored.\n\nOptions (FastAPI 0.165):\n- `use_cache=True` (default) — reuse the result if the same dependency appears several times in one request.\n- `scope="function" | "request"` — for `yield` dependencies: whether clean-up runs before or after the response is sent (see *Dependencies with yield*).\n- `max_concurrency=N` — new in recent FastAPI: limit how many calls of this dependency run at once.\n\n`Depends()` with no argument inside `Annotated[SomeClass, Depends()]` means "call `SomeClass`".',
    when: 'Any time a parameter should be computed by FastAPI rather than read directly from the request.',
    whenNot: 'Do not use Depends for plain query/path/body values — declare those directly.',
    where: 'Endpoint signatures, other dependencies’ signatures, router/app `dependencies=[...]` lists. `Security()` is a variant of Depends for OAuth2 scopes (Module 10).',
    explanation: [
      {
        heading: 'Annotated style vs default-value style',
        body: '```python\n# Modern (recommended)\ndef read(user: Annotated[User, Depends(get_user)]): ...\n\n# Older\ndef read(user: User = Depends(get_user)): ...\n```\n\nThe Annotated style keeps the parameter a normal typed parameter, works in any position (no "non-default after default" errors), and lets you create reusable aliases. Use it in new code.',
      },
    ],
    syntax: 'from typing import Annotated\nfrom fastapi import Depends\n\ndef endpoint(value: Annotated[ReturnType, Depends(dependency_callable)]): ...',
    examples: [
      {
        id: 'depends-three-places',
        title: 'Depends in a parameter, in dependencies=[...] and in another dependency',
        language: 'python',
        filename: 'depends_places.py',
        description: 'A compact tour (routers and global dependencies have their own topics, with real output).',
        code: `from typing import Annotated

from fastapi import Depends, FastAPI, Header, HTTPException


def verify_key(x_key: Annotated[str, Header()]):          # used for its side effect
    if x_key != "secret":
        raise HTTPException(status_code=403)


def get_settings() -> dict:
    return {"page_size": 20}


def get_page_size(settings: Annotated[dict, Depends(get_settings)]) -> int:   # dependency of a dependency
    return settings["page_size"]


app = FastAPI()


@app.get("/items", dependencies=[Depends(verify_key)])
def list_items(page_size: Annotated[int, Depends(get_page_size)]):              # value needed
    return {"page_size": page_size}`,
        lineByLine: [
          { lines: '6-8', text: 'A check whose return value is not needed.' },
          { lines: '15-16', text: 'A dependency can itself depend on others.' },
          { lines: '22', text: 'Side-effect dependency in the decorator list.' },
          { lines: '23', text: 'Value dependency as a parameter.' },
        ],
        request: 'GET /items  (X-Key: secret)\nGET /items  (X-Key: no)',
        output: `{'page_size': 20}
403`,
        outputNote: 'Captured with TestClient.',
      },
    ],
    commonMistakes: [
      { mistake: '`Depends(get_user())` (calling it).', why: 'Passes the result instead of the callable.', fix: '`Depends(get_user)`.' },
      { mistake: 'Mixing up `Annotated[User, Depends(get_user)]` order.', why: 'The type comes first, the metadata (Depends) second.', fix: '`Annotated[Type, Depends(func)]`.' },
    ],
    bestPractices: [
      'Use the Annotated style in new code.',
      'Use `dependencies=[...]` for checks whose value you do not need.',
      'Define reusable aliases (`SessionDep`) instead of repeating long Annotated expressions.',
    ],
    realWorld: 'Code reviews in FastAPI teams often reject `= Depends(...)` defaults in new code and ask for the project’s Annotated aliases instead, keeping signatures short and consistent.',
    quiz: [
      { question: 'What can be passed to Depends()?', options: ['Only sync functions', 'Any callable: functions, async functions, generators, classes, callable instances', 'Only classes', 'Only strings'], answer: 1, explanation: 'FastAPI calls whatever callable you give it.' },
      { question: 'What does `Annotated[Pagination, Depends()]` mean?', options: ['No dependency', 'Call Pagination itself as the dependency', 'Use a cached value', 'Error'], answer: 1, explanation: 'Empty Depends() uses the annotated type as the callable.' },
      { question: 'Value of a dependency listed in `dependencies=[...]`?', options: ['Injected as first argument', 'Ignored', 'Stored in request.state', 'Returned to the client'], answer: 1, explanation: 'Use a parameter if you need the value.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'creating-dependencies',
    moduleId: 'm08',
    groupId: 'm08-basics',
    title: 'Creating Dependencies',
    summary: 'A dependency is an ordinary (sync or async) function whose parameters FastAPI fills from the request — it can return a value or stop the request with HTTPException.',
    kind: 'practice',
    difficulty: 'beginner',
    estimatedMinutes: 20,
    prerequisites: ['depends'],
    related: ['sub-dependencies', 'class-based-dependencies', 'dependencies-with-yield', 'http-exception'],
    keywords: ['create dependency', 'async dependency', 'header dependency', 'HTTPException in dependency', 'dependable'],
    learningObjectives: [
      'Write sync and async dependencies',
      'Read headers/query params inside a dependency',
      'Stop a request from inside a dependency',
    ],
    what: 'Creating a dependency means writing a callable FastAPI can call. It may declare any parameters an endpoint could (path, query, header, cookie, body, other `Depends`), may be `def` or `async def`, and may **return** a value, **yield** one (setup/teardown), or **raise** `HTTPException`.',
    why: 'This is how you package reusable request logic: parsing common parameters, reading client information, enforcing API versions, loading the current user.',
    how:
      '1. Write a function with typed parameters, e.g. `def get_api_version(x_api_version: Annotated[str, Header()]) -> int`.\n2. FastAPI validates those parameters exactly like endpoint parameters (missing header → 422).\n3. Return what the endpoint needs, or raise `HTTPException` to reject the request.\n4. Use it with `Depends(get_api_version)`.\n\n`def` dependencies run in a thread pool; `async def` dependencies run on the event loop — same rule as for endpoints (Module 13). You can mix them freely.',
    when: 'Any reusable piece of request processing.',
    whenNot: 'Do not put heavy business logic in dependencies — they should prepare things; services do the work.',
    where: '`app/dependencies.py` (or `app/api/deps.py` in the full-stack template).',
    examples: [
      {
        id: 'creating-deps-demo',
        title: 'Three kinds of dependencies',
        language: 'python',
        filename: 'creating_deps.py',
        description: 'Reads headers and query parameters, an async dependency, and one that can reject the request.',
        code: `from typing import Annotated

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.testclient import TestClient

app = FastAPI()


# 1) A dependency can use path, query, header, cookie and body parameters
def get_client_info(
    user_agent: Annotated[str | None, Header()] = None,
    lang: str = "en",
) -> dict:
    return {"user_agent": user_agent, "lang": lang}


# 2) A dependency can be async
async def get_feature_flags() -> set[str]:
    return {"new-checkout"}


# 3) A dependency can stop the request by raising HTTPException
def get_api_version(x_api_version: Annotated[str, Header()]) -> int:
    if x_api_version not in {"1", "2"}:
        raise HTTPException(status_code=400, detail="Unsupported API version")
    return int(x_api_version)


@app.get("/checkout")
def checkout(
    client_info: Annotated[dict, Depends(get_client_info)],
    flags: Annotated[set[str], Depends(get_feature_flags)],
    version: Annotated[int, Depends(get_api_version)],
):
    return {"client": client_info, "new_checkout": "new-checkout" in flags, "version": version}


client = TestClient(app)
print(client.get("/checkout?lang=hi", headers={"User-Agent": "demo/1.0", "X-API-Version": "2"}).json())
print(client.get("/checkout", headers={"X-API-Version": "9"}).json())
print(client.get("/checkout").json())`,
        lineByLine: [
          { lines: '10-14', text: 'Reads the User-Agent header and a `lang` query parameter.' },
          { lines: '18-19', text: 'An async dependency (could await a cache or remote config).' },
          { lines: '23-26', text: 'A required header; unsupported values are rejected with 400.' },
          { lines: '29-35', text: 'The endpoint receives three ready-made values.' },
          { lines: '41', text: 'Missing required header in a dependency → normal 422 with loc ["header", "x-api-version"].' },
        ],
        executionSteps: [
          'Request arrives; FastAPI collects and validates all parameters needed by the endpoint AND its dependencies.',
          'If any is invalid (missing header) → 422 before anything runs.',
          'Each dependency is called; get_api_version may raise 400.',
          'The endpoint runs with the returned values.',
        ],
        output: `{'client': {'user_agent': 'demo/1.0', 'lang': 'hi'}, 'new_checkout': True, 'version': 2}
{'detail': 'Unsupported API version'}
{'detail': [{'type': 'missing', 'loc': ['header', 'x-api-version'], 'msg': 'Field required', 'input': None}]}`,
      },
    ],
    commonMistakes: [
      { mistake: 'Blocking I/O (requests.get, time.sleep) inside an `async def` dependency.', why: 'Blocks the event loop for all requests.', fix: 'Use `def` for blocking code, or an async library.' },
      { mistake: 'Returning an error dict instead of raising.', why: 'The endpoint still runs with a bad value.', fix: 'Raise HTTPException.' },
    ],
    bestPractices: [
      'Give dependencies clear names: `get_*` for providers, `verify_*` / `require_*` for checks.',
      'Type-annotate the return value — it documents what the endpoint receives.',
      'Keep them small and focused; compose bigger ones from smaller ones.',
    ],
    realWorld: 'A mobile backend uses `get_api_version` and `get_client_info` dependencies to adapt responses for old app versions and to log device types — without touching endpoint code.',
    quiz: [
      { question: 'A dependency declares `x_token: Annotated[str, Header()]` and the header is missing. Result?', options: ['None is passed', '422 validation error', '500', 'The endpoint runs anyway'], answer: 1, explanation: 'Dependency parameters are validated like endpoint parameters.' },
      { question: 'Can async and sync dependencies be mixed in one endpoint?', options: ['No', 'Yes', 'Only if the endpoint is async', 'Only with yield'], answer: 1, explanation: 'FastAPI handles each correctly.' },
      { question: 'How should a dependency reject a request?', options: ['return None', 'raise HTTPException(...)', 'print an error', 'sys.exit()'], answer: 1, explanation: 'The exception stops processing and becomes the response.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'sharing-dependencies-annotated',
    moduleId: 'm08',
    groupId: 'm08-basics',
    title: 'Sharing Dependencies with Annotated Aliases',
    summary: 'Define `SessionDep = Annotated[Session, Depends(get_session)]` once and reuse it everywhere — short signatures, one place to change.',
    kind: 'pattern',
    difficulty: 'beginner',
    estimatedMinutes: 12,
    prerequisites: ['depends'],
    related: ['database-session-dependency', 'auth-dependency-basics', 'configuration-management'],
    keywords: ['Annotated alias', 'SessionDep', 'CurrentUser', 'SettingsDep', 'type alias', 'reuse dependencies'],
    learningObjectives: [
      'Create Annotated type aliases for dependencies',
      'Organise them in app/dependencies.py',
    ],
    what: 'Because `Annotated[Type, Depends(func)]` is just a Python type, you can store it in a variable — a **type alias** — and use that alias as the parameter type: `def list_items(session: SessionDep)`.',
    why: 'Repeating `Annotated[Session, Depends(get_session)]` in 60 endpoints is noisy and error-prone. An alias keeps signatures short, makes intent obvious (`user: CurrentUser`), keeps full editor/type-checker support, and if you change the provider you change one line.',
    how: '1. In `app/dependencies.py`: `SessionDep = Annotated[Session, Depends(get_session)]`, `CurrentUser = Annotated[User, Depends(get_current_user)]`, `SettingsDep = Annotated[Settings, Depends(get_settings)]`.\n2. Import and use: `def handler(session: SessionDep, user: CurrentUser)`.\n3. FastAPI unpacks the alias and sees the Depends inside. Overrides still target the function (`get_session`), not the alias.',
    when: 'For every dependency used in more than one place.',
    whenNot: 'One-off dependencies can be written inline.',
    where: 'The official FastAPI docs and full-stack template use `SessionDep`, `CurrentUser`, `TokenDep`.',
    examples: [
      {
        id: 'annotated-aliases-demo',
        title: 'Aliases for a session and a class-based pagination dependency',
        language: 'python',
        filename: 'aliases.py',
        description: 'Declared once, reused by two endpoints. A fake Session class stands in for SQLAlchemy.',
        code: `from typing import Annotated

from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient


class Session:
    """Stand-in for sqlalchemy.orm.Session"""
    def __init__(self):
        self.id = id(self)


def get_session():
    yield Session()


class Pagination:
    def __init__(self, skip: int = 0, limit: int = 10):
        self.skip = skip
        self.limit = limit


# Declare once (e.g. in app/dependencies.py) ...
SessionDep = Annotated[Session, Depends(get_session)]
PaginationDep = Annotated[Pagination, Depends()]

app = FastAPI()


# ... reuse everywhere, with full editor support
@app.get("/items")
def list_items(session: SessionDep, page: PaginationDep):
    return {"session_type": type(session).__name__, "skip": page.skip, "limit": page.limit}


@app.get("/orders")
def list_orders(session: SessionDep, page: PaginationDep):
    return {"session_type": type(session).__name__, "skip": page.skip, "limit": page.limit}


client = TestClient(app)
print(client.get("/items?skip=5").json())
print(client.get("/orders?limit=3").json())`,
        lineByLine: [
          { lines: '13-14', text: 'A yield dependency providing a session.' },
          { lines: '17-20', text: 'A class dependency: its __init__ parameters are query parameters.' },
          { lines: '24-25', text: 'The aliases. `Depends()` without argument means "call Pagination".' },
          { lines: '32-33', text: 'Short, readable signatures; `page.skip` auto-completes in the editor.' },
        ],
        output: `{'session_type': 'Session', 'skip': 5, 'limit': 10}
{'session_type': 'Session', 'skip': 0, 'limit': 3}`,
      },
    ],
    commonMistakes: [
      { mistake: 'Overriding the alias in tests: `app.dependency_overrides[SessionDep] = ...`.', why: 'Overrides are keyed by the dependency callable, not by the alias.', fix: '`app.dependency_overrides[get_session] = ...`.' },
      { mistake: 'Giving the alias a default value: `session: SessionDep = None`.', why: 'Mixes styles and can confuse FastAPI/type checkers.', fix: 'Just `session: SessionDep`.' },
    ],
    bestPractices: [
      'Keep all aliases in one module (`app/dependencies.py`).',
      'Name them by meaning: `CurrentUser`, `AdminUser`, `SessionDep`, `SettingsDep`.',
    ],
    realWorld: 'In the m07 shop project, `SessionDep`, `SettingsDep` and `ItemServiceDep` live in `app/dependencies.py`; routers import them and stay a few lines long.',
    quiz: [
      { question: 'What is `SessionDep = Annotated[Session, Depends(get_session)]`?', options: ['A class', 'A type alias carrying dependency metadata', 'A global session', 'A decorator'], answer: 1, explanation: 'It is a reusable annotated type.' },
      { question: 'Which key do you use in dependency_overrides?', options: ['SessionDep', 'get_session', '"session"', 'Session'], answer: 1, explanation: 'The original callable.' },
    ],
  },
];
