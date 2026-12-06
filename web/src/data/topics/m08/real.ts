import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'database-session-dependency',
    moduleId: 'm08',
    groupId: 'm08-real',
    title: 'Database Session Dependencies',
    summary: 'The most common dependency of all: a yield dependency that gives each request its own SQLAlchemy Session and always closes it — shared as SessionDep.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['dependencies-with-yield', 'sharing-dependencies-annotated'],
    related: ['database-sessions', 'sqlalchemy-orm', 'database-folder', 'testing-dependencies'],
    keywords: ['get_db', 'get_session', 'SessionDep', 'SQLAlchemy Session', 'session per request', 'StaticPool'],
    learningObjectives: [
      'Write get_session with yield and a with-block',
      'Use SessionDep in endpoints',
      'Explain "one session per request"',
    ],
    what: 'A **session dependency** (`get_db` / `get_session`) creates a SQLAlchemy `Session` — your unit of work with the database — for one request, yields it to the endpoint, and closes it afterwards. Combined with an alias: `SessionDep = Annotated[Session, Depends(get_session)]`.',
    why: '- Each request gets its own session → no data or transactions shared between concurrent users.\n- The session is closed even when the endpoint raises → no leaked connections.\n- Thanks to caching, every dependency in the same request (repositories, services, current user lookup) shares the **same** session.\n- Tests can override `get_session` to use a test database.',
    how: '1. Create the engine once (module level or lifespan).\n2. `def get_session(): with Session(engine) as session: yield session` — the `with` block closes the session at teardown.\n3. Use `session: SessionDep` in endpoints or in providers like `get_item_service(db: SessionDep)`.\n4. Commit inside the endpoint/repository when writing (or use the commit/rollback pattern from *Dependencies with yield*).',
    when: 'In every endpoint that touches a SQL database.',
    whenNot: 'Do not create sessions manually inside endpoints, and do not keep a global session shared by all requests.',
    where: '`app/db/session.py` (`get_db`) in the m07 shop project; the FastAPI SQL tutorial uses `SessionDep` with SQLModel. Full database coverage: Module 9.',
    examples: [
      {
        id: 'session-dependency-demo',
        title: 'A real SQLAlchemy session dependency',
        language: 'python',
        filename: 'notes.py',
        description: 'An in-memory SQLite database, a Note table, and two endpoints sharing SessionDep.',
        code: `from typing import Annotated

from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column
from sqlalchemy.pool import StaticPool

engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)


class Base(DeclarativeBase):
    pass


class Note(Base):
    __tablename__ = "notes"
    id: Mapped[int] = mapped_column(primary_key=True)
    text: Mapped[str]


Base.metadata.create_all(engine)


def get_session():
    with Session(engine) as session:   # opened before the endpoint...
        yield session                  # ...closed automatically afterwards


SessionDep = Annotated[Session, Depends(get_session)]

app = FastAPI()


@app.post("/notes", status_code=201)
def create_note(text: str, session: SessionDep):
    note = Note(text=text)
    session.add(note)
    session.commit()
    session.refresh(note)
    return {"id": note.id, "text": note.text}


@app.get("/notes")
def list_notes(session: SessionDep):
    return [{"id": n.id, "text": n.text} for n in session.scalars(select(Note))]


client = TestClient(app)
print(client.post("/notes?text=buy milk").json())
print(client.post("/notes?text=call mom").json())
print(client.get("/notes").json())`,
        lineByLine: [
          { lines: '9', text: 'In-memory SQLite; StaticPool keeps one connection so all sessions see the same in-memory DB (handy for demos/tests).' },
          { lines: '16-19', text: 'A SQLAlchemy 2.x model.' },
          { lines: '25-27', text: 'The session dependency: the with-block closes the session after the request.' },
          { lines: '30', text: 'The reusable alias.' },
          { lines: '36-41', text: 'Writing: add, commit, refresh to get the generated id.' },
          { lines: '45-46', text: 'Reading with select().' },
        ],
        output: `{'id': 1, 'text': 'buy milk'}
{'id': 2, 'text': 'call mom'}
[{'id': 1, 'text': 'buy milk'}, {'id': 2, 'text': 'call mom'}]`,
        outputNote: 'Real output, SQLAlchemy 2.1 + FastAPI 0.165.',
      },
    ],
    commonMistakes: [
      { mistake: 'A global `session = Session(engine)` used by all endpoints.', why: 'Concurrent requests share one transaction → corrupted state and threading errors.', fix: 'One session per request via a yield dependency.' },
      { mistake: 'Returning the session with `return` instead of `yield`.', why: 'No teardown — sessions are never closed.', fix: 'Use yield (and a with-block or finally).' },
      { mistake: 'Opening a second session in a service with `Session(engine)`.', why: 'Two transactions in one request; changes are not visible to each other.', fix: 'Receive the request’s session through the dependency tree.' },
    ],
    bestPractices: ['One engine per process, one session per request.', 'Expose it as SessionDep.', 'Override get_session in tests.'],
    realWorld: 'Every endpoint of the m07 shop project gets its session indirectly: `get_item_service(db: SessionDep)` → repository → SQL. Tests swap `get_db` to point at a temporary database.',
    quiz: [
      { question: 'Why yield the session instead of returning it?', options: ['Faster', 'So FastAPI can close it after the request', 'Required by SQLAlchemy', 'To make it async'], answer: 1, explanation: 'Teardown after yield closes the session.' },
      { question: 'In one request, a repository and a current-user dependency both use SessionDep. How many sessions?', options: ['Two', 'One (cached)', 'Zero', 'One per query'], answer: 1, explanation: 'Per-request caching shares it.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'auth-dependency-basics',
    moduleId: 'm08',
    groupId: 'm08-real',
    title: 'Authentication Dependencies (basics)',
    summary: 'Read a token from the Authorization header, look up the user and inject it as CurrentUser — or reject with 401/403. (Real JWT auth comes in Module 10.)',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['sub-dependencies', 'http-headers', 'http-status-codes'],
    related: ['current-user-dependency', 'authn-vs-authz', 'jwt', 'oauth2-password-bearer', 'class-based-dependencies'],
    keywords: ['auth dependency', 'get_current_user', 'CurrentUser', 'Bearer token', 'Authorization header', '401', '403', 'WWW-Authenticate'],
    learningObjectives: [
      'Write a get_current_user dependency from a header token',
      'Chain an authorisation check (require_admin) on top',
      'Choose 401 vs 403 correctly',
    ],
    what: 'An **authentication dependency** answers "who is calling?" — it reads credentials (a token in the `Authorization: Bearer <token>` header), validates them and returns the user. An **authorisation dependency** builds on it and answers "may they do this?".',
    why: 'Authentication must happen on many endpoints. As a dependency it is written once, cannot be bypassed accidentally on endpoints that declare it, and endpoints simply receive `user: CurrentUser`.',
    how: '1. `get_current_user` declares `authorization: Annotated[str | None, Header()]`.\n2. Missing/malformed → `HTTPException(401, headers={"WWW-Authenticate": "Bearer"})`.\n3. Look up the token (here a dict; in Module 10 a JWT decode + DB lookup). Unknown → 401.\n4. Return the user.\n5. `require_admin(user: CurrentUser)` checks the role → 403 if not allowed.\n\n**401 Unauthorized** = "I do not know who you are"; **403 Forbidden** = "I know who you are, but you may not do this".',
    when: 'Any endpoint that needs to know the caller.',
    whenNot: 'This toy token table is only for learning — never store plain tokens like this in production. Use `OAuth2PasswordBearer` + JWT (Module 10) or API keys stored hashed.',
    where: '`get_current_user`, `CurrentUser`, `require_admin` in `app/dependencies.py` or `app/api/deps.py`.',
    examples: [
      {
        id: 'auth-header-demo',
        title: 'Header token → current user → admin check',
        language: 'python',
        filename: 'auth_basics.py',
        description: 'A fake token table stands in for real token validation.',
        code: `from typing import Annotated

from fastapi import Depends, FastAPI, Header, HTTPException, status
from fastapi.testclient import TestClient

FAKE_TOKENS = {"token-asha": {"username": "asha", "role": "admin"},
               "token-ravi": {"username": "ravi", "role": "viewer"}}


def get_current_user(authorization: Annotated[str | None, Header()] = None) -> dict:
    if authorization is None or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                            detail="Not authenticated",
                            headers={"WWW-Authenticate": "Bearer"})
    token = authorization.removeprefix("Bearer ")
    user = FAKE_TOKENS.get(token)
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token",
                            headers={"WWW-Authenticate": "Bearer"})
    return user


CurrentUser = Annotated[dict, Depends(get_current_user)]


def require_admin(user: CurrentUser) -> dict:
    if user["role"] != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admins only")
    return user


app = FastAPI()


@app.get("/me")
def read_me(user: CurrentUser):
    return user


@app.delete("/users/{username}")
def delete_user(username: str, admin: Annotated[dict, Depends(require_admin)]):
    return {"deleted": username, "by": admin["username"]}


client = TestClient(app)
r = client.get("/me"); print(r.status_code, r.json(), r.headers.get("www-authenticate"))
print(client.get("/me", headers={"Authorization": "Bearer token-ravi"}).json())
r = client.delete("/users/bob", headers={"Authorization": "Bearer token-ravi"}); print(r.status_code, r.json())
r = client.delete("/users/bob", headers={"Authorization": "Bearer token-asha"}); print(r.status_code, r.json())`,
        lineByLine: [
          { lines: '10', text: 'Reads the Authorization header (optional, so we can return our own 401 instead of a 422).' },
          { lines: '11-14', text: 'No or malformed header → 401 with the standard WWW-Authenticate header.' },
          { lines: '15-20', text: 'Look up the token; unknown → 401.' },
          { lines: '24', text: 'The alias endpoints will use.' },
          { lines: '27-30', text: 'Authorisation on top of authentication → 403.' },
        ],
        output: `401 {'detail': 'Not authenticated'} Bearer
{'username': 'ravi', 'role': 'viewer'}
403 {'detail': 'Admins only'}
200 {'deleted': 'bob', 'by': 'asha'}`,
      },
    ],
    commonMistakes: [
      { mistake: 'Returning 403 for a missing token.', why: 'Clients use 401 to know they must log in.', fix: '401 = not authenticated, 403 = authenticated but not allowed.' },
      { mistake: 'Making the header required (`Annotated[str, Header()]`).', why: 'A missing header becomes a confusing 422 instead of 401.', fix: 'Make it optional and raise 401 yourself (OAuth2PasswordBearer does this for you).' },
    ],
    bestPractices: ['Expose CurrentUser / AdminUser aliases.', 'Apply auth at router level for whole protected areas.', 'Use proper token schemes (Module 10) in real apps.'],
    realWorld: 'In Module 10 you replace the dict lookup with JWT decoding and a DB query — endpoints keep using `user: CurrentUser` unchanged. That is the payoff of putting auth in a dependency.',
    quiz: [
      { question: 'Missing token → which status?', options: ['400', '401', '403', '404'], answer: 1, explanation: '401: the caller is not authenticated.' },
      { question: 'Valid viewer tries an admin-only action →', options: ['401', '403', '422', '500'], answer: 1, explanation: 'Known user without permission → 403.' },
      { question: 'Why chain require_admin on CurrentUser?', options: ['Speed', 'Reuse authentication; add only the role check', 'Required by FastAPI', 'To avoid caching'], answer: 1, explanation: 'Sub-dependencies compose responsibilities.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'router-level-dependencies',
    moduleId: 'm08',
    groupId: 'm08-real',
    title: 'Router-level Dependencies',
    summary: 'dependencies=[...] on an APIRouter (or on include_router) runs those dependencies for every route of the router — the DI view of what Module 7 introduced.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 10,
    prerequisites: ['depends', 'apirouter'],
    related: ['router-dependencies', 'global-dependencies', 'auth-dependency-basics'],
    keywords: ['router dependencies', 'APIRouter dependencies', 'include_router dependencies', 'path operation decorator dependencies'],
    learningObjectives: [
      'Know the levels where dependencies can be attached',
      'Know the execution order across levels',
    ],
    what: 'Dependencies can be attached at four levels: **parameter** (value injected), **path operation decorator** (`@router.get(..., dependencies=[...])`), **router** (`APIRouter(dependencies=[...])` or `include_router(..., dependencies=[...])`) and **app** (global). Router-level ones run for every endpoint of that router; their return values are discarded.',
    why: 'Grouping endpoints by required protection (admin, internal, partner) and attaching the check once makes security structural instead of a per-endpoint habit.',
    how: 'Execution order verified with FastAPI 0.165: **app (global)** → **include_router(...) dependencies** → **APIRouter(...) own dependencies** → **decorator dependencies** → **parameter dependencies** → endpoint. Shared dependencies are still cached per request, so a router-level `get_current_user` and a parameter `user: CurrentUser` run the function once.',
    when: 'Protecting whole feature areas; adding per-area logging/metrics.',
    whenNot: 'When endpoints of the router need different permissions, put checks on the individual routes (or split the router).',
    where: 'See *Dependencies in Routers* (Module 7) for a full, runnable admin-router example with printed output; the next topic shows global + router level together.',
    examples: [
      {
        id: 'router-level-pattern',
        title: 'Protecting a router while still using the user',
        language: 'python',
        filename: 'app/routers/admin.py',
        description: 'The router enforces admin access for all routes; an endpoint that needs the user object declares it as a parameter — thanks to caching the check is not repeated.',
        code: `from fastapi import APIRouter, Depends

from app.dependencies import AdminUser, require_admin

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_admin)])


@router.get("/stats")
def stats():                       # protected, does not need the user
    return {"users": 42}


@router.post("/announce")
def announce(admin: AdminUser):    # protected AND gets the user (require_admin runs once)
    return {"posted_by": admin["username"]}`,
        lineByLine: [
          { lines: '5', text: 'Every route below requires an admin.' },
          { lines: '13', text: '`AdminUser = Annotated[dict, Depends(require_admin)]` — same callable, so its cached result is reused.' },
        ],
      },
    ],
    commonMistakes: [
      { mistake: 'Expecting the router dependency’s return value as an argument.', why: 'dependencies=[...] values are ignored.', fix: 'Declare a parameter with the same dependency (cached, no extra cost).' },
    ],
    bestPractices: ['Split routers by permission level.', 'Test each protected router without credentials.'],
    realWorld: 'An internal metrics router used only by the monitoring system is mounted with `dependencies=[Depends(verify_internal_token)]`, so a forgotten check on a new metrics endpoint is impossible.',
    quiz: [
      { question: 'Which runs first?', options: ['Parameter dependency', 'Router-level dependency', 'Endpoint', 'Decorator dependency'], answer: 1, explanation: 'Router dependencies run before decorator and parameter dependencies.' },
      { question: 'A router-level dependency and a parameter both use require_admin. How often does it run per request?', options: ['Twice', 'Once', 'Never', 'Depends on order'], answer: 1, explanation: 'Per-request caching.' },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'global-dependencies',
    moduleId: 'm08',
    groupId: 'm08-real',
    title: 'Global Dependencies',
    summary: 'FastAPI(dependencies=[Depends(...)]) runs a dependency for every path operation in the app — for app-wide checks such as tenant headers or API keys.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 12,
    prerequisites: ['router-level-dependencies'],
    related: ['what-is-middleware', 'router-dependencies', 'api-keys'],
    keywords: ['global dependencies', 'FastAPI(dependencies=...)', 'app-wide check', 'tenant', 'middleware vs dependency'],
    learningObjectives: [
      'Add global dependencies to the app',
      'Know what they do not cover (docs routes)',
      'Choose between a global dependency and middleware',
    ],
    what: '`app = FastAPI(dependencies=[Depends(verify_tenant)])` attaches dependencies to **every path operation** of the app, including those from included routers. They run before router-level and route-level dependencies.',
    why: 'Some rules apply to the entire API: every request must carry a tenant id, an API key, or must be logged with a request id. Declaring them once globally guarantees coverage.',
    how: '- Global dependencies run for **your path operations** (they are part of FastAPI’s DI system).\n- They do **not** run for the built-in `/docs`, `/redoc` and `/openapi.json` routes — verified below: `/docs` returned 200 without the required header.\n- They do not run for requests that match no route (404) — middleware does.\n- Return values are discarded; raise HTTPException to reject.',
    when: 'Checks/side effects needed on every endpoint that benefit from DI features (validated headers, documented in OpenAPI, overridable in tests).',
    whenNot: 'For things that must wrap *every* request including 404s and docs, or must modify responses (timing headers, CORS, compression), use **middleware** (Module 11).',
    where: 'Multi-tenant SaaS APIs (X-Tenant), internal APIs protected by a shared key.',
    examples: [
      {
        id: 'global-dependency-demo',
        title: 'Global + router-level dependencies together',
        language: 'python',
        filename: 'global_deps.py',
        description: 'Every route needs an X-Tenant header; admin routes additionally need an admin key.',
        code: `from typing import Annotated

from fastapi import APIRouter, Depends, FastAPI, Header, HTTPException
from fastapi.testclient import TestClient


def verify_tenant(x_tenant: Annotated[str | None, Header()] = None):
    print(f"  verify_tenant: {x_tenant}")
    if x_tenant is None:
        raise HTTPException(status_code=400, detail="X-Tenant header required")


def verify_admin_key(x_admin_key: Annotated[str | None, Header()] = None):
    print("  verify_admin_key")
    if x_admin_key != "letmein":
        raise HTTPException(status_code=403, detail="Admin key required")


app = FastAPI(dependencies=[Depends(verify_tenant)])   # GLOBAL: every route

admin = APIRouter(prefix="/admin", dependencies=[Depends(verify_admin_key)])  # ROUTER-level


@admin.get("/stats")
def stats():
    return {"tenants": 3}


@app.get("/products")
def products():
    return ["pen"]


app.include_router(admin)

client = TestClient(app)
print("GET /products (no tenant)");  r = client.get("/products"); print(" ", r.status_code, r.json())
print("GET /products");  r = client.get("/products", headers={"X-Tenant": "acme"}); print(" ", r.status_code, r.json())
print("GET /admin/stats"); r = client.get("/admin/stats", headers={"X-Tenant": "acme", "X-Admin-Key": "letmein"}); print(" ", r.status_code, r.json())
print("GET /docs (no tenant)"); print(" ", client.get("/docs").status_code)`,
        lineByLine: [
          { lines: '19', text: 'Global dependency on the app.' },
          { lines: '21', text: 'Router-level dependency for /admin only.' },
          { lines: '37', text: 'Global runs first, then the router’s.' },
          { lines: '38', text: 'Built-in docs routes are not affected by global dependencies.' },
        ],
        output: `GET /products (no tenant)
  verify_tenant: None
  400 {'detail': 'X-Tenant header required'}
GET /products
  verify_tenant: acme
  200 ['pen']
GET /admin/stats
  verify_tenant: acme
  verify_admin_key
  200 {'tenants': 3}
GET /docs (no tenant)
  200`,
      },
    ],
    commonMistakes: [
      { mistake: 'Using a global dependency to add response headers or measure total time.', why: 'Dependencies run before the endpoint; they cannot wrap the response (and do not run for 404s).', fix: 'Use middleware.' },
      { mistake: 'Making health-check endpoints fail because of a global auth dependency.', why: 'Load balancers do not send your headers.', fix: 'Put health checks in a separate app/router setup, or apply the check per router instead of globally.' },
    ],
    bestPractices: ['Keep global dependencies few and cheap.', 'Prefer router-level when not literally every endpoint needs it.'],
    realWorld: 'A B2B SaaS API requires `X-Tenant` on every call; a global dependency validates it and stores the tenant in a context variable used by the repositories to scope queries.',
    quiz: [
      { question: 'Do global dependencies run for /docs?', options: ['Yes', 'No (verified)', 'Only in debug mode', 'Only for POST'], answer: 1, explanation: 'The built-in docs routes are not regular path operations of your API.' },
      { question: 'Need to add an X-Process-Time header to every response?', options: ['Global dependency', 'Middleware', 'Router dependency', 'Pydantic validator'], answer: 1, explanation: 'Middleware wraps the response.' },
    ],
  },
];
