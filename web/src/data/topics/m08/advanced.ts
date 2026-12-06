import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'sub-dependencies',
    moduleId: 'm08',
    groupId: 'm08-advanced',
    title: 'Sub-dependencies',
    summary: 'A dependency can itself declare dependencies with Depends — FastAPI resolves the inner ones first and passes their results up.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 12,
    prerequisites: ['creating-dependencies'],
    related: ['dependency-hierarchies', 'dependency-caching', 'auth-dependency-basics'],
    keywords: ['sub-dependency', 'nested dependency', 'dependency of a dependency', 'chained dependencies'],
    learningObjectives: [
      'Write a dependency that depends on another dependency',
      'Explain the resolution order (inner first)',
    ],
    what: 'A **sub-dependency** is a dependency used by another dependency. Example: `query_or_cookie_extractor` needs the result of `query_extractor`, so it declares `q: Annotated[str | None, Depends(query_extractor)]`.',
    why: 'It lets you build small, single-purpose dependencies and compose them: `get_current_user` uses `get_token` and `get_session`; `require_admin` uses `get_current_user`. Each piece stays simple and reusable.',
    how: '1. FastAPI sees that the endpoint needs `A`, and `A` needs `B`.\n2. It resolves `B` first (reading B’s own request parameters), then calls `A(b_result, ...)`, then the endpoint.\n3. All parameters of all levels are validated and appear in OpenAPI for that endpoint.\n4. Shared sub-dependencies are called only once per request (caching).',
    when: 'Whenever a dependency needs data that another dependency already knows how to produce.',
    whenNot: 'Avoid very long chains that make it hard to see where a value comes from — 3–4 levels is usually plenty.',
    where: 'Authentication chains (token → user → active user → admin), DB → repository → service chains.',
    examples: [
      {
        id: 'sub-dependency-demo',
        title: 'Query or cookie',
        language: 'python',
        filename: 'sub_deps.py',
        description: 'The outer dependency uses the inner one, and falls back to a cookie when no query parameter is given.',
        code: `from typing import Annotated

from fastapi import Cookie, Depends, FastAPI
from fastapi.testclient import TestClient

app = FastAPI()


def query_extractor(q: str | None = None) -> str | None:
    return q


def query_or_cookie_extractor(
    q: Annotated[str | None, Depends(query_extractor)],   # a sub-dependency
    last_query: Annotated[str | None, Cookie()] = None,
) -> str | None:
    return q or last_query


@app.get("/search")
def search(query: Annotated[str | None, Depends(query_or_cookie_extractor)]):
    return {"query": query}


client = TestClient(app)
print(client.get("/search?q=pizza").json())
client.cookies.set("last_query", "biryani")
print(client.get("/search").json())`,
        lineByLine: [
          { lines: '9-10', text: 'Inner dependency: reads the q query parameter.' },
          { lines: '13-17', text: 'Outer dependency: uses the inner result plus a cookie.' },
          { lines: '20-22', text: 'The endpoint only knows about the outer dependency.' },
          { lines: '27-28', text: 'No q, but a cookie → the fallback value is used.' },
        ],
        output: `{'query': 'pizza'}
{'query': 'biryani'}`,
      },
    ],
    commonMistakes: [
      { mistake: 'Calling the inner dependency manually inside the outer one (`q = query_extractor()`).', why: 'FastAPI does not fill its parameters, caching and overrides do not apply.', fix: 'Declare it with Depends in the signature.' },
    ],
    bestPractices: ['Build small dependencies and compose them.', 'Keep each level’s responsibility clear (extract → load → authorise).'],
    realWorld: '`require_admin` → `get_current_active_user` → `get_current_user` → (`get_token`, `get_session`) is the classic chain you will build in Module 10.',
    quiz: [
      { question: 'Which runs first: the outer dependency or its sub-dependency?', options: ['Outer', 'Sub-dependency', 'In parallel', 'Random'], answer: 1, explanation: 'Inner values are needed to call the outer function.' },
      { question: 'Do a sub-dependency’s query parameters appear in the endpoint’s OpenAPI docs?', options: ['Yes', 'No', 'Only cookies', 'Only if async'], answer: 0, explanation: 'All parameters of the whole tree belong to the endpoint.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'dependency-hierarchies',
    moduleId: 'm08',
    groupId: 'm08-advanced',
    title: 'Dependency Hierarchies (Trees)',
    summary: 'Real endpoints depend on a whole tree of dependencies — settings → DB session / current user → service — resolved leaves-first, with failures stopping the request early.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 18,
    prerequisites: ['sub-dependencies'],
    related: ['dependency-caching', 'dependencies-with-yield', 'database-session-dependency', 'services-folder'],
    keywords: ['dependency tree', 'dependency graph', 'resolution order', 'DAG', 'service wiring'],
    learningObjectives: [
      'Draw the dependency tree of an endpoint',
      'Predict the execution order and where a failure stops it',
      'Use a tree to wire services (DB → repository → service)',
    ],
    what: 'A **dependency hierarchy** is the full tree (strictly: a graph) of dependencies behind one endpoint. One dependency (like `get_settings`) may be needed by several others — FastAPI calls it once and shares the value.',
    why: 'This is how real apps wire their layers: the endpoint asks for a *service*; the service provider asks for a *DB session* and the *current user*; both ask for *settings*. The endpoint stays tiny while FastAPI assembles everything per request.',
    how:
      '1. At startup FastAPI analyses each endpoint and builds its dependency graph.\n2. Per request it walks the graph depth-first in the order parameters are declared, resolving leaves before the nodes that need them.\n3. A shared node is computed once (cache) and reused.\n4. If any dependency raises (e.g. 401), resolution stops: later dependencies and the endpoint never run; `yield` dependencies already entered still run their clean-up.\n5. When everything succeeded, the endpoint is called.',
    when: 'Wiring services, repositories, auth and settings in layered apps (Module 7’s shop project uses exactly this).',
    whenNot: 'If you find yourself debugging which of 15 nested providers produced a value, flatten the tree or move logic into services.',
    where: '`get_item_service(db: SessionDep) -> ItemService` in the shop project; `get_current_user(session, token)` in Module 10.',
    visual: {
      type: 'sequence',
      title: 'Resolving GET /reports',
      actors: [
        { id: 'fastapi', label: 'FastAPI', icon: 'Zap', color: 'emerald' },
        { id: 'settings', label: 'get_settings', icon: 'Settings', color: 'slate' },
        { id: 'db', label: 'get_db', icon: 'Database', color: 'orange' },
        { id: 'user', label: 'get_current_user', icon: 'User', color: 'rose' },
        { id: 'service', label: 'get_report_service', icon: 'Briefcase', color: 'violet' },
        { id: 'endpoint', label: 'reports()', icon: 'FunctionSquare', color: 'amber' },
      ],
      steps: [
        { from: 'fastapi', to: 'settings', label: 'call (leaf)', detail: 'get_db needs settings, so settings is resolved first.' },
        { from: 'fastapi', to: 'db', label: 'call with settings', detail: 'get_db yields a session built from the settings.' },
        { from: 'fastapi', to: 'user', label: 'call with cached settings + X-Token', detail: 'get_settings is NOT called again — the cached value is reused. A wrong token raises 401 here and stops everything.' },
        { from: 'fastapi', to: 'service', label: 'call with db + user', detail: 'The service provider receives both results.' },
        { from: 'fastapi', to: 'endpoint', label: 'reports(service)', detail: 'Only now does the endpoint run.' },
        { from: 'user', to: 'fastapi', label: '401 (wrong token)', detail: 'Failure path: get_report_service and reports() are never called.', error: true },
      ],
    },
    examples: [
      {
        id: 'dependency-tree-demo',
        title: 'A four-level tree with a shared node',
        language: 'python',
        filename: 'dependency_tree.py',
        description: 'Each dependency appends its name to `calls` so we can see the real order — once for a valid token, once for an invalid one.',
        code: `from typing import Annotated

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.testclient import TestClient

app = FastAPI()
calls = []


def get_settings() -> dict:
    calls.append("get_settings")
    return {"db_url": "sqlite://", "admin_token": "s3cret"}


def get_db(settings: Annotated[dict, Depends(get_settings)]):
    calls.append("get_db")
    yield f"Session({settings['db_url']})"


def get_current_user(
    settings: Annotated[dict, Depends(get_settings)],
    x_token: Annotated[str, Header()],
) -> dict:
    calls.append("get_current_user")
    if x_token != settings["admin_token"]:
        raise HTTPException(status_code=401, detail="Bad token")
    return {"name": "asha", "role": "admin"}


def get_report_service(
    db: Annotated[str, Depends(get_db)],
    user: Annotated[dict, Depends(get_current_user)],
) -> str:
    calls.append("get_report_service")
    return f"ReportService(db={db}, user={user['name']})"


@app.get("/reports")
def reports(service: Annotated[str, Depends(get_report_service)]):
    calls.append("endpoint")
    return {"service": service}


client = TestClient(app)
print(client.get("/reports", headers={"X-Token": "s3cret"}).json())
print(" -> ".join(calls))
calls.clear()
r = client.get("/reports", headers={"X-Token": "wrong"})
print(r.status_code, r.json())
print(" -> ".join(calls))`,
        lineByLine: [
          { lines: '10-12', text: 'The shared leaf: needed by get_db AND get_current_user.' },
          { lines: '15-17', text: 'Level 2: a yield dependency using settings.' },
          { lines: '20-27', text: 'Level 2: uses settings (cached) and a header; may raise 401.' },
          { lines: '30-35', text: 'Level 3: the service provider combines db and user.' },
          { lines: '38-41', text: 'The endpoint only asks for the service.' },
        ],
        output: `{'service': 'ReportService(db=Session(sqlite://), user=asha)'}
get_settings -> get_db -> get_current_user -> get_report_service -> endpoint
401 {'detail': 'Bad token'}
get_settings -> get_db -> get_current_user`,
        outputNote: 'get_settings appears once per request although two dependencies need it (caching). In the failing request, get_report_service and the endpoint never ran.',
      },
    ],
    commonMistakes: [
      { mistake: 'Expecting a failed auth check to prevent the DB session from opening.', why: 'Dependencies are resolved in declaration order; get_db was declared (and entered) before get_current_user.', fix: 'Declare cheap checks first (e.g. put `user` before `db` in the parameter list) if order matters.' },
      { mistake: 'Hidden global state in providers.', why: 'Results become order-dependent and hard to test.', fix: 'Pass everything through parameters.' },
    ],
    bestPractices: [
      'Model your layers as a tree: settings → session → repository → service → endpoint.',
      'Put authorisation dependencies before expensive ones when you can.',
      'Keep the tree shallow enough to understand at a glance.',
    ],
    realWorld: 'The m07 shop project resolves `get_settings → get_db → get_item_service` plus `verify_api_key` for each POST /items request — the router code never builds anything itself.',
    quiz: [
      { question: 'A dependency used by two other dependencies in the same request is called…', options: ['Twice', 'Once (cached)', 'Never', 'Once per endpoint definition at startup'], answer: 1, explanation: 'use_cache=True is the default.' },
      { question: 'If get_current_user raises 401, does the endpoint run?', options: ['Yes', 'No', 'Only if async', 'Only in tests'], answer: 1, explanation: 'Resolution stops at the exception.' },
      { question: 'What determines the order of sibling dependencies?', options: ['Alphabetical', 'Declaration order of parameters', 'Random', 'Return type'], answer: 1, explanation: 'FastAPI resolves them in the order they appear.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'dependency-caching',
    moduleId: 'm08',
    groupId: 'm08-advanced',
    title: 'Dependency Caching (use_cache)',
    summary: 'Within one request, each dependency is called once and its result reused wherever it is needed; use_cache=False forces a fresh call.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 10,
    prerequisites: ['dependency-hierarchies'],
    related: ['sub-dependencies', 'configuration-management', 'caching-redis'],
    keywords: ['use_cache', 'per-request cache', 'dependency called once', 'lru_cache vs use_cache'],
    learningObjectives: [
      'Explain per-request dependency caching',
      'Disable it with use_cache=False',
      'Distinguish it from lru_cache (process-wide)',
    ],
    what: 'By default FastAPI **caches dependency results per request**: if `get_request_id` is needed by the endpoint *and* by another dependency, it runs once and both receive the same value. `Depends(dep, use_cache=False)` turns this off for that declaration.',
    why: 'Without caching, a shared `get_db` would open two sessions in one request (two transactions, inconsistent data), and `get_current_user` would query the database twice.',
    how: '- The cache key is the dependency callable (plus its security scopes).\n- The cache lives only for one request; the next request starts empty.\n- `use_cache=False` makes that particular declaration call the function again.\n- This is different from `functools.lru_cache` on `get_settings()`, which caches **across all requests** for the whole process.',
    when: 'Default caching is right almost always. Use `use_cache=False` when you truly need two independent values in one request (e.g. two random tokens, two separate connections).',
    whenNot: 'Do not rely on the per-request cache for data that must survive between requests — use lru_cache, app.state, or Redis (Module 14).',
    where: 'Shared DB sessions and current-user lookups in every layered app.',
    examples: [
      {
        id: 'dependency-cache-demo',
        title: 'Cached vs not cached',
        language: 'python',
        filename: 'cache_demo.py',
        description: 'The counter shows how many times the dependency really runs per request.',
        code: `from typing import Annotated

from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

app = FastAPI()
counter = {"calls": 0}


def get_request_id() -> int:
    counter["calls"] += 1
    print(f"  get_request_id called (call #{counter['calls']})")
    return counter["calls"]


def audit(rid: Annotated[int, Depends(get_request_id)]) -> str:
    return f"audit-{rid}"


@app.get("/cached")
def cached(
    rid: Annotated[int, Depends(get_request_id)],
    audit_tag: Annotated[str, Depends(audit)],
):
    return {"rid": rid, "audit": audit_tag}


@app.get("/not-cached")
def not_cached(
    rid: Annotated[int, Depends(get_request_id, use_cache=False)],
    other: Annotated[int, Depends(get_request_id, use_cache=False)],
):
    return {"rid": rid, "other": other}


client = TestClient(app)
print("GET /cached");     print(" ", client.get("/cached").json())
print("GET /cached");     print(" ", client.get("/cached").json())
print("GET /not-cached"); print(" ", client.get("/not-cached").json())`,
        lineByLine: [
          { lines: '16-17', text: 'audit also needs get_request_id.' },
          { lines: '21-23', text: 'Needed twice (directly and via audit) → called once, same value.' },
          { lines: '29-30', text: 'use_cache=False → called separately for each declaration.' },
        ],
        output: `GET /cached
  get_request_id called (call #1)
  {'rid': 1, 'audit': 'audit-1'}
GET /cached
  get_request_id called (call #2)
  {'rid': 2, 'audit': 'audit-2'}
GET /not-cached
  get_request_id called (call #3)
  get_request_id called (call #4)
  {'rid': 3, 'other': 4}`,
        outputNote: 'The second /cached request calls the dependency again — the cache is per request.',
      },
    ],
    commonMistakes: [
      { mistake: 'Thinking Depends caching keeps values between requests.', why: 'The cache is cleared after each request.', fix: 'Use lru_cache (settings) or a real cache for cross-request data.' },
      { mistake: 'Using use_cache=False on get_db.', why: 'Opens multiple sessions per request; writes may not be visible to each other.', fix: 'Keep the default.' },
    ],
    bestPractices: ['Leave caching on by default.', 'Use lru_cache for process-wide singletons like settings.'],
    realWorld: '`get_current_user` is needed by the endpoint and by a `require_admin` dependency; thanks to caching the user row is loaded from the database only once per request.',
    quiz: [
      { question: 'How long does the Depends cache live?', options: ['Forever', 'One request', 'One minute', 'Until restart'], answer: 1, explanation: 'Per request.' },
      { question: 'How do you force a fresh call?', options: ['Depends(dep, use_cache=False)', 'Depends(dep, cache=None)', '@no_cache', 'It is impossible'], answer: 0, explanation: 'use_cache=False.' },
      { question: 'What caches get_settings() across requests?', options: ['use_cache', '@lru_cache', 'TestClient', 'Uvicorn'], answer: 1, explanation: 'functools.lru_cache is process-wide.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'class-based-dependencies',
    moduleId: 'm08',
    groupId: 'm08-advanced',
    title: 'Class-based Dependencies',
    summary: 'Use a class as a dependency (its __init__ parameters become request parameters) or a callable instance with __call__ for configurable dependencies like RoleChecker({"admin"}).',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 18,
    prerequisites: ['creating-dependencies', 'python-classes-oop'],
    related: ['sharing-dependencies-annotated', 'role-based-access-control', 'auth-dependency-basics'],
    keywords: ['class dependency', '__init__', '__call__', 'callable instance', 'parameterized dependency', 'RoleChecker', 'Depends()'],
    learningObjectives: [
      'Use a class as a dependency and the Depends() shortcut',
      'Build parameterised dependencies with __call__',
    ],
    what:
      'Two class-based patterns:\n1. **Class as dependency** — FastAPI "calls" the class, i.e. creates an instance; `__init__` parameters are read from the request. You get a typed object with attributes instead of a dict.\n2. **Callable instance** — create an object once with configuration (`RoleChecker({"admin"})`); its `__call__` method is the actual dependency, run per request.',
    why: 'Classes give editor auto-completion (`commons.limit`) and a clear type. Callable instances solve "the same check with different settings" (allowed roles, rate limits, required features) without writing a new function each time.',
    how:
      '- `Annotated[CommonQueryParams, Depends(CommonQueryParams)]` — or shorter `Annotated[CommonQueryParams, Depends()]`.\n- For a callable instance, FastAPI inspects `__call__`’s parameters (not `__init__`): `Depends(allow_admins)` where `allow_admins = RoleChecker({"admin"})`.\n- The instance is created **once** at import time; `__call__` runs per request — keep per-request state out of `self`.',
    when: 'Grouped parameters (filters, pagination); configurable checks (roles, permissions, plan limits).',
    whenNot: 'A plain function is simpler when there is no configuration and no need for an object.',
    where: 'RBAC checks (Module 10), pagination/filter objects, quota checkers.',
    examples: [
      {
        id: 'class-dependency-demo',
        title: 'Class dependency + configurable RoleChecker',
        language: 'python',
        filename: 'class_deps.py',
        description: 'For the demo the role comes from `?role=`; in Module 10 it comes from the authenticated user.',
        code: `from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException
from fastapi.testclient import TestClient

app = FastAPI()


# 1) A class as a dependency: __init__ parameters become query parameters
class CommonQueryParams:
    def __init__(self, q: str | None = None, skip: int = 0, limit: int = 10):
        self.q = q
        self.skip = skip
        self.limit = limit


@app.get("/items")
def list_items(commons: Annotated[CommonQueryParams, Depends()]):  # Depends() = Depends(CommonQueryParams)
    return {"q": commons.q, "skip": commons.skip, "limit": commons.limit}


# 2) A callable INSTANCE as a configurable dependency
class RoleChecker:
    def __init__(self, allowed_roles: set[str]):
        self.allowed_roles = allowed_roles

    def __call__(self, role: str = "guest") -> str:   # role from ?role=... for the demo
        if role not in self.allowed_roles:
            raise HTTPException(status_code=403, detail=f"Role '{role}' not allowed")
        return role


allow_admins = RoleChecker({"admin"})
allow_staff = RoleChecker({"admin", "editor"})


@app.delete("/items/{item_id}")
def delete_item(item_id: int, role: Annotated[str, Depends(allow_admins)]):
    return {"deleted": item_id, "by": role}


@app.patch("/items/{item_id}")
def edit_item(item_id: int, role: Annotated[str, Depends(allow_staff)]):
    return {"edited": item_id, "by": role}


client = TestClient(app)
print(client.get("/items?q=pen&limit=5").json())
print(client.delete("/items/1?role=editor").json())
print(client.patch("/items/1?role=editor").json())
print(client.delete("/items/1?role=admin").json())`,
        lineByLine: [
          { lines: '10-14', text: 'FastAPI reads q, skip, limit from the query string and builds the object.' },
          { lines: '18', text: 'Empty Depends() means "use the annotated class".' },
          { lines: '23-30', text: '__init__ stores configuration once; __call__ runs per request.' },
          { lines: '33-34', text: 'Two differently configured checkers from one class.' },
          { lines: '38, 43', text: 'Pass the instance (not the class) to Depends.' },
        ],
        output: `{'q': 'pen', 'skip': 0, 'limit': 5}
{'detail': "Role 'editor' not allowed"}
{'edited': 1, 'by': 'editor'}
{'deleted': 1, 'by': 'admin'}`,
      },
    ],
    commonMistakes: [
      { mistake: '`Depends(RoleChecker)` instead of `Depends(RoleChecker({"admin"}))`.', why: 'FastAPI would try to build a RoleChecker per request and look for `allowed_roles` in the query string.', fix: 'Create the instance first, then pass it.' },
      { mistake: 'Storing per-request data on `self` in `__call__`.', why: 'The instance is shared by all concurrent requests → data leaks between users.', fix: 'Return values instead of storing them.' },
    ],
    bestPractices: ['Use classes for grouped parameters you access as attributes.', 'Use callable instances for reusable, configurable checks.'],
    realWorld: 'A CMS defines `can_publish = PermissionChecker("articles:publish")` and `can_delete = PermissionChecker("articles:delete")`, and uses them as dependencies on dozens of routes.',
    quiz: [
      { question: 'For a class used as a dependency, which method’s parameters become request parameters?', options: ['__call__', '__init__', '__new__', 'None'], answer: 1, explanation: 'FastAPI calls the class, i.e. __init__.' },
      { question: 'For a callable instance, which method runs per request?', options: ['__init__', '__call__', '__repr__', '__enter__'], answer: 1, explanation: '__init__ ran once when you created it.' },
      { question: 'Why must __call__ not store request data on self?', options: ['Slower', 'The instance is shared across all requests', 'Python forbids it', 'Pydantic errors'], answer: 1, explanation: 'Concurrency would mix up users’ data.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'dependencies-with-yield',
    moduleId: 'm08',
    groupId: 'm08-advanced',
    title: 'Dependencies with yield',
    summary: 'A yield dependency runs setup code, hands a value to the endpoint, and runs clean-up after — perfect for DB sessions; learn the exact order and the exception rules.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['creating-dependencies', 'python-exceptions'],
    related: ['database-session-dependency', 'dependency-hierarchies', 'lifespan-events', 'http-exception'],
    keywords: ['yield', 'teardown', 'cleanup', 'try finally', 'context manager', 'scope function request', 'rollback', 'commit'],
    learningObjectives: [
      'Write a yield dependency with try/finally',
      'Describe the order of execution (and the scope option)',
      'Handle exceptions after yield correctly (always re-raise)',
    ],
    what: 'A **dependency with `yield`** is a generator function: code **before** `yield` is setup, the **yielded value** is injected, and code **after** `yield` is teardown, run when FastAPI is done with the request.',
    why: 'Resources must be released no matter what — database sessions closed, files closed, locks released, transactions committed or rolled back. A yield dependency puts open and close next to each other, so you cannot forget the clean-up.',
    how:
      '1. FastAPI runs the dependency up to `yield`, takes the value.\n2. It runs other dependencies and the endpoint.\n3. If the endpoint (or a later dependency) raises, the exception is **thrown into the generator at the `yield` line** — so `except` blocks around the yield see it (for rollback).\n4. Teardown (`finally`) always runs.\n5. **When** teardown runs depends on `scope` (FastAPI 0.165):\n   - default (behaves as `"request"`): after the response has been sent;\n   - `Depends(dep, scope="function")`: right after the endpoint function, **before** the response is sent.\n6. With several yield dependencies, teardowns run in reverse order of setup (like nested `with` blocks).',
    when: 'Anything with an open/close lifecycle per request: DB sessions, file handles, temporary directories, per-request HTTP clients, locks.',
    whenNot: 'App-wide resources created once (connection pools, ML models) belong in the **lifespan** (Module 14), not in a per-request dependency.',
    where: '`get_db` / `get_session` in every SQL-backed FastAPI app.',
    explanation: [
      {
        heading: 'Exception rules (modern FastAPI)',
        body: '- If you catch an exception in a yield dependency, **re-raise it** (`raise`). If you swallow it, FastAPI has no response to send: the client gets a 500, and FastAPI raises `FastAPIError: Response not awaited…` pointing you to this mistake (verified with 0.165).\n- An `HTTPException` raised in the endpoint is still turned into its normal response (e.g. 400) after your except/finally ran.\n- Raising an `HTTPException` **after `yield`** with the default scope cannot change the response — it was already sent (we got 200). With `scope="function"` it can (we got 409), because the response is not sent yet.\n- History: the timing and exception semantics of yield teardown changed several times across FastAPI releases (notably 0.106), and `scope` was added later. Old blog posts may describe outdated behaviour — trust the version you run.',
      },
      {
        heading: 'Commit / rollback pattern',
        body: '```python\ndef get_session():\n    session = SessionLocal()\n    try:\n        yield session\n        session.commit()      # endpoint succeeded\n    except Exception:\n        session.rollback()    # endpoint failed\n        raise                 # ALWAYS re-raise\n    finally:\n        session.close()\n```\n\nMany projects instead commit explicitly inside the endpoint/repository and use the dependency only for close/rollback.',
      },
    ],
    examples: [
      {
        id: 'yield-order-demo',
        title: 'Order of execution (default scope)',
        language: 'python',
        filename: 'yield_order.py',
        description: 'A middleware prints when the response object has been produced, so we can see the teardown runs after that.',
        code: `from typing import Annotated

from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

app = FastAPI()


def get_db():
    print("1. get_db: open session (code before yield)")
    db = {"session": "open"}
    try:
        yield db
    finally:
        print("4. get_db: close session (code after yield)")


@app.get("/items")
def list_items(db: Annotated[dict, Depends(get_db)]):
    print("2. endpoint: running with", db)
    return {"items": ["pen"]}


@app.middleware("http")
async def log_response(request, call_next):
    response = await call_next(request)
    print("3. middleware: response object created")
    return response


client = TestClient(app)
r = client.get("/items")
print("5. client received:", r.status_code, r.json())`,
        lineByLine: [
          { lines: '9-15', text: 'Setup before yield, teardown in finally (runs even on errors).' },
          { lines: '18-21', text: 'The endpoint receives the yielded dict.' },
          { lines: '24-28', text: 'A middleware (Module 11) to observe when the response exists.' },
        ],
        executionSteps: [
          'get_db runs until yield (prints 1).',
          'The endpoint runs (prints 2) and returns.',
          'The response is created and passes back through the middleware (prints 3).',
          'With the default scope, the teardown runs after the response is sent (prints 4).',
        ],
        output: `1. get_db: open session (code before yield)
2. endpoint: running with {'session': 'open'}
3. middleware: response object created
4. get_db: close session (code after yield)
5. client received: 200 {'items': ['pen']}`,
      },
      {
        id: 'yield-scope-function',
        title: 'The same app with scope="function"',
        language: 'python',
        filename: 'yield_scope_function.py',
        description: 'Only one line changes: `Depends(get_db, scope="function")`. Now the teardown runs before the response leaves (line "4" prints before "3").',
        code: `@app.get("/items")
def list_items(db: Annotated[dict, Depends(get_db, scope="function")]):
    print("2. endpoint: running with", db)
    return {"items": ["pen"]}`,
        output: `1. get_db: open session (code before yield)
2. endpoint: running with {'session': 'open'}
4. get_db: close session (code after yield)
3. middleware: response object created
5. client received: 200 {'items': ['pen']}`,
        outputNote: 'Real output with FastAPI 0.165 (print labels kept from the previous example).',
      },
      {
        id: 'yield-exceptions-demo',
        title: 'Commit, rollback and re-raise',
        language: 'python',
        filename: 'yield_exceptions.py',
        description: 'Success commits; an HTTPException or an unexpected bug in the endpoint is seen by the dependency, which rolls back and re-raises.',
        code: `from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException
from fastapi.testclient import TestClient

app = FastAPI()


class FakeSession:
    def commit(self):
        print("   session: COMMIT")

    def rollback(self):
        print("   session: ROLLBACK")

    def close(self):
        print("   session: close")


def get_session():
    session = FakeSession()
    try:
        yield session
        session.commit()          # only reached if the endpoint did not raise
    except Exception as exc:
        print(f"   get_session saw: {type(exc).__name__}")
        session.rollback()
        raise                     # always re-raise!
    finally:
        session.close()


SessionDep = Annotated[FakeSession, Depends(get_session)]


@app.post("/orders/{order_id}")
def create_order(order_id: int, session: SessionDep):
    if order_id == 0:
        raise HTTPException(status_code=400, detail="order_id must not be 0")
    if order_id == 13:
        raise ValueError("unexpected bug")
    return {"created": order_id}


client = TestClient(app, raise_server_exceptions=False)
for oid in (1, 0, 13):
    print(f"POST /orders/{oid}")
    r = client.post(f"/orders/{oid}")
    print("  ->", r.status_code, r.text)`,
        lineByLine: [
          { lines: '20-30', text: 'The commit/rollback/close pattern.' },
          { lines: '24', text: 'Runs only if no exception was thrown into the generator.' },
          { lines: '25-28', text: 'The endpoint’s exception arrives here; roll back, then re-raise so FastAPI can respond.' },
          { lines: '45', text: 'raise_server_exceptions=False makes TestClient return the 500 like a real client would see it.' },
        ],
        output: `POST /orders/1
   session: COMMIT
   session: close
  -> 200 {"created":1}
POST /orders/0
   get_session saw: HTTPException
   session: ROLLBACK
   session: close
  -> 400 {"detail":"order_id must not be 0"}
POST /orders/13
   get_session saw: ValueError
   session: ROLLBACK
   session: close
  -> 500 Internal Server Error`,
      },
      {
        id: 'yield-swallow-mistake',
        title: 'The classic mistake: swallowing the exception',
        language: 'python',
        filename: 'yield_swallow.py',
        description: 'The dependency catches the HTTPException and does not re-raise.',
        code: `from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException
from fastapi.testclient import TestClient

app = FastAPI()


def bad_dependency():
    try:
        yield "resource"
    except HTTPException:
        print("   swallowed the exception (no raise)")


@app.get("/x")
def endpoint(res: Annotated[str, Depends(bad_dependency)]):
    raise HTTPException(status_code=404, detail="Not here")


client = TestClient(app, raise_server_exceptions=False)
r = client.get("/x")
print(r.status_code, r.text)`,
        output: `   swallowed the exception (no raise)
500 Internal Server Error`,
        outputNote: 'Instead of the intended 404 the client gets a 500. With the default TestClient the server-side error is re-raised as: FastAPIError: Response not awaited. There\'s a high chance that the application code is raising an exception and a dependency with yield has a block with a bare except, or a block with except Exception, and is not raising the exception again.',
      },
    ],
    commonMistakes: [
      { mistake: 'Catching exceptions in a yield dependency without re-raising.', why: 'The intended error response is lost → 500 and a FastAPIError.', fix: 'End every except block with `raise`.' },
      { mistake: 'Forgetting try/finally around yield.', why: 'If the endpoint raises, code after yield (without finally) never runs → leaked sessions.', fix: 'Always use `try: yield … finally: cleanup`, or `with Session(engine) as s: yield s`.' },
      { mistake: 'Trying to change the response by raising HTTPException after yield.', why: 'With the default scope the response is already sent.', fix: 'Do final checks before yield, or use `scope="function"`.' },
    ],
    bestPractices: [
      'Use `with` blocks or try/finally so cleanup always runs.',
      'Re-raise in every except.',
      'Use lifespan for app-wide resources; yield dependencies for per-request ones.',
    ],
    realWorld: 'A bug where a yield dependency caught `Exception` and logged it without re-raising turned every 404 and 409 of an API into 500s. The fix was one word: `raise`.',
    quiz: [
      { question: 'When does code after yield run with the default scope?', options: ['Before the endpoint', 'After the response has been sent', 'Never', 'At app shutdown'], answer: 1, explanation: 'Verified: teardown ran after the middleware saw the response.' },
      { question: 'What does `Depends(get_db, scope="function")` change?', options: ['Caching', 'Teardown runs right after the endpoint, before the response is sent', 'Makes it async', 'Runs at startup'], answer: 1, explanation: 'The function scope wraps only the path operation function.' },
      { question: 'What must an except block in a yield dependency end with?', options: ['return', 'pass', 'raise', 'yield'], answer: 2, explanation: 'Re-raise so FastAPI can build the proper response.' },
      { question: 'Two yield dependencies A then B: in what order do teardowns run?', options: ['A then B', 'B then A', 'Random', 'Only B'], answer: 1, explanation: 'Reverse order, like nested context managers.' },
    ],
    legacyNote: 'The behaviour of yield teardown (when it runs, what exceptions it can see or raise) changed across FastAPI versions, and older versions had no `scope` parameter. If a 2021–2023 tutorial disagrees with what you see, check the FastAPI version — the outputs on this page come from FastAPI 0.165.',
  },
];
