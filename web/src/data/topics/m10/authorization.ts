import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: 'role-based-access-control',
    moduleId: 'm10',
    groupId: 'm10-authorization',
    title: 'Role-Based Access Control (RBAC)',
    summary: 'Give users roles, map roles to permissions, and enforce them with a reusable require_permission dependency.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 22,
    prerequisites: ['current-user-dependency', 'authn-vs-authz'],
    related: ['oauth2-scopes-permissions', 'admin-authentication', 'many-to-many-relationships', 'protected-routes'],
    keywords: ['RBAC', 'roles', 'permissions', 'require_role', 'require_permission', 'dependency factory', 'Enum', '403'],
    learningObjectives: [
      'Model roles and a role → permission map',
      'Write a dependency factory that checks a permission',
      'Choose between checking roles and checking permissions',
    ],
    what:
      '**Role-Based Access Control (RBAC)** assigns each user one or more **roles** (viewer, editor, admin), and each role a set of **permissions** (`posts:read`, `posts:write`, `posts:delete`). Endpoints declare which permission they need; a dependency checks the current user\'s role grants it and otherwise returns **403 Forbidden**.',
    why:
      'Checking individual users ("only Asha and Ben may delete") does not scale. Roles group users with the same responsibilities, so granting or revoking access is one change. Checking **permissions** (not role names) in endpoints means you can later add a new role ("moderator") without touching any route.',
    how:
      '1. Store the role on the user (`role` column) — or many roles via a `user_roles` many-to-many table.\n2. Define `ROLE_PERMISSIONS = {Role.viewer: {...}, Role.editor: {...}, ...}` (in code or in the database).\n3. Write a **dependency factory** `require_permission("posts:delete")` that returns a checker function. The checker depends on `get_current_user`, looks up the permissions of the user\'s role, and raises 403 if missing.\n4. Use it on routes: `user: Annotated[User, Depends(require_permission("posts:delete"))]`.',
    when:
      'Apps with distinct user types: admin panels, CMSs, B2B SaaS (owner/admin/member/guest), internal tools.',
    whenNot:
      'Rules that depend on the specific data ("only the author may edit *this* post", "managers of the same department") need ownership or attribute-based checks in addition to roles.',
    where:
      'Admin dashboards, multi-tenant SaaS, content platforms, ML platforms (who may deploy models vs who may only query them).',
    analogy:
      'A hospital: badges by role (nurse, doctor, admin) open certain doors. You do not program every door with every employee\'s name — doors check the role\'s permissions.',
    explanation: [
      {
        heading: 'Role check vs permission check',
        body: '- `require_role("admin")` — simple, fine for small apps (used in the complete auth example).\n- `require_permission("posts:delete")` — one level of indirection; roles can change without code changes in routes. Preferred as apps grow.',
      },
      {
        heading: 'Where the role data lives',
        body: 'Load the role from the database in `get_current_user` (always current), or put it in the JWT (faster, but stale until the token expires — keep tokens short if you do). Never trust a role sent by the client in a header or body.',
      },
      {
        heading: 'Dependency factories',
        body: 'A function that *returns* a dependency lets you parameterise it: `require_permission("x")` and `require_permission("y")` are two different dependencies built from one piece of code.',
      },
    ],
    examples: [
      {
        id: 'rbac-require-permission',
        title: 'Roles, permissions and a require_permission factory',
        language: 'python',
        filename: 'rbac.py',
        code: `from enum import Enum
from typing import Annotated

from fastapi import Depends, FastAPI, Header, HTTPException, status
from fastapi.testclient import TestClient
from pydantic import BaseModel


class Role(str, Enum):
    viewer = "viewer"
    editor = "editor"
    admin = "admin"


ROLE_PERMISSIONS: dict[Role, set[str]] = {
    Role.viewer: {"posts:read"},
    Role.editor: {"posts:read", "posts:write"},
    Role.admin: {"posts:read", "posts:write", "posts:delete", "users:manage"},
}


class User(BaseModel):
    username: str
    role: Role


FAKE_USERS = {"vic": User(username="vic", role=Role.viewer),
              "eve": User(username="eve", role=Role.editor),
              "ada": User(username="ada", role=Role.admin)}


# DEMO ONLY: in a real app this is the JWT-based get_current_user
def get_current_user(x_user: Annotated[str, Header()]) -> User:
    user = FAKE_USERS.get(x_user)
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not authenticated")
    return user


def require_permission(permission: str):
    def checker(user: Annotated[User, Depends(get_current_user)]) -> User:
        if permission not in ROLE_PERMISSIONS[user.role]:
            raise HTTPException(status.HTTP_403_FORBIDDEN, f"Requires permission '{permission}'")
        return user
    return checker


app = FastAPI()


@app.get("/posts")
def list_posts(user: Annotated[User, Depends(require_permission("posts:read"))]):
    return {"posts": ["Hello"], "seen_by": user.username}


@app.delete("/posts/{post_id}")
def delete_post(post_id: int, user: Annotated[User, Depends(require_permission("posts:delete"))]):
    return {"deleted": post_id, "by": user.username}


c = TestClient(app)
for name in ["vic", "eve", "ada"]:
    r1 = c.get("/posts", headers={"X-User": name})
    r2 = c.delete("/posts/7", headers={"X-User": name})
    print(f"{name:<4} GET /posts -> {r1.status_code}   DELETE /posts/7 -> {r2.status_code} {r2.json()}")`,
        lineByLine: [
          { lines: '9-12', text: 'Roles as an Enum — typos become errors and the values are documented.' },
          { lines: '15-19', text: 'The role → permission map. Adding a "moderator" role later only means adding one line here.' },
          { lines: '32-37', text: 'A stand-in for the JWT dependency so the demo is self-contained (reads an X-User header — never do this in real apps).' },
          { lines: '40-45', text: 'The dependency factory: returns a checker bound to one permission; 403 if the role lacks it.' },
          { lines: '51-58', text: 'Routes declare the permission they need, not a role name.' },
        ],
        run: 'python rbac.py',
        output: `vic  GET /posts -> 200   DELETE /posts/7 -> 403 {'detail': "Requires permission 'posts:delete'"}
eve  GET /posts -> 200   DELETE /posts/7 -> 403 {'detail': "Requires permission 'posts:delete'"}
ada  GET /posts -> 200   DELETE /posts/7 -> 200 {'deleted': 7, 'by': 'ada'}`,
        outputNote: 'Real output (FastAPI 0.165).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Hiding admin buttons in the frontend but not checking roles in the API.',
        why: 'Anyone can call the API directly with curl.',
        fix: 'Authorization must be enforced on the server for every request.',
      },
      {
        mistake: 'Scattering `if user.role == "admin"` checks inside route bodies.',
        why: 'Easy to forget one; hard to audit.',
        fix: 'Declarative dependencies (`require_permission`) on routes or routers.',
      },
      {
        mistake: 'Returning 401 for insufficient role.',
        why: 'The user is authenticated; re-login will not help.',
        fix: '403 Forbidden.',
      },
    ],
    bestPractices: [
      'Check permissions, not role names, in endpoints.',
      'Principle of least privilege: default new users to the weakest role.',
      'Audit-log role changes and privileged actions.',
      'Combine RBAC with ownership checks for user-owned data.',
    ],
    realWorld:
      'GitHub organisations use roles (owner, member, outside collaborator) and repository roles (read, triage, write, maintain, admin), each a fixed set of permissions — the API checks the permission behind every call.',
    quiz: [
      {
        question: 'A logged-in "viewer" calls DELETE /posts/7. Expected status?',
        options: ['200', '401', '403', '404'],
        answer: 2,
        explanation: 'Authenticated but lacking posts:delete → 403.',
      },
      {
        question: 'Why check permissions instead of role names in routes?',
        options: ['It is faster', 'New roles can be added by changing the map, not every route', 'FastAPI requires it', 'Roles cannot be stored'],
        answer: 1,
        explanation: 'The extra indirection decouples routes from role design.',
      },
      {
        question: 'What does `require_permission("posts:delete")` return?',
        options: ['A User', 'A dependency function (checker)', 'True/False', 'An HTTP response'],
        answer: 1,
        explanation: 'It is a factory producing a dependency bound to that permission.',
      },
    ],
  },
  {
    id: 'oauth2-scopes-permissions',
    moduleId: 'm10',
    groupId: 'm10-authorization',
    title: 'Permissions with OAuth2 Scopes',
    summary: 'Scopes are named permissions inside the token (items:read, items:write); FastAPI checks them with Security() and SecurityScopes.',
    kind: 'pattern',
    difficulty: 'advanced',
    estimatedMinutes: 22,
    prerequisites: ['role-based-access-control', 'oauth2-password-bearer', 'jwt'],
    related: ['api-keys', 'token-verification', 'oauth2-overview'],
    keywords: ['scopes', 'SecurityScopes', 'Security', 'permissions', 'least privilege', 'items:read', 'scope_str', 'third-party access'],
    learningObjectives: [
      'Explain what OAuth2 scopes are and why they exist',
      'Declare scopes on OAuth2PasswordBearer and require them with Security()',
      'Grant only scopes that are both requested and allowed',
    ],
    what:
      '**Scopes** are strings naming specific permissions, e.g. `items:read`, `items:write`, `users:admin`. A client asks for scopes at login (`scope=items:read items:write`), the server grants the subset the user is allowed, and puts them in the token. Each endpoint declares the scopes it requires. In FastAPI: declare available scopes on `OAuth2PasswordBearer(scopes={...})`, require them with `Security(get_current_user, scopes=["items:write"])`, and read the requirement inside the dependency through `SecurityScopes`.',
    why:
      'Scopes give **least privilege per token**: a reporting script only needs `reports:read`; a third-party integration gets exactly what the user approved ("this app can read your repos but not delete them"). A leaked read-only token does far less damage than a full-access one.',
    how:
      '1. List scopes with descriptions on the scheme — they appear in Swagger\'s Authorize dialog.\n2. Login: `form.scopes` contains the requested scopes; intersect with what the user is allowed; store the result in the JWT (`"scopes": [...]`).\n3. Route: `Security(get_current_user, scopes=["items:write"])`.\n4. `get_current_user(security_scopes: SecurityScopes, token=...)` verifies the token, then checks each scope in `security_scopes.scopes` is present in the token → otherwise 403 with a `WWW-Authenticate: Bearer scope="..."` header.\n5. Scopes from nested dependencies are combined, so a router can require one and a route another.',
    when:
      'APIs used by third-party apps, personal access tokens with chosen permissions, machine clients with limited rights, or any time different tokens of the same user need different powers.',
    whenNot:
      'Small first-party apps where every token of a user has the same rights — plain RBAC is simpler.',
    where:
      'GitHub tokens (`repo`, `read:user`), Google APIs (`.../auth/drive.readonly`), Slack apps, Stripe restricted keys.',
    analogy:
      'A hotel key card programmed only for your room and the gym — not the spa — even though you, the guest, could buy spa access. The card (token) carries exactly the doors (scopes) it should open.',
    explanation: [
      {
        heading: 'Scopes vs roles',
        body: 'Roles describe **the user** ("Asha is an editor"). Scopes describe **the token** ("this token may read items"). Often roles decide which scopes a user *may* receive, and the token carries the scopes actually granted.',
      },
      {
        heading: 'Security() vs Depends()',
        body: '`Security(dep, scopes=[...])` is `Depends` plus a list of required scopes. FastAPI collects the scopes of the whole dependency chain into `SecurityScopes` and documents them in OpenAPI.',
      },
    ],
    examples: [
      {
        id: 'oauth2-scopes-demo',
        title: 'Reader vs editor tokens with scopes',
        language: 'python',
        filename: 'scopes.py',
        code: `from typing import Annotated

import jwt
from fastapi import Depends, FastAPI, HTTPException, Security, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm, SecurityScopes
from fastapi.testclient import TestClient

SECRET_KEY = "f8ef586fc6f4833f3e3227e6faaf0a79362a1090db0f30ab961bb346cbf29c62"
ALGORITHM = "HS256"

oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl="token",
    scopes={"items:read": "Read items", "items:write": "Create and edit items"},
)
# what each user is ALLOWED to have (would live in the DB)
USER_SCOPES = {"reader": {"items:read"}, "editor": {"items:read", "items:write"}}


def get_current_user(security_scopes: SecurityScopes, token: Annotated[str, Depends(oauth2_scheme)]):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except jwt.InvalidTokenError:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Could not validate credentials")
    token_scopes = set(payload.get("scopes", []))
    for scope in security_scopes.scopes:  # scopes required by THIS route
        if scope not in token_scopes:
            raise HTTPException(
                status.HTTP_403_FORBIDDEN,
                f"Missing scope: {scope}",
                headers={"WWW-Authenticate": f'Bearer scope="{security_scopes.scope_str}"'},
            )
    return payload["sub"]


app = FastAPI()


@app.post("/token")
def login(form: Annotated[OAuth2PasswordRequestForm, Depends()]):
    allowed = USER_SCOPES.get(form.username, set())  # password check omitted for brevity
    granted = [s for s in form.scopes if s in allowed]  # grant only what is requested AND allowed
    token = jwt.encode({"sub": form.username, "scopes": granted}, SECRET_KEY, algorithm=ALGORITHM)
    return {"access_token": token, "token_type": "bearer", "scope": " ".join(granted)}


@app.get("/items")
def read_items(user: Annotated[str, Security(get_current_user, scopes=["items:read"])]):
    return {"user": user, "items": ["a", "b"]}


@app.post("/items")
def create_item(user: Annotated[str, Security(get_current_user, scopes=["items:write"])]):
    return {"user": user, "created": True}


c = TestClient(app)
for name in ["reader", "editor"]:
    t = c.post("/token", data={"username": name, "password": "x", "scope": "items:read items:write"}).json()
    print(name, "granted scope:", repr(t["scope"]))
    h = {"Authorization": f"Bearer {t['access_token']}"}
    print("  GET  /items ->", c.get("/items", headers=h).status_code, c.get("/items", headers=h).json())
    r = c.post("/items", headers=h)
    print("  POST /items ->", r.status_code, r.json())`,
        lineByLine: [
          { lines: '11-14', text: 'Available scopes with descriptions (shown in Swagger\'s Authorize dialog).' },
          { lines: '16', text: 'Which scopes each user may receive — normally derived from roles in the database.' },
          { lines: '19', text: '`SecurityScopes` is injected by FastAPI and lists the scopes required by the route that called this dependency.' },
          { lines: '24-31', text: 'Every required scope must be in the token; otherwise 403 with a WWW-Authenticate header naming the needed scopes.' },
          { lines: '38-43', text: 'Login grants the intersection of requested and allowed scopes and stores them in the JWT. (Password verification omitted to focus on scopes.)' },
          { lines: '46-53', text: '`Security(..., scopes=[...])` declares what each route needs.' },
        ],
        run: 'python scopes.py',
        output: `reader granted scope: 'items:read'
  GET  /items -> 200 {'user': 'reader', 'items': ['a', 'b']}
  POST /items -> 403 {'detail': 'Missing scope: items:write'}
editor granted scope: 'items:read items:write'
  GET  /items -> 200 {'user': 'editor', 'items': ['a', 'b']}
  POST /items -> 200 {'user': 'editor', 'created': True}`,
        outputNote: 'Real output (FastAPI 0.165, PyJWT 2.15).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Granting whatever scopes the client requests.',
        why: 'Anyone could request `users:admin`.',
        fix: 'Grant only requested ∩ allowed.',
      },
      {
        mistake: 'Using `Depends` instead of `Security` and wondering why SecurityScopes is empty.',
        why: 'Only `Security(..., scopes=...)` declares required scopes.',
        fix: 'Use `Security` wherever scopes are required.',
      },
    ],
    bestPractices: [
      'Name scopes `resource:action`.',
      'Default to the smallest set of scopes.',
      'Re-check that the user still holds the role behind sensitive scopes.',
    ],
    realWorld:
      'GitHub fine-grained personal access tokens let a user create a token that can only read issues of one repository; a CI system using that token cannot push code even if the token leaks.',
    quiz: [
      {
        question: 'Scopes describe…',
        options: ['The user\'s password strength', 'What a specific token is allowed to do', 'The database schema', 'Which server issued the token'],
        answer: 1,
        explanation: 'Scopes are permissions attached to a token.',
      },
      {
        question: 'How does a route require a scope in FastAPI?',
        options: ['Depends(get_current_user, "items:write")', 'Security(get_current_user, scopes=["items:write"])', '@scope("items:write")', 'oauth2_scheme.require()'],
        answer: 1,
        explanation: 'Security() adds required scopes to the dependency.',
      },
      {
        question: 'A reader token calls POST /items (needs items:write). Status?',
        options: ['200', '401', '403', '422'],
        answer: 2,
        explanation: 'The token is valid but lacks the scope → 403.',
      },
    ],
  },
  {
    id: 'admin-authentication',
    moduleId: 'm10',
    groupId: 'm10-authorization',
    title: 'Admin Authentication and Admin-Only Routes',
    summary: 'Protect admin functionality with a require_admin dependency on a dedicated router, and treat admin accounts with extra care.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 16,
    prerequisites: ['role-based-access-control', 'protected-routes', 'apirouter'],
    related: ['security-best-practices', 'complete-auth-example', 'current-user-dependency'],
    keywords: ['admin', 'superuser', 'is_admin', 'require_admin', 'admin router', 'first superuser', 'audit log', 'MFA'],
    learningObjectives: [
      'Build an admin router protected at router level',
      'Bootstrap the first admin safely',
      'Apply extra safeguards for privileged accounts',
    ],
    what:
      '**Admin authentication** is the same login as everyone else, plus an **authorization check** that the user is an administrator (`is_admin` / `is_superuser` / `role == "admin"`). Admin features (user management, statistics, bans) are grouped in an **admin router** whose router-level dependency rejects everyone else: 401 if not logged in, 403 if not admin.',
    why:
      'Admin endpoints are the most powerful in your API — one missing check exposes everything. Grouping them under one router with one dependency makes protection automatic for every future admin route, and admin accounts are the most attractive targets for attackers.',
    how:
      '1. Add `is_admin: bool = False` (or a role) to the user model; never settable through public endpoints.\n2. `def require_admin(user: CurrentUser): if not user.is_admin: raise 403`.\n3. `admin_router = APIRouter(prefix="/admin", dependencies=[Depends(require_admin)])`.\n4. Create the **first admin** out-of-band: a CLI command, a migration/seed script reading `FIRST_SUPERUSER` / `FIRST_SUPERUSER_PASSWORD` from the environment, or a one-time database update.',
    when:
      'Any app with back-office functions.',
    where:
      'The full-stack FastAPI template uses `get_current_active_superuser` on user-management routes and creates the first superuser from environment variables at startup.',
    analogy:
      'The staff-only door in a shop: you are already inside the shop (authenticated), but the door to the back office only opens for staff badges.',
    explanation: [
      {
        heading: 'Extra safeguards for admins',
        body: '- Require **MFA** for admin accounts.\n- Shorter token lifetimes and re-authentication for dangerous actions (deleting data, changing roles).\n- **Audit log** every admin action (who, what, when, from where).\n- Restrict admin endpoints by network (VPN/IP allow-list) when possible.\n- Separate admin frontends; consider hiding admin routes from the public OpenAPI schema (`include_in_schema=False`) — as defence in depth, not as protection.',
      },
      {
        heading: 'Admin libraries',
        body: 'For a ready-made admin UI over SQLAlchemy models, libraries like **SQLAdmin** or **Starlette-Admin** exist; they need their own authentication backend — never leave them unprotected.',
      },
    ],
    examples: [
      {
        id: 'admin-router',
        title: 'An admin router: 401 anonymous, 403 normal user, 200 admin',
        language: 'python',
        filename: 'admin.py',
        code: `from typing import Annotated

from fastapi import APIRouter, Depends, FastAPI, Header, HTTPException, status
from fastapi.testclient import TestClient
from pydantic import BaseModel


class User(BaseModel):
    id: int
    username: str
    is_admin: bool = False


USERS = {"t-asha": User(id=1, username="asha"), "t-root": User(id=2, username="root", is_admin=True)}


# DEMO ONLY: stands in for the real JWT get_current_user dependency
def get_current_user(authorization: Annotated[str | None, Header()] = None) -> User:
    user = USERS.get((authorization or "").removeprefix("Bearer "))
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not authenticated",
                            headers={"WWW-Authenticate": "Bearer"})
    return user


def require_admin(user: Annotated[User, Depends(get_current_user)]) -> User:
    if not user.is_admin:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Admin access required")
    return user


# Every route on this router is admin-only — no way to forget the check on one route
admin_router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_admin)])


@admin_router.get("/stats")
def stats():
    return {"users": len(USERS)}


@admin_router.post("/users/{user_id}/ban")
def ban(user_id: int):
    return {"banned": user_id}


app = FastAPI()
app.include_router(admin_router)

c = TestClient(app)
for label, headers in [("anonymous", {}), ("asha", {"Authorization": "Bearer t-asha"}),
                       ("root", {"Authorization": "Bearer t-root"})]:
    r1, r2 = c.get("/admin/stats", headers=headers), c.post("/admin/users/1/ban", headers=headers)
    print(f"{label:<9} /admin/stats -> {r1.status_code} {r1.json()}  ban -> {r2.status_code}")`,
        lineByLine: [
          { lines: '17-23', text: 'Simplified authentication (token → user) so the example runs alone; swap in the JWT version in real apps.' },
          { lines: '26-29', text: 'Authorization on top of authentication: admins only, else 403.' },
          { lines: '33', text: 'Router-level dependency: every current and future route under /admin is protected.' },
          { lines: '36-43', text: 'Admin routes need no auth code of their own.' },
        ],
        run: 'python admin.py',
        output: `anonymous /admin/stats -> 401 {'detail': 'Not authenticated'}  ban -> 401
asha      /admin/stats -> 403 {'detail': 'Admin access required'}  ban -> 403
root      /admin/stats -> 200 {'users': 2}  ban -> 200`,
        outputNote: 'Real output (FastAPI 0.165).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'A public "make me admin" path, e.g. accepting `is_admin` in a profile update.',
        why: 'Privilege escalation for anyone.',
        fix: 'Privileged fields are only changed by existing admins through admin routes.',
      },
      {
        mistake: 'Hard-coding a default admin password in the code.',
        why: 'Everyone who reads the repo (or the docs) can log in as admin.',
        fix: 'Bootstrap from environment variables or a CLI, and force a change on first login.',
      },
      {
        mistake: 'Relying on hiding admin routes from /docs.',
        why: 'Hidden is not protected; attackers guess paths.',
        fix: 'Always enforce `require_admin` on the server.',
      },
    ],
    bestPractices: [
      'One admin router with a router-level `require_admin`.',
      'MFA and audit logs for admin accounts.',
      'Bootstrap the first admin outside the public API.',
    ],
    realWorld:
      'The full-stack FastAPI template reads `FIRST_SUPERUSER` and `FIRST_SUPERUSER_PASSWORD` from the environment, creates that account on first start, and protects `/users/` management endpoints with `get_current_active_superuser`.',
    quiz: [
      {
        question: 'A logged-in normal user calls /admin/stats. Status?',
        options: ['200', '401', '403', '404'],
        answer: 2,
        explanation: 'Authenticated but not admin → 403.',
      },
      {
        question: 'Best way to make sure every admin route is protected?',
        options: ['Remember to add a check in each route', 'Router-level dependencies on an admin router', 'Hide them from /docs', 'Use obscure URLs'],
        answer: 1,
        explanation: 'The dependency applies automatically to all routes on the router.',
      },
      {
        question: 'How should the first admin account be created?',
        options: ['Via public /register with role=admin', 'Out-of-band: CLI or env-driven seed script', 'Hard-coded password in code', 'By the first visitor'],
        answer: 1,
        explanation: 'Never expose admin creation through public endpoints.',
      },
    ],
  },
  {
    id: 'api-keys',
    moduleId: 'm10',
    groupId: 'm10-authorization',
    title: 'API Keys (APIKeyHeader)',
    summary: 'Long random secrets for machine clients, sent in a header like X-API-Key and checked with APIKeyHeader and a constant-time comparison.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 18,
    prerequisites: ['authn-vs-authz', 'depends', 'http-headers'],
    related: ['oauth2-scopes-permissions', 'rate-limiting', 'security-best-practices', 'ml-prediction-endpoint'],
    keywords: ['API key', 'APIKeyHeader', 'X-API-Key', 'APIKeyQuery', 'secrets.compare_digest', 'token_urlsafe', 'machine-to-machine', 'key rotation'],
    learningObjectives: [
      'Protect endpoints with APIKeyHeader',
      'Generate, store (hashed) and compare keys safely',
      'Know when API keys are the right tool',
    ],
    what:
      'An **API key** is a long random secret string that identifies a **client application** (not a person typing a password). The client sends it on every request, usually in a header such as `X-API-Key: sk_live_...`. FastAPI provides `APIKeyHeader(name="X-API-Key")` (also `APIKeyQuery`, `APIKeyCookie`) which reads the value and documents it in OpenAPI (Swagger gets an Authorize field for it).',
    why:
      'Scripts, cron jobs, partner backends and internal services cannot do an interactive login. An API key is simple to issue, simple to use with any HTTP client, easy to revoke, and lets you attribute usage and rate limits to each client.',
    how:
      '1. Generate: `secrets.token_urlsafe(32)` (≥ 128 bits of randomness), often with a prefix (`sk_live_`) so leaked keys are recognisable.\n2. Store **only a hash** (e.g. SHA-256 — fine here because keys are long and random) with the client name, scopes and created/last-used dates. Show the key to the user once.\n3. Request: `APIKeyHeader(name="X-API-Key", auto_error=False)` extracts the header value.\n4. Dependency: hash it, look it up (or compare with `secrets.compare_digest` for constant time), return the client identity or raise 401.\n5. Rotate: allow two active keys per client during a switch-over; revoke the old one.',
    when:
      'Server-to-server integrations, public developer APIs, internal services, ML model endpoints called by other backends, webhooks you receive.',
    whenNot:
      'For end users in browsers or mobile apps — keys embedded in client code can be extracted by anyone. Use user login + tokens there. Keys also carry no expiry or user identity by default.',
    where:
      'Stripe, OpenAI, SendGrid, Google Maps APIs; internal ML inference services; FastAPI apps exposing data to partners.',
    analogy:
      'A building access card issued to a delivery company rather than to a person: it opens the loading dock, can be deactivated anytime, and the logs show which company came in.',
    explanation: [
      {
        heading: 'Header, not URL',
        body: '`APIKeyQuery` (`?api_key=...`) exists, but URLs end up in server logs, browser history and analytics. Prefer a header.',
      },
      {
        heading: 'Constant-time comparison',
        body: '`a == b` stops at the first different character, so response time leaks how much of a guess was right. `secrets.compare_digest(a, b)` takes the same time regardless. Looking up by hash in a database avoids the issue too.',
      },
      {
        heading: 'auto_error',
        body: 'With the default `auto_error=True`, a missing header produces FastAPI\'s own 401 "Not authenticated". With `auto_error=False` you get `None` and control the error message yourself (as in the example).',
      },
    ],
    examples: [
      {
        id: 'api-key-header',
        title: 'Protecting an endpoint with X-API-Key',
        language: 'python',
        filename: 'apikey.py',
        code: `import secrets
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, Security, status
from fastapi.security import APIKeyHeader
from fastapi.testclient import TestClient

# In real apps: store only a HASH of each key in the DB, load from env/secret store
VALID_KEYS = {"sk_live_8f2b0c9a7d": "reporting-service"}

api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False)


def get_client(api_key: Annotated[str | None, Security(api_key_header)]) -> str:
    if api_key:
        for key, client_name in VALID_KEYS.items():
            if secrets.compare_digest(api_key, key):  # constant-time comparison
                return client_name
    raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or missing API key")


app = FastAPI()


@app.get("/reports")
def reports(client: Annotated[str, Depends(get_client)]):
    return {"client": client, "reports": ["daily-sales"]}


c = TestClient(app)
print(c.get("/reports").status_code, c.get("/reports").json())
print(c.get("/reports", headers={"X-API-Key": "wrong"}).json())
print(c.get("/reports", headers={"X-API-Key": "sk_live_8f2b0c9a7d"}).json())`,
        lineByLine: [
          { lines: '9', text: 'A demo key table: key → client name. Use hashed keys in a database in production.' },
          { lines: '11', text: 'Read the `X-API-Key` header; `auto_error=False` lets us craft our own error.' },
          { lines: '14-19', text: 'Compare in constant time; return the client identity or 401.' },
          { lines: '25-27', text: 'The route knows which client is calling — useful for logging and per-client rate limits.' },
        ],
        run: 'python apikey.py',
        output: `401 {'detail': 'Invalid or missing API key'}
{'detail': 'Invalid or missing API key'}
{'client': 'reporting-service', 'reports': ['daily-sales']}`,
        outputNote: 'Real output (FastAPI 0.165).',
      },
      {
        id: 'api-key-generate',
        title: 'Generating and hashing a new key',
        language: 'python',
        code: `import hashlib
import secrets

raw_key = "sk_live_" + secrets.token_urlsafe(32)   # show this to the user ONCE
key_hash = hashlib.sha256(raw_key.encode()).hexdigest()  # store only this
print(len(raw_key), len(key_hash))`,
        description: 'Long random keys can be stored with a fast hash; lookups then become `WHERE key_hash = sha256(incoming)`.',
        output: '51 64',
        outputNote: 'Lengths only — the key itself is random on every run. token_urlsafe(32) gives 43 characters + the 8-character prefix.',
        runnable: true,
      },
    ],
    commonMistakes: [
      {
        mistake: 'Shipping an API key inside a mobile app or JavaScript bundle.',
        why: 'Anyone can extract it and impersonate your app.',
        fix: 'Keys belong on servers; end users authenticate with login + tokens.',
      },
      {
        mistake: 'Storing keys in plain text.',
        why: 'A database leak hands out every client\'s access.',
        fix: 'Store a hash; show the raw key only once.',
      },
      {
        mistake: 'Short or guessable keys (`partner123`).',
        why: 'Brute-forceable.',
        fix: '`secrets.token_urlsafe(32)` or longer.',
      },
    ],
    bestPractices: [
      'Send keys in headers over HTTPS only.',
      'Hash at rest, prefix for recognisability, support rotation and revocation.',
      'Attach scopes and rate limits per key; log last-used time.',
    ],
    realWorld:
      'An ML team exposes `/predict` to three internal services. Each service has its own `X-API-Key`; logs show request volume per service, and when one service\'s key leaked in a CI log it was revoked and replaced in minutes without affecting the others.',
    quiz: [
      {
        question: 'Who are API keys mainly for?',
        options: ['End users in browsers', 'Machine clients like scripts and backend services', 'Database administrators', 'Search engines'],
        answer: 1,
        explanation: 'Keys suit non-interactive clients; browsers and mobile apps cannot keep them secret.',
      },
      {
        question: 'Why use secrets.compare_digest?',
        options: ['It is faster', 'Constant-time comparison avoids timing leaks', 'It hashes the key', 'It is required by FastAPI'],
        answer: 1,
        explanation: 'Normal == can leak how many characters matched through timing.',
      },
      {
        question: 'Where should the key be sent?',
        options: ['In the URL query', 'In a header such as X-API-Key', 'In the JSON body of GET requests', 'In a cookie only'],
        answer: 1,
        explanation: 'Headers do not end up in URL logs and browser history.',
      },
    ],
  },
];
