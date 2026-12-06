import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: 'registration-endpoint',
    moduleId: 'm10',
    groupId: 'm10-building',
    title: 'The Registration Endpoint',
    summary: 'POST /register validates input, rejects duplicates, hashes the password and stores the user — returning a public schema without the hash.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 18,
    prerequisites: ['password-hashing', 'fastapi-crud-api', 'pydantic-field'],
    related: ['login-endpoint', 'session-management', 'response-model', 'complete-auth-example'],
    keywords: ['register', 'signup', 'create user', 'UserCreate', 'UserPublic', 'duplicate username', 'IntegrityError', 'EmailStr'],
    learningObjectives: [
      'Design UserCreate (input) and UserPublic (output) schemas',
      'Hash the password before storing it',
      'Handle duplicate usernames cleanly',
    ],
    what:
      'A **registration endpoint** (`POST /register` or `POST /users`) creates a new account. It receives a username/email and password, validates them, stores a **hash** of the password together with the user record, and returns the new user — never the password or its hash.',
    why:
      'This is where passwords enter your system, so mistakes here (storing plain text, echoing the hash back, allowing duplicates, accepting `"role": "admin"` from the client) become permanent security problems.',
    how:
      '1. Pydantic validates the body with `UserCreate` (length rules, email format…). Bad input → 422.\n2. Check whether the username/email already exists → 400 or 409.\n3. `hashed = password_hash.hash(data.password)`.\n4. Create `User(username=..., hashed_password=hashed)` — server decides `role="user"` and `is_active=True`.\n5. `add` → `commit` → `refresh` → return through `response_model=UserPublic` (201 Created).',
    when:
      'Self-service signup. For internal tools, admins might create users instead (same logic behind an admin-only route).',
    where:
      'In `routers/auth.py` or `routers/users.py`; the hashing helper lives in `core/security.py`.',
    analogy:
      'Opening a bank account: the clerk checks your documents, makes sure you do not already have an account, and locks your PIN in a sealed envelope nobody can read — then hands you a card showing only your name and number.',
    explanation: [
      {
        heading: 'Never let the client choose privileged fields',
        body: '`UserCreate` contains only `username` and `password` (and maybe `email`, `full_name`). No `role`, `is_admin`, `is_active` or `id`. If the schema accepted them, anyone could register as an admin (*mass assignment* vulnerability).',
      },
      {
        heading: 'Duplicates: check AND constrain',
        body: 'The `SELECT` check gives a friendly message; the `UNIQUE` constraint on `username` is what really prevents duplicates when two requests race. Catch `IntegrityError` → rollback → 400/409 as a safety net.',
      },
      {
        heading: 'Common extras in production',
        body: '- Validate emails with `EmailStr` (`pip install "pydantic[email]"`).\n- Send an email verification link (a short-lived signed token) and keep `is_active=False` / `email_verified=False` until clicked.\n- Rate-limit signups and add CAPTCHA against bots.\n- Check passwords against breached-password lists.',
      },
    ],
    examples: [
      {
        id: 'register-endpoint-code',
        title: 'Schemas and the /register route',
        language: 'python',
        filename: 'main.py (excerpt)',
        description: 'Excerpt from the complete auth app (see "Complete Auth System"); `User`, `DbSession` and `password_hash` are defined there.',
        code: `class UserCreate(BaseModel):
    username: str = Field(min_length=3, max_length=50)
    password: str = Field(min_length=8)


class UserPublic(BaseModel):  # never includes the password hash
    model_config = ConfigDict(from_attributes=True)
    id: int
    username: str
    role: str


@app.post("/register", response_model=UserPublic, status_code=status.HTTP_201_CREATED)
def register(data: UserCreate, db: DbSession):
    if db.scalars(select(User).where(User.username == data.username)).first():
        raise HTTPException(status_code=400, detail="Username already registered")
    user = User(username=data.username, hashed_password=password_hash.hash(data.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return user`,
        lineByLine: [
          { lines: '1-3', text: 'Input schema with validation rules. Only fields a user may choose.' },
          { lines: '6-10', text: 'Output schema: id, username, role — no `hashed_password`.' },
          { lines: '13-14', text: 'A plain `def` endpoint: hashing is CPU-heavy, so FastAPI runs it in the thread pool.' },
          { lines: '15-16', text: 'Friendly duplicate check (the UNIQUE constraint is the real guarantee).' },
          { lines: '17', text: 'Hash the password; the role defaults to "user" in the model.' },
          { lines: '18-21', text: 'Save, reload and return — filtered through UserPublic.' },
        ],
        executionSteps: [
          'POST /register arrives with JSON `{"username": "asha", "password": "s3cure-pass"}`.',
          'Pydantic validates it against UserCreate (lengths) — failures return 422 immediately.',
          'get_db injects a session; the route checks for an existing username.',
          'The password is hashed with Argon2 (~100–200 ms) and the User row is inserted and committed.',
          'The ORM object is serialised through UserPublic and returned with 201.',
        ],
        request: 'POST /register {"username": "asha", "password": "s3cure-pass"}\nPOST /register {"username": "asha", "password": "s3cure-pass"}\nPOST /register {"username": "bo", "password": "123"}',
        output: `POST /register asha
  -> 201 {"id":2,"username":"asha","role":"user"}
POST /register asha (again)
  -> 400 {"detail":"Username already registered"}
POST /register short password
  -> 422 {"detail":[{"type":"string_too_short","loc":["body","username"],"msg":"String should have at least 3 characters","input":"bo","ctx":{"min_length":3}},{"type":"string_too_short","loc":["body","password"],"msg":"String should have at least 8 characters","input":"123","ctx":{"min_length":8}}]}`,
        outputNote: 'Real responses from the complete auth app via TestClient (id 2 because an admin with id 1 is seeded at startup).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Returning the ORM user without a response model.',
        why: '`hashed_password` is sent to the client.',
        fix: 'Always `response_model=UserPublic`.',
      },
      {
        mistake: 'Accepting `role` or `is_admin` in the signup body.',
        why: 'Anyone can make themselves an admin.',
        fix: 'Server-controlled fields are set in code, never from input.',
      },
      {
        mistake: 'Hashing inside an `async def` endpoint.',
        why: 'Blocks the event loop for every signup.',
        fix: 'Use `def` or `run_in_threadpool`.',
      },
    ],
    bestPractices: [
      'Separate input and output schemas.',
      'UNIQUE constraint + friendly pre-check + IntegrityError handling.',
      'Verify email addresses before granting full access.',
      'Rate-limit the endpoint.',
    ],
    realWorld:
      'A SaaS signup endpoint creates the user with `is_active=False`, emails a verification link containing a 24-hour signed token, and activates the account when `/verify?token=...` is called.',
    quiz: [
      {
        question: 'Which field must never appear in UserPublic?',
        options: ['id', 'username', 'hashed_password', 'role'],
        answer: 2,
        explanation: 'Hashes must never leave the server.',
      },
      {
        question: 'Why not accept "role" in UserCreate?',
        options: ['It is too long', 'Clients could grant themselves admin rights', 'Pydantic cannot validate it', 'SQLite does not support it'],
        answer: 1,
        explanation: 'This is the mass-assignment vulnerability.',
      },
      {
        question: 'What status code fits a successful registration?',
        options: ['200', '201', '204', '302'],
        answer: 1,
        explanation: '201 Created — a new resource was created.',
      },
    ],
  },
  {
    id: 'login-endpoint',
    moduleId: 'm10',
    groupId: 'm10-building',
    title: 'The Login Endpoint',
    summary: 'POST /token reads the OAuth2 form, verifies the password against the stored hash and returns a signed access token — or a generic 401.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['oauth2-password-bearer', 'password-hashing', 'access-tokens'],
    related: ['registration-endpoint', 'refresh-tokens', 'current-user-dependency', 'rate-limiting'],
    keywords: ['login', 'token endpoint', 'authenticate_user', 'OAuth2PasswordRequestForm', 'timing attack', 'user enumeration', '401'],
    learningObjectives: [
      'Implement authenticate_user with constant-ish timing',
      'Return a token on success and a generic 401 on failure',
      'Understand user enumeration and timing attacks',
    ],
    what:
      'The **login endpoint** exchanges credentials for a token. In FastAPI\'s OAuth2 password flow it is `POST /token` (the `tokenUrl`), receives `username` and `password` as form data via `OAuth2PasswordRequestForm`, and returns `{"access_token": ..., "token_type": "bearer"}`.',
    why:
      'It is the only place the password is checked, and the main target of attackers (password guessing, credential stuffing, account enumeration). It must be correct, uniform in its responses, and resistant to brute force.',
    how:
      '1. Parse the form (`form.username`, `form.password`).\n2. `authenticate_user`: load the user by username; if missing, still run a verify against a dummy hash (so the response time is similar); else `password_hash.verify(...)`.\n3. Failure → **401** `"Incorrect username or password"` with `WWW-Authenticate: Bearer` — the same message whether the user exists or not.\n4. Success → `create_access_token(user.username, user.role)` → return the token (and a refresh token if you use them).\n5. Optionally `verify_and_update` to upgrade old hashes, and check `is_active`.',
    when:
      'Every app using username/password login. With an external identity provider, the provider hosts login instead and you only verify its tokens.',
    where:
      'In `routers/auth.py`, with `tokenUrl` pointing at it so Swagger\'s Authorize dialog works.',
    analogy:
      'A ticket office: show ID and pay (credentials) once, receive a ticket (token). The clerk says the same "sorry, can\'t help" whether your name is unknown or your payment failed.',
    explanation: [
      {
        heading: 'User enumeration',
        body: 'Messages like "user not found" vs "wrong password" let attackers discover which usernames/emails exist, then target them. Use one generic message and the same status code.',
      },
      {
        heading: 'Timing attacks',
        body: 'If unknown users return instantly but known users take 150 ms (hash verification), attackers can still enumerate by measuring time. Verifying against a dummy hash for unknown users equalises the timing — the FastAPI docs do the same.',
      },
      {
        heading: 'Brute-force protection',
        body: 'Add rate limiting per IP and per account (e.g. 5 attempts/minute), temporary lockouts or growing delays, and alerting on spikes. Offer multi-factor authentication for sensitive accounts.',
      },
    ],
    examples: [
      {
        id: 'login-endpoint-code',
        title: 'authenticate_user, create_access_token and POST /token',
        language: 'python',
        filename: 'main.py (excerpt)',
        code: `password_hash = PasswordHash.recommended()
DUMMY_HASH = password_hash.hash("dummy-password-for-timing")


def create_access_token(subject: str, role: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    return jwt.encode({"sub": subject, "role": role, "exp": expire}, SECRET_KEY, algorithm=ALGORITHM)


def authenticate_user(db: Session, username: str, password: str) -> User | None:
    user = db.scalars(select(User).where(User.username == username)).first()
    if user is None:
        password_hash.verify(password, DUMMY_HASH)  # keep timing similar
        return None
    if not password_hash.verify(password, user.hashed_password):
        return None
    return user


@app.post("/token", response_model=Token)
def login(form: Annotated[OAuth2PasswordRequestForm, Depends()], db: DbSession):
    user = authenticate_user(db, form.username, form.password)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return Token(access_token=create_access_token(user.username, user.role), token_type="bearer")`,
        lineByLine: [
          { lines: '2', text: 'A real hash of a throw-away string, computed once at startup, used to equalise timing.' },
          { lines: '5-7', text: 'Sign a JWT with subject, role and a 15-minute expiry.' },
          { lines: '10-17', text: 'Return the user only if it exists AND the password verifies. Unknown users still pay the cost of one verify.' },
          { lines: '20-21', text: 'Form-based login as required by OAuth2 (and Swagger\'s Authorize button).' },
          { lines: '23-28', text: 'One generic 401 for every failure.' },
          { lines: '29', text: 'Success: the OAuth2-standard token response.' },
        ],
        executionSteps: [
          'Client POSTs form data `username=asha&password=s3cure-pass` to /token.',
          'OAuth2PasswordRequestForm parses the fields; get_db injects a session.',
          'authenticate_user loads the row and verifies the Argon2 hash.',
          'On success a JWT with sub/role/exp is signed and returned; on failure a 401 with WWW-Authenticate: Bearer.',
        ],
        request: 'POST /token  (form) username=asha&password=nope\nPOST /token  (form) username=asha&password=s3cure-pass',
        output: `POST /token wrong password
  -> 401 {"detail":"Incorrect username or password"}
POST /token (form data)
  -> 200 {"access_token":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJhc2hhIiwicm9sZSI6InVzZXIiLCJleHAiOjE3OTY1MzI5Nzd9.Gn0jkPSIea27EbZoa64IZMHGupuQBhTf_IpZHozoEm8","token_type":"bearer"}`,
        outputNote: 'Real responses (TestClient). The token differs on every run because `exp` depends on the current time.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Different messages for "no such user" and "wrong password".',
        why: 'Lets attackers enumerate accounts.',
        fix: 'One generic message and status.',
      },
      {
        mistake: 'Accepting JSON on the token endpoint while using OAuth2PasswordBearer.',
        why: 'Swagger\'s Authorize dialog and OAuth2 clients send form data.',
        fix: 'Use `OAuth2PasswordRequestForm` (you can add a separate JSON login if your frontend needs it).',
      },
      {
        mistake: 'No rate limiting on login.',
        why: 'Unlimited password guessing.',
        fix: 'Rate-limit by IP and account; consider lockouts and MFA.',
      },
    ],
    bestPractices: [
      'Generic error messages; equalised timing.',
      'Check `is_active` before issuing tokens.',
      'Log failed attempts (without passwords) and alert on spikes.',
      'Upgrade outdated hashes on successful login.',
    ],
    realWorld:
      'After a credential-stuffing wave, a retailer added per-account rate limits on `/token` and a 2FA step for logins from new devices; fraudulent logins dropped to near zero.',
    quiz: [
      {
        question: 'Why verify against a dummy hash when the user does not exist?',
        options: ['To create the user', 'To make response time similar and prevent enumeration by timing', 'To warm the cache', 'It is required by OAuth2'],
        answer: 1,
        explanation: 'Otherwise unknown usernames respond noticeably faster.',
      },
      {
        question: 'What should a failed login return?',
        options: ['404 "User not found"', '401 with a generic message', '500', '200 with an empty token'],
        answer: 1,
        explanation: '401 Unauthorized with the same message for every failure.',
      },
      {
        question: 'What does the login endpoint return on success?',
        options: ['The user\'s password hash', '{"access_token": ..., "token_type": "bearer"}', 'A redirect', 'The user list'],
        answer: 1,
        explanation: 'The standard OAuth2 token response.',
      },
    ],
  },
  {
    id: 'current-user-dependency',
    moduleId: 'm10',
    groupId: 'm10-building',
    title: 'The get_current_user Dependency',
    summary: 'One dependency turns the Bearer token into a User object (or a 401) — every protected route simply declares it.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['oauth2-password-bearer', 'token-verification', 'depends', 'database-dependency'],
    related: ['protected-routes', 'role-based-access-control', 'testing-with-dependency-overrides'],
    keywords: ['get_current_user', 'CurrentUser', 'Annotated', 'Depends', 'credentials_exception', 'is_active', 'sub-dependency'],
    learningObjectives: [
      'Write get_current_user: extract → verify → load → check active',
      'Create a CurrentUser Annotated alias',
      'Chain further dependencies (active user, roles) on top of it',
    ],
    what:
      '`get_current_user` is a dependency that **depends on** `oauth2_scheme` (to get the token string) and `get_db` (to load the user). It verifies the JWT, reads `sub`, loads that user from the database, checks the account is active, and returns the `User` — or raises **401**. Routes use it with `user: CurrentUser`.',
    why:
      'Authentication logic written once, in one place, tested once. Every protected route becomes a one-parameter change, and authorization dependencies (roles, scopes) can build on top of it. In tests you can override it to act as any user.',
    how:
      '1. FastAPI resolves `oauth2_scheme` → token string (or 401 "Not authenticated" if missing).\n2. `jwt.decode(...)` → payload; any `InvalidTokenError` → 401 "Could not validate credentials".\n3. Read `sub`; missing → 401.\n4. Query the user; missing or inactive → 401.\n5. Return the user. FastAPI caches it for the rest of the request, so several dependencies requesting it do not repeat the work.',
    when:
      'In every app with user authentication.',
    where:
      '`app/api/deps.py` (common name) together with `DbSession` and `CurrentUser` aliases.',
    analogy:
      'A building\'s security desk: every visitor passes the same desk, which checks the badge and prints a visitor pass with your name. Each office just looks at the pass.',
    explanation: [
      {
        heading: 'Chaining dependencies',
        body: '```python\ndef get_current_active_superuser(user: CurrentUser) -> User:\n    if not user.is_superuser:\n        raise HTTPException(403, "Not enough privileges")\n    return user\n```\nEach layer adds one check. Authentication failures are 401, authorization failures are 403.',
      },
      {
        heading: 'Testing',
        body: '`app.dependency_overrides[get_current_user] = lambda: User(id=1, username="test", role="admin")` lets tests call protected routes without creating tokens.',
      },
      {
        heading: 'sync or async?',
        body: 'With a sync `Session`, write `def get_current_user`; with `AsyncSession`, write `async def` and `await` the query. JWT decoding itself is fast and fine in either.',
      },
    ],
    examples: [
      {
        id: 'get-current-user-code',
        title: 'get_current_user and the CurrentUser alias',
        language: 'python',
        filename: 'main.py (excerpt)',
        code: `def get_current_user(token: Annotated[str, Depends(oauth2_scheme)], db: DbSession) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username = payload.get("sub")
        if username is None:
            raise credentials_exception
    except InvalidTokenError:
        raise credentials_exception
    user = db.scalars(select(User).where(User.username == username)).first()
    if user is None or not user.is_active:
        raise credentials_exception
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


@app.get("/users/me", response_model=UserPublic)
def read_me(user: CurrentUser):
    return user`,
        lineByLine: [
          { lines: '1', text: 'Two sub-dependencies: the token string from the Authorization header and a DB session.' },
          { lines: '2-6', text: 'One reusable 401 error with the standard `WWW-Authenticate: Bearer` header.' },
          { lines: '7-13', text: 'Verify signature, algorithm and expiry; read the subject. Any problem → 401.' },
          { lines: '14-16', text: 'The user must still exist and be active (deleted/banned users lose access immediately).' },
          { lines: '20', text: 'The alias: any parameter typed `CurrentUser` is authenticated automatically.' },
          { lines: '23-25', text: 'A protected route in two lines.' },
        ],
        executionSteps: [
          'GET /users/me arrives with `Authorization: Bearer <jwt>`.',
          'oauth2_scheme extracts the token; get_db opens a session.',
          'get_current_user decodes and verifies the JWT, then loads the user by `sub`.',
          'read_me receives the User and returns it through UserPublic.',
        ],
        output: `GET /users/me (no token)
  -> 401 {"detail":"Not authenticated"}
GET /users/me (bad token)
  -> 401 {"detail":"Could not validate credentials"}
GET /users/me (asha)
  -> 200 {"id":2,"username":"asha","role":"user"}`,
        outputNote: 'Real responses (TestClient). "Not authenticated" comes from OAuth2PasswordBearer (no header); "Could not validate credentials" from our dependency (bad token).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Decoding the token separately in every route.',
        why: 'Duplicated, inconsistent security code — one route will eventually forget a check.',
        fix: 'One `get_current_user` dependency.',
      },
      {
        mistake: 'Trusting the token without loading the user.',
        why: 'Deleted or deactivated accounts keep working until tokens expire.',
        fix: 'Load the user and check `is_active`.',
      },
      {
        mistake: 'Raising 403 for an invalid token.',
        why: 'Clients will not re-authenticate.',
        fix: 'Invalid/missing token → 401; insufficient rights → 403.',
      },
    ],
    bestPractices: [
      'Define `CurrentUser` once and reuse it.',
      'Keep the error message generic.',
      'Build role/scope checks as further dependencies on top of it.',
    ],
    realWorld:
      'The full-stack FastAPI template defines `CurrentUser = Annotated[User, Depends(get_current_user)]` in `deps.py`; over 30 routes use it, and `get_current_active_superuser` builds on it for admin routes.',
    quiz: [
      {
        question: 'What does get_current_user depend on in the example?',
        options: ['Nothing', 'oauth2_scheme and get_db', 'Only the request body', 'A global variable'],
        answer: 1,
        explanation: 'It needs the token string and a database session.',
      },
      {
        question: 'Why check is_active after verifying the token?',
        options: ['For speed', 'So deactivated users lose access immediately', 'JWT requires it', 'To refresh the token'],
        answer: 1,
        explanation: 'A valid signature does not mean the account is still allowed.',
      },
      {
        question: 'How do you protect a route with it?',
        options: ['Add a decorator @protected', 'Declare a parameter `user: CurrentUser`', 'Set app.secure = True', 'Call it at the end of the function'],
        answer: 1,
        explanation: 'Declaring the dependency makes FastAPI run it before the route.',
      },
    ],
  },
  {
    id: 'protected-routes',
    moduleId: 'm10',
    groupId: 'm10-building',
    title: 'Protected Routes (and Ownership Checks)',
    summary: 'Protect a single route, a route that does not need the user, or a whole router — and always check that the resource belongs to the caller.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 18,
    prerequisites: ['current-user-dependency', 'apirouter'],
    related: ['role-based-access-control', 'admin-authentication', 'authn-vs-authz'],
    keywords: ['protected route', 'dependencies=[Depends()]', 'router dependencies', 'ownership', 'IDOR', 'private endpoint'],
    learningObjectives: [
      'Use the three ways to attach an auth dependency',
      'Add an ownership check to prevent IDOR',
      'Decide between 403 and 404 for other users\' resources',
    ],
    what:
      'A **protected route** only runs for authenticated (and authorised) callers. In FastAPI you protect routes by adding the auth dependency:\n\n1. As a parameter — `user: CurrentUser` — when you need the user object.\n2. In the decorator — `@app.post("/ping", dependencies=[Depends(get_current_user)])` — when you only need the check.\n3. On a router — `APIRouter(dependencies=[Depends(get_current_user)])` — to protect every route in it.',
    why:
      'Being explicit per route is flexible; router-level dependencies make it impossible to forget protection on a new route in that group. And authentication alone is not enough — you must also confirm the resource belongs to the caller.',
    how:
      '1. FastAPI runs all dependencies (decorator, router, parameters) before the route body.\n2. If any raises `HTTPException`, the route never runs.\n3. Inside the route, filter by owner: `if note.owner_id != user.id: raise 404` — or better, query with the owner in the `WHERE` clause: `select(Note).where(Note.id == note_id, Note.owner_id == user.id)`.',
    when:
      'Every endpoint that returns or changes non-public data.',
    where:
      'Typical layout: public routers (`/auth`, `/health`, `/docs`), user routers protected at router level (`/me/...`), admin routers protected with an admin dependency.',
    analogy:
      'A gym: the front door scans your card (authentication), but your locker key only opens your locker (ownership).',
    explanation: [
      {
        heading: '403 or 404 for someone else\'s resource?',
        body: '- **404** hides that the resource exists (GitHub does this for private repos) — good default for user-owned data.\n- **403** is clearer when the existence is not secret (e.g. "you cannot edit this public post").',
      },
      {
        heading: 'Filter in the query',
        body: '`select(Order).where(Order.owner_id == user.id)` for lists, and include the owner in single lookups too. It is impossible to forget the check later, and it is efficient.',
      },
    ],
    examples: [
      {
        id: 'protected-routes-three-ways',
        title: 'Three ways to protect routes, plus an ownership check',
        language: 'python',
        filename: 'protect.py',
        code: `from typing import Annotated

from fastapi import APIRouter, Depends, FastAPI, Header, HTTPException, status
from fastapi.testclient import TestClient
from pydantic import BaseModel


class User(BaseModel):
    id: int
    username: str


TOKENS = {"t-asha": User(id=1, username="asha"), "t-ben": User(id=2, username="ben")}
NOTES = {10: {"owner_id": 1, "text": "asha's secret"}, 11: {"owner_id": 2, "text": "ben's note"}}


# DEMO ONLY: stands in for the real JWT-based get_current_user
def get_current_user(authorization: Annotated[str | None, Header()] = None) -> User:
    user = TOKENS.get((authorization or "").removeprefix("Bearer "))
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not authenticated",
                            headers={"WWW-Authenticate": "Bearer"})
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]
app = FastAPI()


@app.get("/public")
def public():
    return {"msg": "anyone can see this"}


# 1) protect one route and USE the user
@app.get("/notes/{note_id}")
def read_note(note_id: int, user: CurrentUser):
    note = NOTES.get(note_id)
    if note is None or note["owner_id"] != user.id:  # ownership check
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Note not found")
    return note


# 2) protect a route when you DON'T need the user object
@app.post("/ping", dependencies=[Depends(get_current_user)])
def ping():
    return {"pong": True}


# 3) protect EVERY route of a router
private = APIRouter(prefix="/me", dependencies=[Depends(get_current_user)])


@private.get("/settings")
def settings():
    return {"theme": "dark"}


app.include_router(private)

c = TestClient(app)
asha = {"Authorization": "Bearer t-asha"}
print("GET /public        ->", c.get("/public").status_code)
print("GET /notes/10 anon ->", c.get("/notes/10").status_code)
print("GET /notes/10 asha ->", c.get("/notes/10", headers=asha).json())
print("GET /notes/11 asha ->", c.get("/notes/11", headers=asha).status_code, "(ben's note hidden)")
print("POST /ping anon    ->", c.post("/ping").status_code)
print("POST /ping asha    ->", c.post("/ping", headers=asha).json())
print("GET /me/settings   ->", c.get("/me/settings").status_code, c.get("/me/settings", headers=asha).json())`,
        lineByLine: [
          { lines: '17-23', text: 'A simplified token lookup so the example is self-contained. In real apps use the JWT-based get_current_user.' },
          { lines: '34-40', text: 'Parameter style: the route gets the user and checks ownership; other users\' notes look like 404.' },
          { lines: '44-46', text: 'Decorator style: authentication enforced, no unused parameter.' },
          { lines: '50-55', text: 'Router style: every route under /me is protected automatically.' },
        ],
        run: 'python protect.py',
        output: `GET /public        -> 200
GET /notes/10 anon -> 401
GET /notes/10 asha -> {'owner_id': 1, 'text': "asha's secret"}
GET /notes/11 asha -> 404 (ben's note hidden)
POST /ping anon    -> 401
POST /ping asha    -> {'pong': True}
GET /me/settings   -> 401 {'theme': 'dark'}`,
        outputNote: 'Real output (FastAPI 0.165). The last line prints the anonymous status (401) and then the authenticated JSON.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Protecting the route but returning any id the client asks for.',
        why: 'IDOR: users read each other\'s data by changing ids.',
        fix: 'Filter by owner in every query.',
      },
      {
        mistake: 'Adding a new route to a public router and forgetting the dependency.',
        why: 'Sensitive data becomes public.',
        fix: 'Group private routes in routers with router-level dependencies; test 401s.',
      },
    ],
    bestPractices: [
      'Deny by default: private routers, explicit public ones.',
      'Ownership filters in queries.',
      'Automated tests that call every private route without a token and expect 401.',
    ],
    realWorld:
      'A health app\'s `/records/{id}` endpoint once only checked authentication; a researcher found they could read other patients\' records by changing the id. The fix was `WHERE id = :id AND patient_id = :current_user_id` everywhere.',
    quiz: [
      {
        question: 'How do you protect all routes in an APIRouter?',
        options: ['Add CurrentUser to each route', 'APIRouter(dependencies=[Depends(get_current_user)])', 'app.protect(router)', 'It is impossible'],
        answer: 1,
        explanation: 'Router-level dependencies run for every route of the router.',
      },
      {
        question: 'Asha requests Ben\'s note. Best response for private user data?',
        options: ['200 with the note', '404 Not Found', '500', '301'],
        answer: 1,
        explanation: '404 avoids revealing that the note exists.',
      },
      {
        question: 'When is `dependencies=[Depends(...)]` in the decorator preferred over a parameter?',
        options: ['When you need the user object', 'When you only need the check, not the value', 'Never', 'Only for GET'],
        answer: 1,
        explanation: 'It runs the check without adding an unused parameter.',
      },
    ],
  },
  {
    id: 'complete-auth-example',
    moduleId: 'm10',
    groupId: 'm10-building',
    title: 'Complete Auth System: Register → Login → /users/me → Admin',
    summary: 'One verified FastAPI app with SQLite, Argon2 hashing, OAuth2 password flow, JWTs, a current-user dependency and an admin-only route.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 40,
    prerequisites: ['registration-endpoint', 'login-endpoint', 'current-user-dependency'],
    related: ['role-based-access-control', 'refresh-tokens', 'fastapi-crud-api', 'security-best-practices'],
    keywords: ['full auth example', 'jwt auth fastapi', 'register login', 'users/me', 'admin route', 'pwdlib', 'PyJWT', 'SQLAlchemy'],
    learningObjectives: [
      'Assemble every auth piece into one working application',
      'Trace a request through login and a protected route',
      'Verify all success and failure paths with TestClient',
    ],
    what:
      'A single-file application that puts the module together:\n\n- **SQLite + SQLAlchemy** `users` table with `hashed_password`, `role`, `is_active`.\n- `POST /register` — create a user (Argon2 hash).\n- `POST /token` — OAuth2 password login → JWT access token (15 min).\n- `GET /users/me` — protected by `get_current_user`.\n- `GET /admin/users` — protected by `require_role("admin")`.\n- An admin account seeded at startup for the demo.',
    why:
      'Seeing the complete flow — and running it — removes the mystery. Every later project in this course (and most real FastAPI backends) uses this exact skeleton, usually split across `models.py`, `schemas.py`, `security.py`, `deps.py` and routers.',
    how:
      '**User → Login → Credentials validation → Password verification → JWT creation → Token returned → Protected request → Token verification → Authorized response**\n\n1. Register: validate → hash → store.\n2. Login: form → load user → verify hash → sign JWT → return token.\n3. Protected request: Bearer header → `oauth2_scheme` → `get_current_user` verifies the JWT and loads the user → route runs.\n4. Admin request: additionally `require_role("admin")` → 403 for normal users.',
    when:
      'As the starting point for first-party apps with username/password login.',
    whenNot:
      'For production you would also add: settings from env vars, Alembic, refresh tokens, rate limiting, email verification, HTTPS. When you need social/enterprise login, use an identity provider.',
    where:
      'The FastAPI documentation\'s "OAuth2 with Password (and hashing), Bearer with JWT tokens" chapter follows the same design; the full-stack template expands it.',
    explanation: [
      {
        heading: 'What to change before production',
        body: '- `SECRET_KEY` from an environment variable (generate with `openssl rand -hex 32`).\n- PostgreSQL + Alembic instead of SQLite + `create_all`.\n- Seed the first admin with a CLI/script, not hard-coded in the app.\n- Add refresh tokens, rate limiting on `/token`, and HTTPS.\n- Split into modules (Module 7).',
      },
      {
        heading: 'Why plain def endpoints?',
        body: 'Password hashing is CPU-bound and the session is synchronous. `def` endpoints run in FastAPI\'s thread pool, so they do not block the event loop.',
      },
    ],
    visual: {
      type: 'custom',
      title: 'JWT authentication end to end',
      caption: 'Follow a login and a protected request through the app.',
      component: 'jwt-auth',
    },
    examples: [
      {
        id: 'complete-auth-main',
        title: 'main.py — the complete application',
        language: 'python',
        filename: 'main.py',
        code: `from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from typing import Annotated

import jwt
from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from jwt.exceptions import InvalidTokenError
from pwdlib import PasswordHash
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import String, create_engine, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, sessionmaker

# ---------------- settings (load from env vars in real apps) ----------------
SECRET_KEY = "f8ef586fc6f4833f3e3227e6faaf0a79362a1090db0f30ab961bb346cbf29c62"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 15

# ---------------- database ----------------
engine = create_engine("sqlite:///./auth.db", connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine, autoflush=False)


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    username: Mapped[str] = mapped_column(String(50), unique=True, index=True)
    hashed_password: Mapped[str] = mapped_column(String(255))
    role: Mapped[str] = mapped_column(String(20), default="user")
    is_active: Mapped[bool] = mapped_column(default=True)


def get_db():
    with SessionLocal() as db:
        yield db


DbSession = Annotated[Session, Depends(get_db)]

# ---------------- schemas ----------------
class UserCreate(BaseModel):
    username: str = Field(min_length=3, max_length=50)
    password: str = Field(min_length=8)


class UserPublic(BaseModel):  # never includes the password hash
    model_config = ConfigDict(from_attributes=True)
    id: int
    username: str
    role: str


class Token(BaseModel):
    access_token: str
    token_type: str


# ---------------- security helpers ----------------
password_hash = PasswordHash.recommended()
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")
# A real hash of a random string: used so unknown usernames take as long as wrong passwords
DUMMY_HASH = password_hash.hash("dummy-password-for-timing")


def create_access_token(subject: str, role: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    return jwt.encode({"sub": subject, "role": role, "exp": expire}, SECRET_KEY, algorithm=ALGORITHM)


def authenticate_user(db: Session, username: str, password: str) -> User | None:
    user = db.scalars(select(User).where(User.username == username)).first()
    if user is None:
        password_hash.verify(password, DUMMY_HASH)  # keep timing similar
        return None
    if not password_hash.verify(password, user.hashed_password):
        return None
    return user


def get_current_user(token: Annotated[str, Depends(oauth2_scheme)], db: DbSession) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username = payload.get("sub")
        if username is None:
            raise credentials_exception
    except InvalidTokenError:
        raise credentials_exception
    user = db.scalars(select(User).where(User.username == username)).first()
    if user is None or not user.is_active:
        raise credentials_exception
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def require_role(*allowed: str):
    def checker(user: CurrentUser) -> User:
        if user.role not in allowed:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not enough permissions")
        return user
    return checker


# ---------------- app ----------------
@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(engine)
    with SessionLocal() as db:  # seed one admin for the demo
        if not db.scalars(select(User).where(User.username == "admin")).first():
            db.add(User(username="admin", hashed_password=password_hash.hash("admin-pass-123"), role="admin"))
            db.commit()
    yield


app = FastAPI(lifespan=lifespan)


@app.post("/register", response_model=UserPublic, status_code=status.HTTP_201_CREATED)
def register(data: UserCreate, db: DbSession):
    if db.scalars(select(User).where(User.username == data.username)).first():
        raise HTTPException(status_code=400, detail="Username already registered")
    user = User(username=data.username, hashed_password=password_hash.hash(data.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@app.post("/token", response_model=Token)
def login(form: Annotated[OAuth2PasswordRequestForm, Depends()], db: DbSession):
    user = authenticate_user(db, form.username, form.password)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return Token(access_token=create_access_token(user.username, user.role), token_type="bearer")


@app.get("/users/me", response_model=UserPublic)
def read_me(user: CurrentUser):
    return user


@app.get("/admin/users", response_model=list[UserPublic])
def list_all_users(db: DbSession, admin: Annotated[User, Depends(require_role("admin"))]):
    return db.scalars(select(User).order_by(User.id)).all()`,
        lineByLine: [
          { lines: '15-17', text: 'Settings. In real apps load SECRET_KEY from the environment (pydantic-settings).' },
          { lines: '20-34', text: 'Database: engine, session factory and the User model with a unique username, password hash, role and active flag.' },
          { lines: '37-42', text: 'Per-request session dependency and its alias.' },
          { lines: '45-59', text: 'Schemas: input (UserCreate), output without the hash (UserPublic), token response (Token).' },
          { lines: '63-66', text: 'Security helpers: Argon2 hasher, OAuth2 bearer scheme pointing at /token, and a dummy hash for timing-safe logins.' },
          { lines: '69-71', text: 'Create a signed JWT with sub, role and exp.' },
          { lines: '74-81', text: 'Authenticate username + password (same timing for unknown users).' },
          { lines: '84-100', text: 'get_current_user: verify token → load user → check active → or 401.' },
          { lines: '106-111', text: 'A dependency factory: require_role("admin") returns a checker that raises 403 for other roles.' },
          { lines: '115-122', text: 'Lifespan: create tables and seed a demo admin account.' },
          { lines: '128-136', text: 'POST /register.' },
          { lines: '139-148', text: 'POST /token (login).' },
          { lines: '151-153', text: 'GET /users/me — any authenticated user.' },
          { lines: '156-158', text: 'GET /admin/users — admins only.' },
        ],
        executionSteps: [
          'Startup (lifespan): tables are created and the admin user is seeded.',
          'POST /register: UserCreate validated → password hashed with Argon2 → row inserted → UserPublic returned (201).',
          'POST /token: form parsed → user loaded → hash verified → JWT {sub, role, exp} signed → token returned.',
          'GET /users/me with Bearer token: oauth2_scheme extracts it → get_current_user verifies signature/expiry, loads the user → route returns it.',
          'GET /admin/users as a normal user: get_current_user succeeds, require_role("admin") raises 403.',
          'GET /admin/users as admin: both dependencies pass → list of users returned.',
        ],
        run: 'pip install fastapi "pwdlib[argon2]" pyjwt sqlalchemy python-multipart\nfastapi dev main.py   # then open http://127.0.0.1:8000/docs and click Authorize',
      },
      {
        id: 'complete-auth-run',
        title: 'run.py — exercising every path with TestClient',
        language: 'python',
        filename: 'run.py',
        code: `from fastapi.testclient import TestClient
from main import app


def show(label, r):
    print(f"{label}\\n  -> {r.status_code} {r.text}")


with TestClient(app) as c:
    show("POST /register asha", c.post("/register", json={"username": "asha", "password": "s3cure-pass"}))
    show("POST /register asha (again)", c.post("/register", json={"username": "asha", "password": "s3cure-pass"}))
    show("POST /register short password", c.post("/register", json={"username": "bo", "password": "123"}))
    show("POST /token wrong password", c.post("/token", data={"username": "asha", "password": "nope"}))
    r = c.post("/token", data={"username": "asha", "password": "s3cure-pass"})
    show("POST /token (form data)", r)
    asha = {"Authorization": f"Bearer {r.json()['access_token']}"}
    show("GET /users/me (no token)", c.get("/users/me"))
    show("GET /users/me (bad token)", c.get("/users/me", headers={"Authorization": "Bearer abc.def.ghi"}))
    show("GET /users/me (asha)", c.get("/users/me", headers=asha))
    show("GET /admin/users (asha)", c.get("/admin/users", headers=asha))
    r = c.post("/token", data={"username": "admin", "password": "admin-pass-123"})
    admin = {"Authorization": f"Bearer {r.json()['access_token']}"}
    show("GET /admin/users (admin)", c.get("/admin/users", headers=admin))
    print("WWW-Authenticate on 401:", c.get("/users/me").headers.get("www-authenticate"))`,
        lineByLine: [
          { lines: '5-6', text: 'Helper printing a label, status code and body.' },
          { lines: '9-13', text: 'Registration success, duplicate, validation error, and wrong-password login.' },
          { lines: '14-16', text: 'Successful login with form data; build the Authorization header.' },
          { lines: '17-20', text: 'Protected route without token, with a bad token, with a good token, and the admin route as a normal user.' },
          { lines: '21-24', text: 'Log in as the seeded admin and call the admin route.' },
        ],
        run: 'python run.py',
        output: `POST /register asha
  -> 201 {"id":2,"username":"asha","role":"user"}
POST /register asha (again)
  -> 400 {"detail":"Username already registered"}
POST /register short password
  -> 422 {"detail":[{"type":"string_too_short","loc":["body","username"],"msg":"String should have at least 3 characters","input":"bo","ctx":{"min_length":3}},{"type":"string_too_short","loc":["body","password"],"msg":"String should have at least 8 characters","input":"123","ctx":{"min_length":8}}]}
POST /token wrong password
  -> 401 {"detail":"Incorrect username or password"}
POST /token (form data)
  -> 200 {"access_token":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJhc2hhIiwicm9sZSI6InVzZXIiLCJleHAiOjE3OTY1MzI5Nzd9.Gn0jkPSIea27EbZoa64IZMHGupuQBhTf_IpZHozoEm8","token_type":"bearer"}
GET /users/me (no token)
  -> 401 {"detail":"Not authenticated"}
GET /users/me (bad token)
  -> 401 {"detail":"Could not validate credentials"}
GET /users/me (asha)
  -> 200 {"id":2,"username":"asha","role":"user"}
GET /admin/users (asha)
  -> 403 {"detail":"Not enough permissions"}
GET /admin/users (admin)
  -> 200 [{"id":1,"username":"admin","role":"admin"},{"id":2,"username":"asha","role":"user"}]
WWW-Authenticate on 401: Bearer`,
        outputNote: 'Real output (FastAPI 0.165, PyJWT 2.15, pwdlib 0.4, SQLAlchemy 2.1) on a fresh auth.db. The access token differs on every run because exp is based on the current time. Delete auth.db to run again from scratch.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Hard-coding SECRET_KEY in the source and committing it.',
        why: 'Anyone with the repo can forge admin tokens.',
        fix: 'Load it from the environment / a secret manager.',
      },
      {
        mistake: 'Forgetting `python-multipart`.',
        why: 'The /token form cannot be parsed and the app fails at startup.',
        fix: 'Install it (part of `fastapi[standard]`).',
      },
      {
        mistake: 'Testing only the happy path.',
        why: 'Broken 401/403 handling is the most dangerous kind of bug.',
        fix: 'Test missing token, bad token, wrong role, wrong password — as run.py does.',
      },
    ],
    bestPractices: [
      'Split into security.py / deps.py / routers as the app grows.',
      'Write automated tests for every auth path.',
      'Add refresh tokens, rate limiting and Alembic before production.',
    ],
    realWorld:
      'A startup\'s first FastAPI backend began as almost exactly this file. As it grew, they split it into modules, moved users to PostgreSQL with Alembic, added refresh tokens and Google login via OIDC — without changing the shape of `get_current_user` that 80 routes depended on.',
    quiz: [
      {
        question: 'In the app, which dependency produces the 403 on /admin/users for a normal user?',
        options: ['oauth2_scheme', 'get_current_user', 'require_role("admin")', 'get_db'],
        answer: 2,
        explanation: 'Authentication succeeds; the role check denies access.',
      },
      {
        question: 'Why does GET /users/me without a header say "Not authenticated" but with a bad token "Could not validate credentials"?',
        options: ['Random', 'The first comes from OAuth2PasswordBearer, the second from our get_current_user', 'Different endpoints', 'Different status codes'],
        answer: 1,
        explanation: 'The scheme rejects a missing header; our dependency rejects an invalid token.',
      },
      {
        question: 'What must change before deploying this example?',
        options: ['Nothing', 'Secret from env, real database + migrations, rate limiting, HTTPS', 'Remove hashing for speed', 'Use JSON login only'],
        answer: 1,
        explanation: 'The demo shortcuts are fine for learning, not for production.',
      },
    ],
    challenge: {
      title: 'Add a password-change endpoint',
      description: 'Add `POST /users/me/password` that accepts `{"current_password": ..., "new_password": ...}`. Verify the current password, hash and store the new one, and return 204. Wrong current password → 400.',
      hints: [
        'Protect it with `user: CurrentUser` and inject `db: DbSession`.',
        'Use `password_hash.verify(data.current_password, user.hashed_password)`.',
        'The user object came from the same session (dependency caching), so assigning and committing works.',
      ],
      solution: `class PasswordChange(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8)


@app.post("/users/me/password", status_code=status.HTTP_204_NO_CONTENT)
def change_password(data: PasswordChange, user: CurrentUser, db: DbSession):
    if not password_hash.verify(data.current_password, user.hashed_password):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    user.hashed_password = password_hash.hash(data.new_password)
    db.commit()`,
      solutionExplanation: 'get_current_user and the route share one cached DbSession per request, so the loaded user is attached to `db`; changing the attribute and committing updates the row. In production also revoke existing refresh tokens.',
    },
  },
];
