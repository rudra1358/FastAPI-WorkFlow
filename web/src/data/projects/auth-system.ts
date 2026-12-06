import type { Project } from '../../types/content';

import mainPy from '../../../../examples/projects/auth-system/app/main.py?raw';
import configPy from '../../../../examples/projects/auth-system/app/config.py?raw';
import databasePy from '../../../../examples/projects/auth-system/app/database.py?raw';
import modelsPy from '../../../../examples/projects/auth-system/app/models.py?raw';
import schemasPy from '../../../../examples/projects/auth-system/app/schemas.py?raw';
import securityPy from '../../../../examples/projects/auth-system/app/security.py?raw';
import dependenciesPy from '../../../../examples/projects/auth-system/app/dependencies.py?raw';
import authRouterPy from '../../../../examples/projects/auth-system/app/routers/auth.py?raw';
import usersRouterPy from '../../../../examples/projects/auth-system/app/routers/users.py?raw';
import createAdminPy from '../../../../examples/projects/auth-system/app/create_admin.py?raw';
import conftestPy from '../../../../examples/projects/auth-system/tests/conftest.py?raw';
import testAuthPy from '../../../../examples/projects/auth-system/tests/test_auth.py?raw';
import requirementsTxt from '../../../../examples/projects/auth-system/requirements.txt?raw';
import envExample from '../../../../examples/projects/auth-system/.env.example?raw';
import dockerfile from '../../../../examples/projects/auth-system/Dockerfile?raw';
import composeYml from '../../../../examples/projects/auth-system/docker-compose.yml?raw';

const project: Project = {
  id: 'auth-system',
  title: 'Authentication System',
  track: 'backend',
  level: 'intermediate',
  levelLabel: 'Intermediate',
  icon: 'KeyRound',
  color: 'rose',
  summary:
    'User registration, login with the OAuth2 password flow, Argon2 password hashing, JWT access + refresh tokens, protected routes, user roles with an admin-only area, and PostgreSQL through an environment variable.',
  objective:
    'Build the login system almost every real API needs, and understand *why* each piece exists: why we hash passwords, what is inside a JWT, why access tokens are short-lived, and the difference between **401 Unauthorized** ("who are you?") and **403 Forbidden** ("you may not do this").',
  features: [
    'Register with username, email (validated) and password (min. 8 characters)',
    'Passwords hashed with Argon2id using `pwdlib` — the plain password is never stored',
    'Login via `OAuth2PasswordRequestForm` — works with Swagger UI\'s **Authorize** button',
    'JWT **access tokens** (15 min) and **refresh tokens** (7 days) signed with PyJWT',
    '`POST /auth/refresh` issues a new token pair; a refresh token can never be used as an access token',
    'Protected `/users/me` via a `get_current_user` dependency',
    'Roles (`user` / `admin`) with a `require_admin` dependency → 403 for non-admins',
    'Configuration through environment variables / `.env` with `pydantic-settings`',
    'PostgreSQL in Docker Compose (psycopg 3 driver), SQLite by default for local dev and tests',
    '16 tests covering the full flow, including 401 and 403 cases and expired tokens',
  ],
  techStack: ['FastAPI', 'Pydantic v2 + EmailStr', 'pydantic-settings', 'SQLAlchemy 2.0', 'PostgreSQL 17 (psycopg 3)', 'SQLite', 'PyJWT', 'pwdlib[argon2]', 'pytest', 'Docker Compose'],
  prerequisites: [
    'authn-vs-authz',
    'password-hashing',
    'jwt',
    'oauth2-password-bearer',
    'current-user-dependency',
    'role-based-access-control',
    'refresh-tokens',
    'configuration-management',
    'dependency-injection',
    'sqlalchemy-models',
  ],
  architecture: {
    type: 'sequence',
    title: 'Login, then call a protected endpoint',
    caption: 'From username + password to a JWT, and from a JWT back to a User object.',
    actors: [
      { id: 'client', label: 'Client', icon: 'Globe', color: 'sky' },
      { id: 'api', label: 'FastAPI routes', icon: 'Server', color: 'emerald' },
      { id: 'deps', label: 'Dependencies', icon: 'Puzzle', color: 'pink' },
      { id: 'security', label: 'security.py', icon: 'Shield', color: 'rose' },
      { id: 'db', label: 'PostgreSQL', icon: 'Database', color: 'orange' },
    ],
    steps: [
      { from: 'client', to: 'api', label: 'POST /auth/token (form)', detail: 'The client sends username and password as form data — that is what the OAuth2 password flow specifies.', payload: 'username=alice&password=s3cret-pass' },
      { from: 'api', to: 'db', label: 'SELECT user', detail: 'Look the user up by username.' },
      { from: 'api', to: 'security', label: 'verify_password()', detail: 'Argon2 re-hashes the submitted password with the salt stored inside the hash and compares. If the user does not exist we still verify against a dummy hash, so the response time does not reveal which usernames exist.' },
      { from: 'security', to: 'client', label: '401 wrong password', detail: 'Wrong username or password → 401 with a deliberately vague message.', error: true },
      { from: 'security', to: 'client', label: '200 access + refresh token', detail: 'Two JWTs are signed with SECRET_KEY: a short-lived access token and a long-lived refresh token. Each carries sub (user id), type, iat, exp and jti.', payload: '{"access_token": "eyJ...", "refresh_token": "eyJ...", "token_type": "bearer"}' },
      { from: 'client', to: 'deps', label: 'GET /users/me + Bearer token', detail: 'Later requests send the access token in the Authorization header. OAuth2PasswordBearer extracts it (or answers 401 "Not authenticated" if missing).', payload: 'Authorization: Bearer eyJhbGciOi...' },
      { from: 'deps', to: 'security', label: 'decode_token(type="access")', detail: 'PyJWT checks the signature and the expiry. A wrong type (refresh token), bad signature or expired token raises InvalidTokenError → 401.' },
      { from: 'deps', to: 'db', label: 'db.get(User, sub)', detail: 'Load the user named in the token. A deleted user → 401; a deactivated user → 403.' },
      { from: 'deps', to: 'api', label: 'User object', detail: 'get_current_user returns the User; the route receives it as `user: CurrentUser`. For /admin routes, require_admin additionally checks role == admin (403 otherwise).' },
      { from: 'api', to: 'client', label: '200 profile JSON', detail: 'response_model=UserRead makes sure hashed_password is never sent back.' },
    ],
  },
  folderStructure: `auth-system/
├── app/
│   ├── __init__.py
│   ├── main.py            # app + lifespan + routers + /health
│   ├── config.py          # Settings (pydantic-settings) read from env / .env
│   ├── database.py        # engine built from DATABASE_URL (SQLite or PostgreSQL)
│   ├── models.py          # User table + Role enum
│   ├── schemas.py         # UserCreate, UserRead, Token, RefreshRequest, RoleUpdate
│   ├── security.py        # hash/verify passwords, create/decode JWTs (no FastAPI code)
│   ├── dependencies.py    # get_db, get_current_user, require_admin (+ Annotated aliases)
│   ├── create_admin.py    # CLI: python -m app.create_admin <user> <email> <password>
│   └── routers/
│       ├── auth.py        # /auth/register, /auth/token, /auth/refresh
│       └── users.py       # /users/me, /admin/users, /admin/users/{id}/role
├── tests/
│   ├── conftest.py        # env vars for tests, fixtures: client, register, login, admin_token
│   └── test_auth.py       # 16 tests
├── .env.example           # template for your real .env (which is gitignored)
├── Dockerfile
├── docker-compose.yml     # api + postgres
├── requirements.txt
└── pytest.ini`,
  steps: [
    {
      id: 'install',
      title: '1. Install the security libraries',
      body: 'On top of FastAPI and SQLAlchemy you need:\n\n- **PyJWT** — create and verify JSON Web Tokens.\n- **pwdlib[argon2]** — modern password hashing (FastAPI\'s docs recommend it; *passlib* and *python-jose* are the legacy choices you will still see in older tutorials).\n- **pydantic-settings** — load configuration from environment variables.\n- **psycopg[binary]** — the PostgreSQL driver (version 3). `binary` includes a pre-built client library so no C compiler is needed.\n- `email-validator` (pulled in by `fastapi[standard]`) powers `EmailStr`.',
      code: [{ language: 'bash', code: 'pip install "fastapi[standard]" sqlalchemy pydantic-settings pyjwt "pwdlib[argon2]" "psycopg[binary]" pytest httpx' }],
    },
    {
      id: 'config',
      title: '2. Configuration with pydantic-settings (app/config.py)',
      body: 'Secrets (the JWT signing key, database password) must **not** live in code. A `BaseSettings` class reads each field from an environment variable with the same name (case-insensitive) or from a `.env` file.\n\n`@lru_cache` makes `get_settings()` build the object only once. The defaults let the project run with zero setup — in production you **must** set `SECRET_KEY`.',
      code: [
        { language: 'python', filename: 'app/config.py', code: `class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "sqlite:///./auth.db"
    secret_key: str = "dev-only-insecure-secret-key-change-me-0123456789"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 15
    refresh_token_expire_days: int = 7` },
        { language: 'bash', filename: '.env', code: envExample },
      ],
    },
    {
      id: 'database',
      title: '3. One codebase, two databases (app/database.py)',
      body: 'The engine is created from `DATABASE_URL`, so the same code runs on SQLite (local, tests) and PostgreSQL (Docker, production).\n\n- SQLite needs `check_same_thread=False`, and an in-memory URL needs `StaticPool`.\n- PostgreSQL gets `pool_pre_ping=True`: before reusing a pooled connection SQLAlchemy checks it is still alive (databases close idle connections).\n\nA PostgreSQL URL looks like `postgresql+psycopg://user:password@host:5432/dbname`. The `+psycopg` part explicitly chooses the **psycopg 3** driver. (SQLAlchemy 2.0 treats a plain `postgresql://` as the older `psycopg2` driver; SQLAlchemy 2.1 switched that default to psycopg 3. Writing `+psycopg` works the same on both.)',
      code: [{ language: 'python', filename: 'app/database.py', code: `def _engine_kwargs(url: str) -> dict:
    if not url.startswith("sqlite"):
        return {"pool_pre_ping": True}
    kwargs: dict = {"connect_args": {"check_same_thread": False}}
    if url in ("sqlite://", "sqlite:///:memory:"):
        kwargs["poolclass"] = StaticPool
    return kwargs

engine = create_engine(settings.database_url, **_engine_kwargs(settings.database_url))` }],
    },
    {
      id: 'model',
      title: '4. The User model with a role (app/models.py)',
      body: '`username` and `email` are `unique=True` — the database itself refuses duplicates. We store `hashed_password`, never the password. `role` is a Python `Enum`; on PostgreSQL SQLAlchemy creates a real enum type, so only `user`/`admin` can ever be stored.',
      code: [{ language: 'python', filename: 'app/models.py', code: `class Role(str, enum.Enum):
    user = "user"
    admin = "admin"

class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    username: Mapped[str] = mapped_column(String(50), unique=True, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    hashed_password: Mapped[str] = mapped_column(String(255))
    role: Mapped[Role] = mapped_column(Enum(Role), default=Role.user)
    is_active: Mapped[bool] = mapped_column(default=True)` }],
    },
    {
      id: 'hashing',
      title: '5. Hash passwords with Argon2 (app/security.py)',
      body: 'A **hash** is a one-way fingerprint: easy to compute from the password, practically impossible to reverse. Argon2 is *deliberately slow and memory-hungry*, so an attacker who steals the database cannot try billions of guesses per second.\n\nEach hash contains its algorithm, parameters and a random **salt**, so two users with the same password get different hashes. This is what PostgreSQL really stored:',
      code: [{ language: 'python', filename: 'app/security.py', code: `password_hash = PasswordHash.recommended()   # Argon2id

def hash_password(password: str) -> str:
    return password_hash.hash(password)

def verify_password(plain: str, hashed: str) -> bool:
    return password_hash.verify(plain, hashed)` }],
      output: ` id | username | role  |               hash_prefix
----+----------+-------+------------------------------------------
  2 | root     | admin | $argon2id$v=19$m=65536,t=3,p=4$4nMP5Ypkr
  1 | alice    | admin | $argon2id$v=19$m=65536,t=3,p=4$d/sGvYLn5`,
    },
    {
      id: 'jwt',
      title: '6. Create and verify JWTs (app/security.py)',
      body: 'A **JWT** is three base64 parts joined by dots: `header.payload.signature`. The payload is **readable by anyone** (it is only encoded, not encrypted) — so never put secrets in it. The signature proves the server created it and nobody changed it.\n\nOur payload:\n- `sub` — the user id (as a string; PyJWT requires that)\n- `type` — `access` or `refresh`, so one can\'t be used as the other\n- `iat` / `exp` — issued-at and expiry (PyJWT rejects expired tokens automatically)\n- `jti` — a unique id, useful if you later add a token deny-list\n\nThis is the real decoded payload of an access token from the running app:',
      code: [{ language: 'python', filename: 'app/security.py', code: `def create_token(subject: str, token_type: TokenType, expires_delta: timedelta) -> str:
    now = datetime.now(timezone.utc)
    payload = {"sub": subject, "type": token_type, "iat": now,
               "exp": now + expires_delta, "jti": uuid4().hex}
    return jwt.encode(payload, settings.secret_key, algorithm=settings.algorithm)

def decode_token(token: str, expected_type: TokenType) -> int:
    payload = jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
    if payload.get("type") != expected_type:
        raise jwt.InvalidTokenError(f"Expected a {expected_type} token")
    return int(payload["sub"])` }],
      output: '{"sub":"1","type":"access","iat":1796500826,"exp":1796501726,"jti":"85ba444103e349b49661185ac399fb14"}',
    },
    {
      id: 'dependencies',
      title: '7. Protect routes with dependencies (app/dependencies.py)',
      body: '`OAuth2PasswordBearer(tokenUrl="/auth/token")` does two things: it reads `Authorization: Bearer <token>` from the request (401 "Not authenticated" if missing) and tells Swagger UI where to log in.\n\n`get_current_user` decodes the token and loads the user. `require_admin` **depends on** `get_current_user` and adds a role check. Dependencies chain — the admin check gets authentication for free.\n\n> 401 = not authenticated (no/invalid token). 403 = authenticated but not allowed.',
      code: [{ language: 'python', filename: 'app/dependencies.py', code: `oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/token")

def get_current_user(token: Annotated[str, Depends(oauth2_scheme)], db: DbSession) -> User:
    try:
        user_id = decode_token(token, expected_type="access")
    except jwt.InvalidTokenError:
        raise credentials_exception          # 401
    user = db.get(User, user_id)
    ...
CurrentUser = Annotated[User, Depends(get_current_user)]

def require_admin(user: CurrentUser) -> User:
    if user.role != Role.admin:
        raise HTTPException(status_code=403, detail="Admin privileges required")
    return user
AdminUser = Annotated[User, Depends(require_admin)]` }],
    },
    {
      id: 'auth-routes',
      title: '8. Register, login and refresh (app/routers/auth.py)',
      body: '- **register** checks for an existing username/email (409 Conflict), hashes the password and saves the user.\n- **login** uses `OAuth2PasswordRequestForm`, which reads `username` and `password` from **form data** (not JSON). Unknown user and wrong password get the *same* 401 message so attackers cannot probe which accounts exist.\n- **refresh** accepts a refresh token in a JSON body and returns a new pair. Access tokens stay short-lived (stolen ones expire quickly) while users stay logged in.',
      code: [
        { language: 'python', filename: 'app/routers/auth.py', code: `@router.post("/token", response_model=Token)
def login(form: Annotated[OAuth2PasswordRequestForm, Depends()], db: DbSession):
    user = db.scalar(select(User).where(User.username == form.username))
    password_ok = verify_password(form.password, user.hashed_password if user else DUMMY_HASH)
    if user is None or not password_ok:
        raise HTTPException(status_code=401, detail="Incorrect username or password",
                            headers={"WWW-Authenticate": "Bearer"})
    return create_token_pair(user.id)` },
        { language: 'bash', code: 'curl -X POST http://localhost:8000/auth/token -d "username=alice&password=s3cret-pass"' },
      ],
      output: '{"access_token":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxIiwidHlwZSI6ImFjY2VzcyIsImlhdCI6MTc5NjUwMDgyNiwiZXhwIjoxNzk2NTAxNzI2LCJqdGkiOiI4NWJhNDQ0MTAzZTM0OWI0OTY2MTE4NWFjMzk5ZmIxNCJ9.Z3-Tf6oyMFIEICdQjmI4avYci2rdj2t9gHR3s8LJiZk","refresh_token":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxIiwidHlwZSI6InJlZnJlc2giLCJpYXQiOjE3OTY1MDA4MjYsImV4cCI6MTc5NzEwNTYyNiwianRpIjoiOGNhNzQ2MDQ0YjhkNDgyOGE4NGY2NTc2YWVjMWRlZmEifQ.rZb6XpBRF_bG6yE0rGKyayoo0zIQfHwzv9kDfqvrWg8","token_type":"bearer"}',
    },
    {
      id: 'user-routes',
      title: '9. Protected and admin-only routes (app/routers/users.py)',
      body: 'Protecting a route is now one parameter. `user: CurrentUser` → login required. `_: AdminUser` → admin required (the underscore means "I only need the check, not the value").\n\nThere is intentionally **no public endpoint that creates admins**. The first admin is created from the command line with `python -m app.create_admin`.',
      code: [
        { language: 'python', filename: 'app/routers/users.py', code: `@router.get("/users/me", response_model=UserRead)
def read_me(user: CurrentUser):
    return user

@router.get("/admin/users", response_model=list[UserRead])
def list_users(_: AdminUser, db: DbSession):
    return db.scalars(select(User).order_by(User.id)).all()` },
        { language: 'bash', code: 'curl http://localhost:8000/admin/users -H "Authorization: Bearer <alice access token>"' },
      ],
      output: `{"detail":"Admin privileges required"}
(HTTP 403)`,
    },
    {
      id: 'postgres',
      title: '10. Run on PostgreSQL with Docker Compose',
      body: 'Compose starts two containers. Inside the Compose network the API reaches the database at host **`db`** (the service name), not `localhost`. The `healthcheck` + `depends_on: condition: service_healthy` makes the API wait until Postgres is ready.\n\nThis was run for real; the output shows the API container starting and the `users` table Postgres created:',
      code: [
        { language: 'yaml', filename: 'docker-compose.yml', code: composeYml },
        { language: 'bash', code: `export SECRET_KEY=$(python -c "import secrets; print(secrets.token_hex(32))")
docker compose up --build -d
docker compose exec api python -m app.create_admin root root@example.com admin-pass-123
docker compose exec db psql -U auth -d auth -c '\\d users'` },
      ],
      output: `root is now an admin
                                           Table "public.users"
     Column      |            Type             | Collation | Nullable |              Default
-----------------+-----------------------------+-----------+----------+-----------------------------------
 id              | integer                     |           | not null | nextval('users_id_seq'::regclass)
 username        | character varying(50)       |           | not null |
 email           | character varying(255)      |           | not null |
 hashed_password | character varying(255)      |           | not null |
 role            | role                        |           | not null |
 is_active       | boolean                     |           | not null |
 created_at      | timestamp without time zone |           | not null |
Indexes:
    "users_pkey" PRIMARY KEY, btree (id)
    "ix_users_email" UNIQUE, btree (email)
    "ix_users_username" UNIQUE, btree (username)`,
    },
    {
      id: 'tests',
      title: '11. Test the whole flow (tests/)',
      body: '`conftest.py` sets `DATABASE_URL=sqlite://` and a test `SECRET_KEY` **before** importing the app, so the settings pick them up. Fixtures `register`, `login` and `admin_token` keep each test to a few lines.\n\nNote the login fixture uses `data=` (form data), not `json=`. The expired-token test creates a token with a *negative* lifetime instead of waiting 15 minutes.',
      code: [
        { language: 'python', filename: 'tests/test_auth.py', code: `def test_expired_token_401(client, register):
    user = register()
    expired = create_token(str(user["id"]), "access", timedelta(minutes=-1))
    assert client.get("/users/me", headers=auth_header(expired)).status_code == 401` },
        { language: 'bash', code: 'pytest -v' },
      ],
      output: `tests/test_auth.py::test_password_hashing PASSED                         [  6%]
tests/test_auth.py::test_register PASSED                                 [ 12%]
tests/test_auth.py::test_register_duplicate_returns_409 PASSED           [ 18%]
tests/test_auth.py::test_register_validation PASSED                      [ 25%]
tests/test_auth.py::test_login_returns_tokens PASSED                     [ 31%]
tests/test_auth.py::test_login_wrong_password_401 PASSED                 [ 37%]
tests/test_auth.py::test_login_unknown_user_401 PASSED                   [ 43%]
tests/test_auth.py::test_me_requires_token PASSED                        [ 50%]
tests/test_auth.py::test_me_with_token PASSED                            [ 56%]
tests/test_auth.py::test_garbage_token_401 PASSED                        [ 62%]
tests/test_auth.py::test_expired_token_401 PASSED                        [ 68%]
tests/test_auth.py::test_refresh_token_cannot_be_used_as_access_token PASSED [ 75%]
tests/test_auth.py::test_refresh_flow PASSED                             [ 81%]
tests/test_auth.py::test_refresh_with_access_token_rejected PASSED       [ 87%]
tests/test_auth.py::test_normal_user_forbidden_from_admin_endpoint PASSED [ 93%]
tests/test_auth.py::test_admin_can_list_and_promote PASSED               [100%]
============================== 16 passed in 2.25s ==============================`,
    },
  ],
  files: [
    { path: 'app/main.py', language: 'python', code: mainPy, explanation: 'Creates the app (title from settings), creates tables in the lifespan, includes the auth and users routers, and exposes `/health`.' },
    { path: 'app/config.py', language: 'python', code: configPy, explanation: 'A `pydantic-settings` class: each field can be overridden by an environment variable of the same name or a line in `.env`. `get_settings()` is cached so the environment is read once.' },
    { path: 'app/database.py', language: 'python', code: databasePy, explanation: 'Builds the engine from `DATABASE_URL` with the right options for SQLite (thread check off, StaticPool for in-memory) or PostgreSQL (`pool_pre_ping`).' },
    { path: 'app/models.py', language: 'python', code: modelsPy, explanation: 'The `User` table with unique username/email, a hashed password, a `Role` enum column and an `is_active` flag.' },
    { path: 'app/schemas.py', language: 'python', code: schemasPy, explanation: 'Input validation (username pattern, `EmailStr`, password length) and output shapes. `UserRead` has no password field, so the hash can never leak in a response.' },
    { path: 'app/security.py', language: 'python', code: securityPy, explanation: 'Pure security helpers with no FastAPI imports: Argon2 hashing via pwdlib, a dummy hash for timing-safe logins, and JWT creation/decoding with a `type` claim that separates access from refresh tokens.' },
    { path: 'app/dependencies.py', language: 'python', code: dependenciesPy, explanation: 'The heart of authorization: `oauth2_scheme` extracts the bearer token, `get_current_user` turns it into a `User` (or 401/403), `require_admin` adds the role check. `Annotated` aliases (`DbSession`, `CurrentUser`, `AdminUser`) make routes one-liners.' },
    { path: 'app/routers/auth.py', language: 'python', code: authRouterPy, explanation: 'Register (409 on duplicates), login with `OAuth2PasswordRequestForm` (same 401 for unknown user and wrong password), and refresh.' },
    { path: 'app/routers/users.py', language: 'python', code: usersRouterPy, explanation: 'The protected `/users/me` endpoint and two admin-only endpoints (list users, change a user\'s role).' },
    { path: 'app/create_admin.py', language: 'python', code: createAdminPy, explanation: 'A small command-line script to bootstrap the first admin account, because exposing "make me an admin" over HTTP would be a security hole.' },
    { path: 'tests/conftest.py', language: 'python', code: conftestPy, explanation: 'Sets test environment variables before importing the app, recreates tables per test, and provides `register`, `login` and `admin_token` helper fixtures.' },
    { path: 'tests/test_auth.py', language: 'python', code: testAuthPy, explanation: '16 tests: hashing, registration (success, 409, 422), login (success, wrong password, unknown user), token problems (missing, garbage, expired, wrong type), refresh, and 403 vs 200 on admin routes.' },
    { path: '.env.example', language: 'bash', code: envExample, explanation: 'A template of every setting. Copy it to `.env` (which is gitignored) and fill in real values.' },
    { path: 'requirements.txt', language: 'text', code: requirementsTxt, explanation: 'Dependencies, including the psycopg 3 PostgreSQL driver.' },
    { path: 'Dockerfile', language: 'dockerfile', code: dockerfile, explanation: 'Slim Python image, dependencies installed in their own cached layer, served with `fastapi run`.' },
    { path: 'docker-compose.yml', language: 'yaml', code: composeYml, explanation: 'Runs PostgreSQL 17 (with a named volume so data survives restarts, and a healthcheck) plus the API, wired together through `DATABASE_URL` pointing at host `db`.' },
  ],
  endpoints: [
    {
      method: 'POST',
      path: '/auth/register',
      description: 'Create an account. 201 on success, 409 if username/email is taken, 422 on invalid input.',
      request: '{"username": "alice", "email": "alice@example.com", "password": "s3cret-pass"}',
      response: `201 Created
{"id":1,"username":"alice","email":"alice@example.com","role":"user","is_active":true,"created_at":"2026-12-05T20:00:26.011350"}`,
    },
    {
      method: 'POST',
      path: '/auth/register',
      description: 'Validation errors are reported for every bad field at once.',
      request: '{"username": "al", "email": "not-an-email", "password": "short"}',
      response: `422 Unprocessable Content
{"detail":[{"type":"string_too_short","loc":["body","username"],"msg":"String should have at least 3 characters","input":"al","ctx":{"min_length":3}},{"type":"value_error","loc":["body","email"],"msg":"value is not a valid email address: An email address must have an @-sign.","input":"not-an-email","ctx":{"reason":"An email address must have an @-sign."}},{"type":"string_too_short","loc":["body","password"],"msg":"String should have at least 8 characters","input":"short","ctx":{"min_length":8}}]}`,
    },
    {
      method: 'POST',
      path: '/auth/token',
      description: 'Log in (form data: `username`, `password`). Returns an access and a refresh token, or 401.',
      request: 'Content-Type: application/x-www-form-urlencoded\n\nusername=alice&password=s3cret-pass',
      response: `200 OK
{"access_token":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxIiwidHlwZSI6ImFjY2VzcyIsImlhdCI6MTc5NjUwMDgyNiwiZXhwIjoxNzk2NTAxNzI2LCJqdGkiOiI4NWJhNDQ0MTAzZTM0OWI0OTY2MTE4NWFjMzk5ZmIxNCJ9.Z3-Tf6oyMFIEICdQjmI4avYci2rdj2t9gHR3s8LJiZk","refresh_token":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxIiwidHlwZSI6InJlZnJlc2giLCJpYXQiOjE3OTY1MDA4MjYsImV4cCI6MTc5NzEwNTYyNiwianRpIjoiOGNhNzQ2MDQ0YjhkNDgyOGE4NGY2NTc2YWVjMWRlZmEifQ.rZb6XpBRF_bG6yE0rGKyayoo0zIQfHwzv9kDfqvrWg8","token_type":"bearer"}

Wrong password → 401 Unauthorized
www-authenticate: Bearer
{"detail":"Incorrect username or password"}`,
    },
    {
      method: 'POST',
      path: '/auth/refresh',
      description: 'Exchange a refresh token for a new access + refresh pair. Sending an access token here → 401.',
      request: '{"refresh_token": "eyJhbGciOiJIUzI1NiIs..."}',
      response: `200 OK
{"access_token":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxIiwidHlwZSI6ImFjY2VzcyIsImlhdCI6MTc5NjUwMDgyNiwiZXhwIjoxNzk2NTAxNzI2LCJqdGkiOiIzMmRkNjg2NzBjY2M0MjdhOGJjNzRjZjI4MDUyYTEyNyJ9.bMSEN-PAjtRECxWWFR_tRsUWAJtYZnK1ZNqGaqQy2yw","refresh_token":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxIiwidHlwZSI6InJlZnJlc2giLCJpYXQiOjE3OTY1MDA4MjYsImV4cCI6MTc5NzEwNTYyNiwianRpIjoiN2FhODcwNzk5YjU3NDc5OWJjMDhkOTc2NGU4N2VhOTgifQ.mr4zxFYCrkyCJZkhQmdWsufa6QjvRuipKWPW84Tdcuw","token_type":"bearer"}`,
    },
    {
      method: 'GET',
      path: '/users/me',
      description: 'The logged-in user\'s profile.',
      auth: true,
      request: 'Authorization: Bearer <access token>',
      response: `200 OK
{"id":1,"username":"alice","email":"alice@example.com","role":"user","is_active":true,"created_at":"2026-12-05T19:59:54.682932"}

No header → 401 {"detail":"Not authenticated"}
Refresh token / bad / expired token → 401 {"detail":"Could not validate credentials"}`,
    },
    {
      method: 'GET',
      path: '/admin/users',
      description: 'Admin only: list all users. A normal user gets 403.',
      auth: true,
      request: 'Authorization: Bearer <admin access token>',
      response: `200 OK
[{"id":1,"username":"alice","email":"alice@example.com","role":"user","is_active":true,"created_at":"2026-12-05T19:59:54.682932"},{"id":2,"username":"root","email":"root@example.com","role":"admin","is_active":true,"created_at":"2026-12-05T19:59:56.855792"}]

As a normal user → 403 {"detail":"Admin privileges required"}`,
    },
    {
      method: 'PATCH',
      path: '/admin/users/{user_id}/role',
      description: 'Admin only: change a user\'s role.',
      auth: true,
      request: '{"role": "admin"}',
      response: `200 OK
{"id":1,"username":"alice","email":"alice@example.com","role":"admin","is_active":true,"created_at":"2026-12-05T19:59:54.682932"}`,
    },
    {
      method: 'GET',
      path: '/health',
      description: 'Liveness check for Docker / your hosting platform.',
      response: '{"status":"ok"}',
    },
  ],
  testing: `\`\`\`bash
pytest -q
\`\`\`

Real output:

\`\`\`text
................                                                         [100%]
16 passed in 1.94s
\`\`\`

The tests run on an **in-memory SQLite** database (\`DATABASE_URL=sqlite://\` set in \`conftest.py\` before the app is imported), so you need no PostgreSQL to run them. The same requests were also executed by hand against the Docker Compose stack on **PostgreSQL 17** — the outputs in the Endpoints tab come from that run.

**The full flow that is tested:**
1. Hashing: an Argon2id hash starts with \`$argon2id$\` and verifies only the right password.
2. Register → 201; duplicate → 409; invalid username/email/password → 422 listing all three fields.
3. Login with form data → two tokens; wrong password or unknown user → 401 with \`WWW-Authenticate: Bearer\`.
4. \`/users/me\` → 401 without a token, 401 with garbage, 401 when expired, 401 with a *refresh* token, 200 with a valid access token.
5. Refresh → new working access token; an access token sent to \`/auth/refresh\` → 401.
6. \`/admin/users\` → 403 for a normal user; 200 for an admin, who can also promote users.

> Tip: argon2 is slow on purpose, which is why this suite takes ~2 s rather than 0.2 s. That is the cost of security, and it is fine.`,
  commonErrors: [
    {
      mistake: '422 `"loc": ["body", "username"], "msg": "Field required"` when logging in',
      why: '`OAuth2PasswordRequestForm` reads **form data**. Sending JSON (`json=` in requests/TestClient, or `-H "Content-Type: application/json"` in curl) leaves the form empty.',
      fix: 'Send form data: `client.post("/auth/token", data={...})`, `curl -d "username=alice&password=..."`. Also make sure `python-multipart` is installed (it comes with `fastapi[standard]`).',
    },
    {
      mistake: '`ModuleNotFoundError: No module named \'psycopg2\'` (or `\'psycopg\'`)',
      why: 'The URL has no explicit driver (`postgresql://...`), so SQLAlchemy picks its default: psycopg2 on SQLAlchemy 2.0, psycopg 3 on 2.1+. If that particular driver is not installed, the engine cannot be created.',
      fix: 'Be explicit: `postgresql+psycopg://...` and `pip install "psycopg[binary]"`. Many platforms hand out `postgres://` URLs — rewrite the prefix.',
    },
    {
      mistake: '`psycopg.OperationalError: connection failed: connection to server at "127.0.0.1", port 5432 failed: Connection refused`',
      why: 'PostgreSQL is not running — or the API runs *inside* Docker and uses `localhost`, which inside a container means the container itself.',
      fix: 'Start the database (`docker compose up db`). From your machine use `localhost:5432`; from another container use the service name: `@db:5432`.',
    },
    {
      mistake: 'Every request with a token returns 401 after restarting the server',
      why: 'The secret key changed (e.g. you generate a random one at startup, or different workers/instances have different keys). Old tokens\' signatures no longer match.',
      fix: 'Set one fixed `SECRET_KEY` through the environment for all instances. Rotating it deliberately logs everyone out.',
    },
    {
      mistake: '`jwt.exceptions.InvalidSubjectError: Subject must be a string`',
      why: 'Recent PyJWT versions validate the `sub` claim and require a string, but the code put an integer user id in it.',
      fix: 'Encode `"sub": str(user.id)` and convert back with `int(payload["sub"])` (as `security.py` does).',
    },
    {
      mistake: 'Getting 401 where you expected 403 (or the other way round)',
      why: 'They mean different things. 401 = the server does not know who you are (missing/invalid token). 403 = it knows, but your role is not allowed.',
      fix: 'Raise 401 from authentication (`get_current_user`) and 403 from authorization checks (`require_admin`).',
    },
    {
      mistake: 'Swagger\'s Authorize button says "Auth error" / 404',
      why: '`tokenUrl` in `OAuth2PasswordBearer` does not match the real login route (e.g. `"token"` vs `"/auth/token"`).',
      fix: 'Make `tokenUrl` exactly the path of your login endpoint: `OAuth2PasswordBearer(tokenUrl="/auth/token")`.',
    },
  ],
  deployment: `### Docker Compose (API + PostgreSQL)

\`\`\`bash
export SECRET_KEY=$(python -c "import secrets; print(secrets.token_hex(32))")
docker compose up --build -d
docker compose exec api python -m app.create_admin root root@example.com 'a-strong-password'
curl http://localhost:8000/health        # {"status":"ok"}
\`\`\`

### Render / Railway (managed PostgreSQL)

1. Create a managed **PostgreSQL** database on the platform and copy its connection URL.
2. Create a **Web Service** from your Git repository (Docker runtime, using this Dockerfile — or Python runtime with start command \`fastapi run app/main.py --port $PORT\`).
3. Set environment variables:
   - \`DATABASE_URL\` — the platform's URL, **changed to start with \`postgresql+psycopg://\`** (platforms usually give \`postgres://\` or \`postgresql://\`).
   - \`SECRET_KEY\` — a long random string (store it as a secret, never in Git).
4. Deploy, then run the admin script once via the platform's shell: \`python -m app.create_admin ...\`.

> Check current pricing and free-tier limits — free databases on some platforms expire after a set period.

### Production checklist
- Always serve over **HTTPS** — tokens and passwords travel in every request.
- Use **Alembic** migrations instead of \`create_all\` once real data exists.
- Add rate limiting on \`/auth/token\` to slow down password guessing (see the Production-Ready Backend project).
- Consider storing refresh-token \`jti\`s to allow logout/revocation.`,
  sourcePath: 'examples/projects/auth-system',
  scopeNote:
    'Fully implemented and tested: registration, Argon2 hashing, OAuth2 password login, JWT access + refresh tokens, protected and admin-only routes, pydantic-settings configuration. Verified against PostgreSQL 17 via Docker Compose. Not implemented (described only): refresh-token revocation/rotation tracking (the `jti` claim is in place for it), email verification, password reset, and rate limiting on login.',
};

export default project;
