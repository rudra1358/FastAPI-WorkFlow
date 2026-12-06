import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'apirouter',
    moduleId: 'm07',
    groupId: 'm07-routers',
    title: 'APIRouter: Creating Routers',
    summary: 'An APIRouter is a "mini FastAPI app" that holds a group of related endpoints in its own file, to be plugged into the main app later.',
    kind: 'tool',
    difficulty: 'beginner',
    estimatedMinutes: 20,
    prerequisites: ['first-endpoint', 'single-vs-multi-file'],
    related: ['including-routers', 'router-prefixes', 'router-tags', 'router-dependencies', 'routes-folder'],
    keywords: ['APIRouter', 'router', 'routes', 'modular endpoints', '@router.get', 'blueprint'],
    learningObjectives: [
      'Create an APIRouter and register endpoints on it',
      'Explain how a router relates to the FastAPI app',
      'Organise routers one per resource',
    ],
    what:
      '`APIRouter` is a class from FastAPI that collects path operations (endpoints) exactly like `FastAPI()` does — you use `@router.get(...)`, `@router.post(...)` with the same parameters. But a router is not a full application: it does nothing until it is **included** into the app with `app.include_router(router)`.',
    why: 'It lets you put the user endpoints in `routers/users.py`, the item endpoints in `routers/items.py`, and so on, without each file needing access to the `app` object (which would cause circular imports). Each router can also carry shared settings: a URL prefix, tags and dependencies.',
    how:
      '1. In a module: `router = APIRouter()`.\n2. Decorate functions with `@router.get("/users")` etc. — identical to `@app.get`.\n3. In `main.py`: `from app.routers import users` and `app.include_router(users.router)`.\n4. FastAPI attaches the router’s routes to the app (applying any prefix/tags/dependencies) — requests are matched as if they were declared on the app directly, and they appear in `/docs`.',
    when: 'As soon as your app has more than one resource or more than a handful of endpoints.',
    whenNot: 'A single-endpoint demo does not need a router.',
    where: '`app/routers/users.py`, `app/api/routes/items.py` — every structured FastAPI project. Flask developers know the same idea as *Blueprints*.',
    analogy: 'A router is like a department in a shop (electronics, clothing). Each department arranges its own shelves; the shop (the app) simply decides where each department goes and opens the doors.',
    explanation: [
      {
        heading: 'Same decorator API',
        body: 'Everything you learned for `@app.get` works on `@router.get`: path/query parameters, request bodies, `response_model`, `status_code`, `dependencies`, `tags`, `summary`… You can literally replace `app` with `router`.',
      },
      {
        heading: 'One router per resource',
        body: 'Common convention: one file per resource, each exposing a variable named `router`. Then `main.py` reads naturally: `app.include_router(users.router)`, `app.include_router(items.router)`.',
      },
    ],
    syntax: 'from fastapi import APIRouter\n\nrouter = APIRouter(prefix="/things", tags=["things"])\n\n@router.get("/")\ndef list_things(): ...',
    examples: [
      {
        id: 'apirouter-basic',
        title: 'A router and the app that includes it',
        language: 'python',
        filename: 'router_demo.py',
        description: 'In a real project the first half is `app/routers/users.py` and the second half is `app/main.py`; here they share one file so you can run it.',
        code: `from fastapi import APIRouter, FastAPI
from fastapi.testclient import TestClient

# --- this part would live in app/routers/users.py ---
router = APIRouter()


@router.get("/users")
def list_users():
    return [{"id": 1, "name": "Asha"}]


@router.get("/users/{user_id}")
def read_user(user_id: int):
    return {"id": user_id, "name": "Asha"}


# --- this part would live in app/main.py ---
app = FastAPI()
app.include_router(router)

client = TestClient(app)
print(client.get("/users").json())
print(client.get("/users/1").json())`,
        lineByLine: [
          { lines: '5', text: 'Create the router — no app needed.' },
          { lines: '8-15', text: 'Endpoints are declared on the router with the familiar decorators.' },
          { lines: '19-20', text: 'The app includes the router; from now on its routes are served.' },
          { lines: '22-24', text: 'Call the endpoints through the app with TestClient.' },
        ],
        executionSteps: [
          'Python executes the router module: the two endpoints are registered on `router`.',
          '`app.include_router(router)` attaches them to the app.',
          'GET /users arrives at the app, is matched to list_users and returns the list.',
        ],
        run: 'python router_demo.py',
        output: `[{'id': 1, 'name': 'Asha'}]
{'id': 1, 'name': 'Asha'}`,
      },
    ],
    commonMistakes: [
      { mistake: 'Importing `app` from main.py inside a router file to use `@app.get`.', why: 'main.py imports the router file → circular import.', fix: 'Use `@router.get` in router files; only main.py touches `app`.' },
      { mistake: 'Creating the router but never including it.', why: 'The endpoints return 404 and do not appear in /docs.', fix: 'Add `app.include_router(module.router)` in main.py.' },
    ],
    bestPractices: [
      'One router per resource/feature, each in its own module, exported as `router`.',
      'Set prefix and tags on the router itself so the file is self-describing.',
      'Keep router functions thin: validate input, call a service, return a schema.',
    ],
    realWorld: 'An e-commerce backend has routers for `auth`, `users`, `products`, `cart`, `orders` and `payments`. Each team owns one or two router files; the main app is 25 lines of `include_router` calls.',
    quiz: [
      { question: 'What happens to routes on an APIRouter that is never included?', options: ['They work at /router/...', 'They are not served (404)', 'FastAPI includes them automatically', 'The app crashes'], answer: 1, explanation: 'A router is inert until included.' },
      { question: 'Which decorator do you use inside routers/items.py?', options: ['@app.get', '@router.get', '@items.route', '@fastapi.get'], answer: 1, explanation: 'Use the router object, not the app, to avoid circular imports.' },
      { question: 'APIRouter supports response_model, status_code and dependencies just like FastAPI()…', options: ['True', 'False — only paths and methods', 'Only in async functions', 'Only with a prefix'], answer: 0, explanation: 'The decorator API is identical.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'including-routers',
    moduleId: 'm07',
    groupId: 'm07-routers',
    title: 'Including Routers',
    summary: 'app.include_router() plugs a router into the app — optionally adding a prefix, tags and dependencies — and routers can include other routers.',
    kind: 'practice',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['apirouter'],
    related: ['router-prefixes', 'router-tags', 'router-dependencies', 'application-factory'],
    keywords: ['include_router', 'nested routers', 'api_router', 'versioning', 'api/v1'],
    learningObjectives: [
      'Include routers with extra options at include time',
      'Nest routers to build an /api/v1 tree',
      'Inspect the final paths of an app',
    ],
    what:
      '`app.include_router(router, prefix=..., tags=[...], dependencies=[...], responses={...})` adds a router to the app. The extra arguments are **added on top of** what the router already declares. A router can also include other routers: `api_v1.include_router(items_router)`.',
    why: 'It separates *where* routes are mounted (decided by the app) from *what* routes exist (decided by the router file). That makes versioning (`/api/v1`, `/api/v2`), reusing a router, and grouping easy.',
    how:
      '1. FastAPI combines the include-time options with the router’s own options: prefixes are joined (`/api/v1` + `/items` + `/`), tags and dependencies are combined.\n2. In FastAPI 0.165 the included router is kept as a live reference, so its routes are resolved through it when a request is matched.\n3. Nesting repeats the same combination at each level.\n4. Use `app.openapi()["paths"]` (or `/docs`) to see the final list of paths.',
    when: 'Always, to mount routers. Use nesting to build version prefixes or to group many routers into one "api router".',
    whenNot: 'Avoid deep nesting (more than 2–3 levels) — it becomes hard to see the final URL of an endpoint.',
    where: 'The FastAPI full-stack template has `app/api/main.py` that creates `api_router` and includes `login`, `users`, `items` routers; `main.py` includes `api_router` with `prefix=settings.API_V1_STR`.',
    explanation: [
      {
        heading: 'A small version note',
        body: 'In older FastAPI versions `include_router()` **copied** the routes at the moment it was called, so routes added to the router *afterwards* were missing. We verified that FastAPI 0.165 keeps a live reference (routes added later still work). For readability and compatibility with older versions, still define routes first and include the router last — which is what happens naturally when the router lives in its own module.',
      },
      {
        heading: 'The "api router" pattern',
        body: '```python\n# app/api/router.py\napi_router = APIRouter(prefix="/api/v1")\napi_router.include_router(items.router)\napi_router.include_router(users.router)\n\n# app/main.py\napp.include_router(api_router)\n```\n\n`main.py` stays tiny no matter how many routers you add.',
      },
    ],
    examples: [
      {
        id: 'include-nested-routers',
        title: 'Nesting routers under /api/v1',
        language: 'python',
        filename: 'nested_routers.py',
        description: 'Two feature routers are grouped by a version router, which the app includes.',
        code: `from fastapi import APIRouter, FastAPI
from fastapi.testclient import TestClient

items = APIRouter(prefix="/items", tags=["items"])
users = APIRouter(prefix="/users", tags=["users"])


@items.get("/")
def list_items():
    return ["pen"]


@users.get("/")
def list_users():
    return ["asha"]


# app/api/router.py — one router that groups all v1 routers
api_v1 = APIRouter(prefix="/api/v1")
api_v1.include_router(items)
api_v1.include_router(users)

app = FastAPI()
app.include_router(api_v1)

print(list(app.openapi()["paths"]))
print(TestClient(app).get("/api/v1/items/").json())`,
        lineByLine: [
          { lines: '4-5', text: 'Two feature routers, each with its own prefix and tag.' },
          { lines: '19-21', text: 'A parent router adds the version prefix and includes both.' },
          { lines: '23-24', text: 'The app only needs one include.' },
          { lines: '26', text: 'The final paths combine all prefixes.' },
        ],
        output: `['/api/v1/items/', '/api/v1/users/']
['pen']`,
      },
    ],
    commonMistakes: [
      { mistake: 'Adding the same prefix twice (on the router and again at include time).', why: 'Paths become `/items/items/...`.', fix: 'Decide one place for each prefix; check `app.openapi()["paths"]`.' },
      { mistake: 'Iterating `app.routes` and reading `route.path` to list endpoints.', why: 'In FastAPI 0.165 included routers appear in `app.routes` as internal `_IncludedRouter` objects without a `.path` (we hit an AttributeError).', fix: 'Use `app.openapi()["paths"]` or the /docs page to list final paths.' },
    ],
    bestPractices: [
      'Put the API version prefix at include time (or on a parent api router), resource prefixes on the feature routers.',
      'Keep one "api router" module that includes all feature routers.',
      'Write a test that asserts important paths exist.',
    ],
    realWorld: 'When a company launched API v2 with breaking changes, they created `api_v2` that includes new routers while `api_v1` stayed mounted for old mobile apps. Both versions run in the same app.',
    quiz: [
      { question: 'Router prefix "/items", include prefix "/api/v1", route "/{id}". Final path?', options: ['/items/{id}', '/api/v1/{id}', '/api/v1/items/{id}', '/items/api/v1/{id}'], answer: 2, explanation: 'Include prefix + router prefix + route path.' },
      { question: 'Can an APIRouter include another APIRouter?', options: ['Yes', 'No, only the app can include', 'Only if both have tags', 'Only in async apps'], answer: 0, explanation: 'Routers can be nested with router.include_router().' },
      { question: 'Best way to list the final paths of an app?', options: ['print(app)', 'app.openapi()["paths"] or /docs', 'len(app.routes)', 'Read main.py'], answer: 1, explanation: 'The OpenAPI schema contains every final path.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'router-prefixes',
    moduleId: 'm07',
    groupId: 'm07-routers',
    title: 'Router Prefixes',
    summary: 'A prefix is a path segment added in front of every route of a router — write "/items" once instead of on every endpoint.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 10,
    prerequisites: ['apirouter'],
    related: ['including-routers', 'router-tags', 'what-is-a-url'],
    keywords: ['prefix', 'path prefix', 'api versioning', '/api/v1', 'trailing slash', 'redirect 307'],
    learningObjectives: [
      'Set a prefix on a router or at include time',
      'Predict the final URL of an endpoint',
      'Understand the trailing-slash redirect',
    ],
    what: 'A **prefix** is a string like `"/items"` that FastAPI puts in front of every path of a router. With `APIRouter(prefix="/items")`, `@router.get("/{item_id}")` is served at `/items/{item_id}`.',
    why: 'Without prefixes you repeat `/items` on every route and a rename means editing every decorator. Prefixes also make versioning trivial: include the same routers under `/api/v1`.',
    how:
      '1. Router prefix: `APIRouter(prefix="/items")`.\n2. Include-time prefix: `app.include_router(router, prefix="/api/v1")`.\n3. Final path = include prefix + router prefix + route path.\n4. Rules: a prefix must start with `/` and must **not** end with `/`.',
    when: 'Always for resource routers (`/users`, `/items`) and for API versions (`/api/v1`).',
    whenNot: 'Routes like `/health` or `/` (root) are often kept on a router without a prefix.',
    where: 'Practically every structured FastAPI app.',
    explanation: [
      {
        heading: 'The trailing slash',
        body: '`@router.get("/")` on a router with prefix `/users` gives the path `/users/`. A request to `/users` (no slash) gets a **307 Temporary Redirect** to `/users/` (verified with FastAPI 0.165). Browsers and TestClient follow it automatically, but some HTTP clients do not — and redirects can drop the request body for some clients. Pick one style and be consistent; you can also declare `@router.get("")` to serve exactly `/users`.',
      },
    ],
    examples: [
      {
        id: 'prefix-and-tags-demo',
        title: 'Prefixes (and tags) in action',
        language: 'python',
        filename: 'prefixes.py',
        description: 'Each router has a resource prefix; the version prefix is added at include time. The loop prints each final path with its tags (see the next topic).',
        code: `from fastapi import APIRouter, FastAPI
from fastapi.testclient import TestClient

users = APIRouter(prefix="/users", tags=["users"])
orders = APIRouter(prefix="/orders", tags=["orders"])


@users.get("/")
def list_users():
    return ["asha", "ravi"]


@users.get("/{user_id}")
def read_user(user_id: int):
    return {"id": user_id}


@orders.get("/")
def list_orders():
    return []


app = FastAPI()
app.include_router(users, prefix="/api/v1")
app.include_router(orders, prefix="/api/v1", tags=["shop"])

client = TestClient(app)
print(client.get("/api/v1/users/").json())
print(client.get("/api/v1/users/7").json())

schema = app.openapi()
for path, ops in schema["paths"].items():
    for method, op in ops.items():
        print(f"{method.upper():4} {path:24} tags={op['tags']}")`,
        lineByLine: [
          { lines: '4-5', text: 'Resource prefixes and tags declared on the routers.' },
          { lines: '24-25', text: 'The version prefix (and an extra tag for orders) added at include time.' },
          { lines: '31-34', text: 'Read final paths and tags from the generated OpenAPI schema.' },
        ],
        output: `['asha', 'ravi']
{'id': 7}
GET  /api/v1/users/           tags=['users']
GET  /api/v1/users/{user_id}  tags=['users']
GET  /api/v1/orders/          tags=['shop', 'orders']`,
        outputNote: 'Tags given at include time come first in the list.',
      },
    ],
    commonMistakes: [
      { mistake: '`APIRouter(prefix="/items/")` with a trailing slash.', why: 'FastAPI raises an assertion error: a prefix must not end with "/".', fix: 'Write `prefix="/items"`.' },
      { mistake: 'Repeating the prefix in each route: prefix "/items" + `@router.get("/items/{id}")`.', why: 'The final path becomes `/items/items/{id}`.', fix: 'Route paths are relative to the prefix: `@router.get("/{id}")`.' },
    ],
    bestPractices: [
      'Resource prefix on the router, version prefix at include time (or on a parent router).',
      'Be consistent about trailing slashes across the API.',
      'Use plural nouns for resource prefixes: `/users`, `/orders`.',
    ],
    realWorld: 'Stripe-style APIs are versioned in the path (`/v1/customers`). With FastAPI, the same `customers` router can be mounted under `/v1` and, after a breaking change, a new router under `/v2`.',
    quiz: [
      { question: 'Router prefix "/orders" and `@router.get("/{order_id}")`. Path?', options: ['/{order_id}', '/orders/{order_id}', '/orders{order_id}', '/order_id/orders'], answer: 1, explanation: 'Prefix + route path.' },
      { question: 'Which prefix is valid?', options: ['"items"', '"/items/"', '"/items"', '"items/"'], answer: 2, explanation: 'Must start with / and not end with /.' },
      { question: 'A request to /users when only /users/ exists returns…', options: ['404', '307 redirect to /users/', '200', '405'], answer: 1, explanation: 'FastAPI (Starlette) redirects to the slash version by default.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'router-tags',
    moduleId: 'm07',
    groupId: 'm07-routers',
    title: 'Router Tags',
    summary: 'Tags group endpoints in the interactive docs (/docs) — set them once on a router and every endpoint inherits them.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 8,
    prerequisites: ['apirouter', 'swagger-ui'],
    related: ['router-prefixes', 'automatic-docs', 'including-routers'],
    keywords: ['tags', 'openapi tags', 'swagger groups', 'openapi_tags', 'documentation'],
    learningObjectives: [
      'Add tags on a router, at include time or per route',
      'Describe tags with openapi_tags metadata',
    ],
    what: '**Tags** are labels attached to endpoints in the OpenAPI schema. Swagger UI (`/docs`) and ReDoc use them to **group** endpoints into collapsible sections such as "users", "items", "admin".',
    why: 'With 60 endpoints, an ungrouped docs page is unusable. Tags turn it into a clean table of contents, and API client generators use them to name classes (`UsersApi`, `ItemsApi`).',
    how:
      '1. `APIRouter(tags=["items"])` — every route of the router gets the tag.\n2. `app.include_router(router, tags=["shop"])` — adds extra tags at include time.\n3. `@router.get(..., tags=["reports"])` — per route.\n4. All are combined into the `tags` list of each operation in the OpenAPI schema.\n5. Optionally describe tags: `FastAPI(openapi_tags=[{"name": "items", "description": "Manage products"}])`.',
    when: 'Always tag routers — it costs one argument.',
    whenNot: 'Avoid giving one endpoint many tags; it appears in several sections and clutters the docs.',
    where: 'Every public API documentation page generated by FastAPI.',
    explanation: [
      {
        heading: 'Using Enums for tags',
        body: 'In big apps, define `class Tags(str, Enum): items = "items"; users = "users"` and use `tags=[Tags.items]` to avoid typos that create accidental duplicate sections ("Items" vs "items").',
      },
    ],
    examples: [
      {
        id: 'tags-openapi-metadata',
        title: 'Tags with descriptions',
        language: 'python',
        filename: 'main.py',
        description: 'The router declares the tag; the app describes it for the docs page. (See the Router Prefixes example for real printed tag lists.)',
        code: `from fastapi import APIRouter, FastAPI

tags_metadata = [
    {"name": "items", "description": "Create and browse products in the catalogue."},
    {"name": "health", "description": "Liveness checks for load balancers."},
]

items = APIRouter(prefix="/items", tags=["items"])


@items.get("/")
def list_items():
    return []


app = FastAPI(openapi_tags=tags_metadata)
app.include_router(items)`,
        lineByLine: [
          { lines: '3-6', text: 'Descriptions (and order) of the tag sections in /docs.' },
          { lines: '8', text: 'Every route on this router is tagged "items".' },
          { lines: '16', text: 'Pass the metadata to the app.' },
        ],
        run: 'fastapi dev main.py  # then open http://127.0.0.1:8000/docs',
      },
    ],
    commonMistakes: [
      { mistake: 'Inconsistent tag spelling ("Items", "items", "item").', why: 'Creates several sections for the same resource.', fix: 'Set tags only on routers, or use an Enum.' },
    ],
    bestPractices: [
      'One tag per router, named after the resource.',
      'Describe tags with openapi_tags for public APIs.',
    ],
    realWorld: 'A partner-facing API’s docs page groups 80 endpoints under 9 tags with descriptions; partners find the right endpoint in seconds and generate a typed client whose classes are named after the tags.',
    quiz: [
      { question: 'What do tags change in the running API?', options: ['URL paths', 'Grouping in the docs/OpenAPI only', 'Authentication', 'Response format'], answer: 1, explanation: 'Tags are documentation metadata; they do not change routing.' },
      { question: 'Where can tags be declared?', options: ['Only on routes', 'Only on routers', 'On routers, at include time and on routes', 'Only in openapi_tags'], answer: 2, explanation: 'All three places are combined.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'router-dependencies',
    moduleId: 'm07',
    groupId: 'm07-routers',
    title: 'Dependencies in Routers',
    summary: 'Attach dependencies to a whole router (e.g. "must be an admin") so every endpoint in it runs them automatically — no repetition, no forgotten checks.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['apirouter', 'depends'],
    related: ['router-level-dependencies', 'global-dependencies', 'auth-dependency-basics', 'dependency-injection'],
    keywords: ['router dependencies', 'dependencies=[Depends()]', 'protected router', 'admin routes', 'include_router dependencies'],
    learningObjectives: [
      'Protect all routes of a router with dependencies=[Depends(...)]',
      'Combine router-level and route-level dependencies',
      'Know the execution order',
    ],
    what: '`APIRouter(dependencies=[Depends(check)])` (or `app.include_router(router, dependencies=[...])`) makes FastAPI run `check` **before every endpoint** of that router. If the dependency raises an `HTTPException`, the endpoint never runs. (Dependency Injection itself is explained fully in Module 8.)',
    why: 'Security checks that must apply to a whole group (admin area, internal endpoints, a feature behind an API key) should not depend on every developer remembering to add a parameter to every function. Declaring it once on the router makes it impossible to forget for new endpoints.',
    how:
      '1. Write a dependency function, e.g. it reads the `X-Token` header and raises 403 if wrong.\n2. Pass it in the router’s `dependencies` list.\n3. For each request to any route in that router, FastAPI runs: router dependencies (include-time first, then the router’s own) → route decorator dependencies → parameter dependencies → endpoint.\n4. The return value of a dependency in `dependencies=[...]` is ignored — use them for checks and side effects.',
    when: 'Authentication/authorisation for a group of routes, API-key protection of internal endpoints, rate limiting or audit logging for a feature area.',
    whenNot: 'If the endpoint needs the dependency’s *value* (e.g. the current user object), declare it as a function parameter instead: `user: CurrentUser`.',
    where: 'Admin routers, `/internal` routers called only by other services, partner APIs protected by API keys.',
    examples: [
      {
        id: 'router-dependencies-demo',
        title: 'A protected admin router',
        language: 'python',
        filename: 'admin_router.py',
        description: 'Every /admin route checks the token. One route adds an extra dependency. Prints show what runs.',
        code: `from typing import Annotated

from fastapi import APIRouter, Depends, FastAPI, Header, HTTPException
from fastapi.testclient import TestClient


def require_admin_token(x_token: Annotated[str | None, Header()] = None):
    print("  require_admin_token ran")
    if x_token != "admin-secret":
        raise HTTPException(status_code=403, detail="Admins only")


def log_request():
    print("  log_request ran")


admin = APIRouter(
    prefix="/admin",
    tags=["admin"],
    dependencies=[Depends(require_admin_token)],   # every admin route is protected
)


@admin.get("/stats")
def stats():
    return {"users": 42}


@admin.delete("/cache", dependencies=[Depends(log_request)])  # extra, route-level
def clear_cache():
    return {"cleared": True}


app = FastAPI()
app.include_router(admin)

client = TestClient(app)
print("GET /admin/stats without token")
r = client.get("/admin/stats"); print(" ", r.status_code, r.json())
print("GET /admin/stats with token")
r = client.get("/admin/stats", headers={"X-Token": "admin-secret"}); print(" ", r.status_code, r.json())
print("DELETE /admin/cache with token")
r = client.delete("/admin/cache", headers={"X-Token": "admin-secret"}); print(" ", r.status_code, r.json())`,
        lineByLine: [
          { lines: '7-10', text: 'Reads the X-Token header (FastAPI converts x_token ↔ X-Token) and rejects wrong tokens with 403.' },
          { lines: '17-21', text: 'The router-level dependency list applies to every route below.' },
          { lines: '24-26', text: 'No security code inside the endpoint — it is protected anyway.' },
          { lines: '29', text: 'A route can add its own extra dependencies; router dependencies run first.' },
        ],
        executionSteps: [
          'GET /admin/stats without header → require_admin_token runs and raises 403 → stats() never runs.',
          'With the right header → the dependency passes → stats() returns 200.',
          'DELETE /admin/cache → router dependency first, then the route dependency log_request, then clear_cache().',
        ],
        output: `GET /admin/stats without token
  require_admin_token ran
  403 {'detail': 'Admins only'}
GET /admin/stats with token
  require_admin_token ran
  200 {'users': 42}
DELETE /admin/cache with token
  require_admin_token ran
  log_request ran
  200 {'cleared': True}`,
      },
    ],
    commonMistakes: [
      { mistake: 'Expecting to use the return value of a router-level dependency in the endpoint.', why: 'Values from `dependencies=[...]` are discarded.', fix: 'Declare it as a parameter (`user: Annotated[User, Depends(get_user)]`); thanks to caching it still runs only once per request.' },
      { mistake: 'Protecting routes one by one and forgetting a new one.', why: 'The new endpoint is publicly accessible.', fix: 'Put shared protection on the router.' },
    ],
    bestPractices: [
      'Group endpoints by required permission, and protect each group at router level.',
      'Keep security dependencies in one module (`app/dependencies.py` or `core/security.py`).',
      'Test that each protected router returns 401/403 without credentials.',
    ],
    realWorld: 'In the shop project of this module, `POST /api/v1/items/` uses `dependencies=[Depends(verify_api_key)]`; an internal `/internal` router used by the warehouse service is protected the same way at router level.',
    quiz: [
      { question: 'What happens if a router dependency raises HTTPException(403)?', options: ['The endpoint still runs', 'The endpoint is skipped and 403 is returned', '500 error', 'The dependency is retried'], answer: 1, explanation: 'Dependencies run before the endpoint; an exception stops the request.' },
      { question: 'Can you read the return value of a dependency listed in `dependencies=[...]`?', options: ['Yes, as request.state', 'No, it is ignored', 'Yes, as the first argument', 'Only for async dependencies'], answer: 1, explanation: 'Use a parameter dependency when you need the value.' },
      { question: 'Order for DELETE /admin/cache in the example?', options: ['log_request, then require_admin_token', 'require_admin_token, then log_request', 'Random', 'Only log_request'], answer: 1, explanation: 'Router-level dependencies run before route-level ones.' },
    ],
  },
];
