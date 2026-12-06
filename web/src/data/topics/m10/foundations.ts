import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: 'authn-vs-authz',
    moduleId: 'm10',
    groupId: 'm10-foundations',
    title: 'Authentication vs Authorization',
    summary: 'Authentication answers "who are you?"; authorization answers "what are you allowed to do?" — and they map to HTTP 401 and 403.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 12,
    prerequisites: ['http-status-codes', 'http-headers'],
    related: ['what-is-identity', 'role-based-access-control', 'current-user-dependency', 'protected-routes'],
    keywords: ['authentication', 'authorization', 'authn', 'authz', '401', '403', 'Unauthorized', 'Forbidden'],
    learningObjectives: [
      'Define authentication and authorization in plain words',
      'Return 401 vs 403 correctly',
      'See the order: authenticate first, then authorize',
    ],
    what:
      '**Authentication (AuthN)** proves *who* is making the request — with a password, a token, an API key, a fingerprint. **Authorization (AuthZ)** decides *what* that identity may do — read its own orders, edit grades, delete users. Authentication always comes first: you cannot decide permissions for someone you have not identified.',
    why:
      'Mixing the two up causes real security bugs: an API that checks "is the user logged in?" but not "is this *their* order?" lets any logged-in user read everyone\'s data. Keeping the two steps separate — and testing both — is the foundation of API security.',
    how:
      '1. A request arrives with credentials (e.g. `Authorization: Bearer <token>`).\n2. **AuthN**: the server verifies the credentials and loads the user. Missing/invalid → **401 Unauthorized** (confusingly named — it really means *unauthenticated*), with a `WWW-Authenticate` header.\n3. **AuthZ**: the server checks the user\'s role/permissions/ownership against the requested action. Not allowed → **403 Forbidden**.\n4. Both pass → the endpoint runs → 200.',
    when:
      'Every non-public endpoint needs authentication; almost every one of those also needs some authorization (at minimum: "you can only touch your own data").',
    where:
      'In FastAPI, authentication lives in a dependency like `get_current_user`; authorization lives in dependencies like `require_role("admin")` or in checks inside the endpoint (`if order.owner_id != user.id: raise 403`).',
    analogy:
      'At an airport, showing your passport is **authentication** (you are Asha). Your boarding pass decides **authorization** (you may board flight 123, not the cockpit, not business class).',
    explanation: [
      {
        heading: '401 vs 403 in one table',
        body: '- **401 Unauthorized** — "I don\'t know who you are." No token, expired token, bad signature, wrong password. Client should (re)authenticate.\n- **403 Forbidden** — "I know who you are, and the answer is no." Valid user, insufficient rights. Logging in again will not help.\n- Some APIs return **404** instead of 403 for other people\'s resources, to avoid revealing that they exist.',
      },
      {
        heading: 'Common authentication methods',
        body: '- Username + password (only at login; then a token).\n- **Bearer tokens** (JWT or opaque) in the `Authorization` header.\n- **Session cookies** (classic web apps).\n- **API keys** for machine clients.\n- External identity providers via **OAuth2 / OpenID Connect** ("Sign in with Google").',
      },
      {
        heading: 'Common authorization models',
        body: '- **Ownership** — users may only access their own records.\n- **RBAC** — role-based (admin, editor, viewer).\n- **Scopes / permissions** — fine-grained rights carried in a token (`items:write`).\n- **ABAC** — attribute-based rules ("managers in the same department during work hours").',
      },
    ],
    examples: [
      {
        id: 'authn-authz-plain-python',
        title: 'The two checks, in plain Python',
        language: 'python',
        filename: 'authnz.py',
        code: `TOKENS = {"tok-asha": {"user": "asha", "role": "student"},
          "tok-lee": {"user": "lee", "role": "teacher"}}


def authenticate(token: str | None) -> dict | None:
    """AuthN: WHO is calling? -> an identity, or None."""
    return TOKENS.get(token or "")


def authorize(identity: dict, action: str) -> bool:
    """AuthZ: MAY this identity do this action?"""
    allowed = {"student": {"view_grades"}, "teacher": {"view_grades", "edit_grades"}}
    return action in allowed[identity["role"]]


def handle(token: str | None, action: str) -> str:
    identity = authenticate(token)
    if identity is None:
        return "401 Unauthorized  (we don't know who you are)"
    if not authorize(identity, action):
        return f"403 Forbidden     ({identity['user']} may not {action})"
    return f"200 OK            ({identity['user']} did {action})"


print(handle(None, "view_grades"))
print(handle("tok-asha", "view_grades"))
print(handle("tok-asha", "edit_grades"))
print(handle("tok-lee", "edit_grades"))`,
        lineByLine: [
          { lines: '1-2', text: 'A fake token store. In real apps tokens are JWTs verified cryptographically.' },
          { lines: '5-7', text: 'Authentication: turn a credential into an identity (or None).' },
          { lines: '10-13', text: 'Authorization: compare the identity\'s role with what the action requires.' },
          { lines: '16-22', text: 'The order matters: first 401 if unknown, then 403 if not allowed, else success.' },
        ],
        run: 'python authnz.py',
        output: `401 Unauthorized  (we don't know who you are)
200 OK            (asha did view_grades)
403 Forbidden     (asha may not edit_grades)
200 OK            (lee did edit_grades)`,
        runnable: true,
      },
    ],
    commonMistakes: [
      {
        mistake: 'Returning 401 when a logged-in user lacks permission.',
        why: 'Clients think the token is bad and try to log in again in a loop.',
        fix: 'Use 403 for "authenticated but not allowed".',
      },
      {
        mistake: 'Only checking authentication on `/orders/{id}`.',
        why: 'Any logged-in user can read any order by changing the id (IDOR).',
        fix: 'Always check ownership/permissions for the specific resource.',
      },
    ],
    bestPractices: [
      'Authenticate in one reusable dependency; authorize close to the resource.',
      'Deny by default: an endpoint is private unless deliberately made public.',
      'Write tests for 401 and 403 paths, not only the happy path.',
    ],
    realWorld:
      'On GitHub, an expired token yields 401; a valid token without access to a private repository yields 404 (to hide the repo\'s existence); a valid token with read-only scope trying to push yields 403.',
    quiz: [
      {
        question: 'A request has no token. Which status code?',
        options: ['400', '401', '403', '404'],
        answer: 1,
        explanation: 'The caller is not authenticated → 401 Unauthorized.',
      },
      {
        question: 'A valid user tries to delete another user\'s post. Which status code?',
        options: ['401', '403', '200', '500'],
        answer: 1,
        explanation: 'Identity is known but the action is not permitted → 403 Forbidden.',
      },
      {
        question: 'Which comes first?',
        options: ['Authorization', 'Authentication', 'They run in parallel', 'Neither is needed'],
        answer: 1,
        explanation: 'You must know who the caller is before deciding what they may do.',
      },
    ],
  },
  {
    id: 'what-is-identity',
    moduleId: 'm10',
    groupId: 'm10-foundations',
    title: 'What Is Identity?',
    summary: 'An identity is the stable, unique description of who is acting — a user id plus attributes like username, email and roles.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 10,
    prerequisites: ['authn-vs-authz'],
    related: ['jwt', 'current-user-dependency', 'primary-keys'],
    keywords: ['identity', 'principal', 'subject', 'sub claim', 'user id', 'claims', 'identity provider'],
    learningObjectives: [
      'Define identity, principal and subject',
      'Explain why tokens should carry a stable id',
      'Know what identity providers are',
    ],
    what:
      'An **identity** is the answer to "who is this?" inside your system: a **unique, stable identifier** (usually the user\'s primary key, e.g. `42`) plus **attributes** (username, email, roles). In security texts the acting identity is called the **principal** or **subject** — which is why JWTs store it in a claim named `sub`. Identities are not only humans: a background service or partner integration can also be an identity (a *service account*).',
    why:
      'Every security decision, every audit log entry ("user 42 deleted order 7") and every per-user feature depends on reliably knowing the identity. Choosing a good identifier matters: usernames and emails change, ids do not.',
    how:
      '1. At registration, the system creates a user record → the identity\'s id is born.\n2. At login, credentials are verified → the server issues a token that names the identity (`sub`).\n3. On each request, the token is verified → the server looks up the full identity by `sub` (and checks it still exists and is active).\n4. Authorization rules use the identity\'s attributes.',
    when:
      'Whenever you design users, tokens or logs. Decide early what your identifier is and what attributes the token carries.',
    where:
      'The `users` table; the `sub` claim of JWTs; `request.state.user` / the `current_user` dependency; identity providers like Auth0, Keycloak, Cognito, Google, Microsoft Entra ID.',
    analogy:
      'Your national ID number is your identity in government systems: your name, address or hair colour can change, the number stays the same.',
    explanation: [
      {
        heading: 'Identity vs credential',
        body: '- **Identity** — who you are (user 42, "asha").\n- **Credential** — how you prove it (password, token, key, passkey). A single identity can have many credentials (two API keys, a password and a passkey). Credentials can be revoked or rotated without changing the identity.',
      },
      {
        heading: 'What to put in a token',
        body: 'Put the stable id in `sub` and only small, non-secret attributes you need often (role, tenant). Tokens are readable by anyone who holds them — never put passwords, card numbers or private data in them. Many APIs put the user id (as a string) in `sub`; FastAPI\'s tutorial uses the username for simplicity.',
      },
      {
        heading: 'Identity providers (IdP)',
        body: 'Instead of storing passwords yourself, you can delegate login to an **identity provider** using OpenID Connect (built on OAuth2). Your FastAPI app then only *verifies* tokens issued by the IdP. Great for "Sign in with Google" and enterprise single sign-on.',
      },
    ],
    examples: [
      {
        id: 'identity-from-claims',
        title: 'From token claims to a full identity',
        language: 'python',
        filename: 'identity.py',
        code: `from dataclasses import dataclass, field


@dataclass
class Identity:
    user_id: int  # stable, unique, never changes
    username: str  # human-friendly, may change
    email: str
    roles: list[str] = field(default_factory=list)


def who_is(token_claims: dict, users_by_id: dict[int, Identity]) -> Identity | None:
    # the token only says "sub": "<user_id>"; the server looks up the full identity
    return users_by_id.get(int(token_claims["sub"]))


users = {42: Identity(42, "asha", "asha@uni.edu", ["student"])}
claims = {"sub": "42", "exp": 1893456000}
me = who_is(claims, users)
print(me)
print("Authenticated as:", me.username, "| roles:", me.roles)
print("Unknown sub:", who_is({"sub": "7"}, users))`,
        lineByLine: [
          { lines: '4-9', text: 'An identity: a stable id plus attributes.' },
          { lines: '12-14', text: 'Tokens carry only the id (`sub`, a string by convention); the server resolves the rest from its database.' },
          { lines: '18-21', text: 'A known `sub` resolves to the full identity.' },
          { lines: '22', text: 'An unknown `sub` (e.g. deleted user) resolves to None → the server must reject the request with 401.' },
        ],
        run: 'python identity.py',
        output: `Identity(user_id=42, username='asha', email='asha@uni.edu', roles=['student'])
Authenticated as: asha | roles: ['student']
Unknown sub: None`,
        runnable: true,
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using the email as the identity key in tokens and foreign keys.',
        why: 'When the user changes their email, old tokens and references break or point to the wrong person.',
        fix: 'Use the immutable user id; keep email as an attribute.',
      },
      {
        mistake: 'Trusting attributes in the token forever (e.g. role).',
        why: 'If an admin is demoted, their old token still says "admin" until it expires.',
        fix: 'Keep access tokens short-lived, or re-load roles from the database on each request.',
      },
    ],
    bestPractices: [
      'Use an immutable id as the subject.',
      'Re-check that the user still exists and is active on every request.',
      'Consider an external identity provider for SSO and social login.',
    ],
    realWorld:
      'A SaaS app uses Auth0 as identity provider. Tokens carry `sub: "auth0|65f1..."`; the FastAPI backend maps that subject to its own `users` table row on first login and uses the local id everywhere else.',
    quiz: [
      {
        question: 'Which JWT claim conventionally holds the identity?',
        options: ['iss', 'sub', 'aud', 'exp'],
        answer: 1,
        explanation: '`sub` (subject) identifies the principal the token is about.',
      },
      {
        question: 'Which is the best stable identifier?',
        options: ['Email', 'Display name', 'Database user id', 'Phone number'],
        answer: 2,
        explanation: 'Ids never change; the others can.',
      },
      {
        question: 'A user has a password and two API keys. How many identities?',
        options: ['One', 'Two', 'Three', 'Zero'],
        answer: 0,
        explanation: 'One identity, three credentials.',
      },
    ],
  },
  {
    id: 'why-not-plain-passwords',
    moduleId: 'm10',
    groupId: 'm10-foundations',
    title: 'Why Passwords Must Never Be Stored Directly',
    summary: 'Databases leak. Plain-text or fast-hashed passwords are cracked in seconds and reused on other sites — store only slow, salted hashes.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 14,
    prerequisites: ['authn-vs-authz'],
    related: ['password-hashing', 'argon2-bcrypt', 'security-best-practices'],
    keywords: ['plaintext password', 'data breach', 'sha256', 'md5', 'rainbow table', 'salt', 'credential stuffing', 'encryption vs hashing'],
    learningObjectives: [
      'Explain why plain-text and encrypted passwords are unsafe',
      'Explain why fast hashes (MD5/SHA-256) are also unsafe',
      'Explain what a salt does',
    ],
    what:
      'Storing a password "directly" means keeping it as plain text (or in a form that can be turned back into plain text, like encryption) in your database. The safe alternative is a **password hash**: a one-way fingerprint computed with a deliberately **slow**, **salted** algorithm. At login you hash the attempt and compare — you never need the original password again.',
    why:
      'Databases get leaked: SQL injection, stolen backups, misconfigured cloud buckets, insiders. Users reuse passwords, so a leak of *your* plain-text passwords unlocks their email and bank too (**credential stuffing**). Even hashed passwords are cracked quickly if the hash is fast and unsalted.',
    how:
      '- **Plain text** → readable immediately by anyone with the data.\n- **Encryption** → reversible; whoever gets the key (often stored on the same server) gets all passwords.\n- **Fast hash (MD5, SHA-1, SHA-256)** → designed to be fast: a laptop computes millions per second, GPUs billions. Attackers simply hash a list of common passwords and look for matches.\n- **Unsalted** → identical passwords give identical hashes, so one crack reveals everyone with that password, and precomputed "rainbow tables" work.\n- **Slow + salted hash (Argon2, bcrypt)** → each guess costs ~100 ms and a unique random salt per user, so mass cracking becomes impractical.',
    when:
      'Always. There is no legitimate reason for a server to be able to read a user\'s password.',
    where:
      'The `hashed_password` column of every users table. If an app can email you your old password, it is storing it wrongly.',
    analogy:
      'A plain-text password is a house key hanging next to the door. A fast hash is a cheap lock any burglar picks in seconds. A slow salted hash is a vault where every guess takes time — and every house has a different vault design.',
    explanation: [
      {
        heading: 'Hashing vs encryption',
        body: '- **Encryption** is two-way: with the key you can decrypt. Good for data you must read again (e.g. an API token for a third-party service).\n- **Hashing** is one-way: you can only re-compute and compare. Exactly what passwords need.',
      },
      {
        heading: 'What a salt is',
        body: 'A **salt** is a random value generated per password and stored *with* the hash. `hash(salt + password)` means two users with the password "sunshine" get completely different hashes, and precomputed tables are useless. Modern libraries generate and store the salt automatically inside the hash string.',
      },
      {
        heading: 'Other rules that follow from this',
        body: '- Never log passwords (watch out for logging request bodies!).\n- Never return `hashed_password` from the API.\n- Never send passwords by email; use reset links with short-lived tokens.\n- Never put passwords in URLs.',
      },
    ],
    examples: [
      {
        id: 'fast-hash-cracking',
        title: 'Why fast, unsalted hashes fail',
        language: 'python',
        filename: 'fast_hash.py',
        code: `import hashlib
import time

# A leaked table of FAST, UNSALTED hashes (what NOT to do)
leaked = {"asha": hashlib.sha256(b"sunshine").hexdigest(),
          "ben": hashlib.sha256(b"sunshine").hexdigest()}
print("asha:", leaked["asha"][:20] + "...")
print("ben: ", leaked["ben"][:20] + "...  <- identical: same password revealed")

common = ["123456", "password", "qwerty", "sunshine", "letmein"]
start = time.perf_counter()
for guess in common * 200_000:  # one million guesses
    if hashlib.sha256(guess.encode()).hexdigest() == leaked["asha"]:
        cracked = guess
print(f"cracked '{cracked}' after 1,000,000 SHA-256 guesses in {time.perf_counter() - start:.2f}s")`,
        lineByLine: [
          { lines: '5-6', text: 'Two users with the same password, hashed with plain SHA-256 and no salt.' },
          { lines: '7-8', text: 'Identical hashes: anyone looking at the table knows they share a password.' },
          { lines: '10-14', text: 'A tiny "dictionary attack": hash common passwords and compare. One million guesses in under a second — on one CPU core in Python. GPUs do billions per second.' },
        ],
        run: 'python fast_hash.py',
        output: `asha: a941a4c4fd0c01cddef6...
ben:  a941a4c4fd0c01cddef6...  <- identical: same password revealed
cracked 'sunshine' after 1,000,000 SHA-256 guesses in 0.68s`,
        outputNote: 'Real output; the time depends on your machine.',
        runnable: true,
      },
    ],
    commonMistakes: [
      {
        mistake: 'Hashing passwords with `hashlib.sha256(password)`.',
        why: 'Fast and unsalted → cracked at enormous speed.',
        fix: 'Use a password hashing algorithm: Argon2id (pwdlib) or bcrypt.',
      },
      {
        mistake: 'Encrypting passwords "so we can show them to support staff".',
        why: 'Anyone with the key reads every password; support should never need them.',
        fix: 'Hash them; offer password reset instead.',
      },
      {
        mistake: 'Logging the login request body.',
        why: 'Plain-text passwords end up in log files and log services.',
        fix: 'Redact sensitive fields in logs.',
      },
    ],
    bestPractices: [
      'Store only slow, salted password hashes.',
      'Treat any leak of hashes as serious: force resets if the algorithm was weak.',
      'Encourage long passphrases and check against breached-password lists.',
    ],
    realWorld:
      'In the 2012 LinkedIn breach, about 6.5 million unsalted SHA-1 password hashes leaked and most were cracked within days; later the full set of ~117 million turned up for sale. Companies using bcrypt in similar breaches fared far better.',
    quiz: [
      {
        question: 'Why is SHA-256 a bad choice for passwords?',
        options: ['It is reversible', 'It is too fast, allowing billions of guesses', 'It produces long strings', 'It is not available in Python'],
        answer: 1,
        explanation: 'Password hashing must be slow; SHA-256 is designed to be fast.',
      },
      {
        question: 'What does a salt prevent?',
        options: ['Typos', 'Identical passwords having identical hashes and precomputed attacks', 'SQL injection', 'Slow logins'],
        answer: 1,
        explanation: 'A unique random salt per password makes every hash different.',
      },
      {
        question: 'Hashing vs encryption for passwords?',
        options: ['Encryption, so we can read them', 'Hashing, because it is one-way', 'Both are equally fine', 'Neither, plain text is fine'],
        answer: 1,
        explanation: 'The server only needs to compare, never to read the original.',
      },
    ],
  },
  {
    id: 'password-hashing',
    moduleId: 'm10',
    groupId: 'm10-foundations',
    title: 'Password Hashing with pwdlib',
    summary: 'Hash passwords on registration and verify them on login with pwdlib\'s PasswordHash.recommended() (Argon2id), as the current FastAPI docs do.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 18,
    prerequisites: ['why-not-plain-passwords'],
    related: ['argon2-bcrypt', 'registration-endpoint', 'login-endpoint'],
    keywords: ['pwdlib', 'PasswordHash', 'recommended', 'hash', 'verify', 'argon2id', 'passlib', 'hashed_password'],
    learningObjectives: [
      'Install pwdlib and create a PasswordHash',
      'Hash a password and read the parts of the hash string',
      'Verify a login attempt',
    ],
    what:
      '**Password hashing** turns a password into a one-way string that you store instead of the password. The FastAPI documentation uses **pwdlib**, a small modern library: `PasswordHash.recommended()` gives you Argon2id with safe settings, `.hash(password)` creates the hash (with a random salt), and `.verify(password, hash)` checks a login attempt.',
    why:
      'Writing crypto yourself is dangerous. A well-maintained library chooses a strong algorithm, generates salts, encodes all parameters into the hash string (so you can change settings later), and compares in constant time.',
    how:
      '1. `pip install "pwdlib[argon2]"`.\n2. Create one global `password_hash = PasswordHash.recommended()`.\n3. **Registration**: `user.hashed_password = password_hash.hash(plain_password)`.\n4. **Login**: `password_hash.verify(attempt, user.hashed_password)` → `True`/`False`.\n5. The stored string, e.g. `$argon2id$v=19$m=65536,t=3,p=4$<salt>$<hash>`, contains the algorithm, its version, its cost parameters (memory 64 MiB, 3 iterations, 4 lanes), the salt and the hash — everything needed to verify later.',
    when:
      'In every app that stores user passwords: at registration, password change, and login.',
    whenNot:
      'Not for API keys or tokens that must be compared at high volume — those are long random values, so a fast hash like SHA-256 (or HMAC) is fine for them. Slow password hashes are specifically for low-entropy, human-chosen secrets.',
    where:
      '`app/core/security.py` usually holds `password_hash`, `hash_password()` and `verify_password()` helpers used by the auth routes.',
    analogy:
      'Like a wax seal made from a secret recipe plus a unique random pattern for each letter: you can always check whether a new seal matches, but you can never recover the recipe from the seal.',
    explanation: [
      {
        heading: 'Reading an Argon2 hash string',
        body: '```text\n$argon2id$v=19$m=65536,t=3,p=4$Gza3X23u3c1hS0Axjq3hdA$bJfJvj6n...\n └ algo ┘ └ver┘ └── cost params ──┘ └──── salt ────┘ └ hash ┘\n```\nBecause everything is in the string, you can raise the cost later: new hashes use new parameters and old ones still verify.',
      },
      {
        heading: 'Why hashing the same password twice differs',
        body: 'Each call generates a new random salt, so `hash("abc") != hash("abc")`. That is why you must use `verify()` — never compare hashes with `==`.',
      },
      {
        heading: 'Hashing is slow on purpose — keep it off the event loop',
        body: 'An Argon2 hash takes ~100–200 ms of CPU. In an `async def` endpoint that would block other requests. Either make login/registration endpoints plain `def` (FastAPI runs them in a thread pool) or call hashing via `await run_in_threadpool(...)`.',
      },
    ],
    examples: [
      {
        id: 'pwdlib-hash-verify',
        title: 'Hash and verify with pwdlib',
        language: 'python',
        filename: 'hashing.py',
        code: `from pwdlib import PasswordHash

password_hash = PasswordHash.recommended()  # Argon2id with safe defaults

hashed = password_hash.hash("correct horse battery staple")
print("stored hash:", hashed)
print("length:", len(hashed))

print("right password:", password_hash.verify("correct horse battery staple", hashed))
print("wrong password:", password_hash.verify("password123", hashed))

# Hashing the same password twice gives DIFFERENT hashes (random salt)
print("same twice equal?", password_hash.hash("abc") == password_hash.hash("abc"))`,
        lineByLine: [
          { lines: '3', text: 'Create the hasher once and reuse it everywhere.' },
          { lines: '5', text: 'This is what you store in the `hashed_password` column.' },
          { lines: '9-10', text: '`verify()` re-hashes the attempt with the stored salt and parameters and compares safely.' },
          { lines: '13', text: 'Random salts make every hash unique, even for identical passwords.' },
        ],
        run: 'pip install "pwdlib[argon2]"\npython hashing.py',
        output: `stored hash: $argon2id$v=19$m=65536,t=3,p=4$Gza3X23u3c1hS0Axjq3hdA$bJfJvj6nBuMU02tBqwxf2EteQ23AOJx0OdchW/quamc
length: 97
right password: True
wrong password: False
same twice equal? False`,
        outputNote: 'Real output (pwdlib 0.4). Your hash will be different every run because of the random salt.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Comparing `password_hash.hash(attempt) == user.hashed_password`.',
        why: 'The new hash has a different salt, so it never matches.',
        fix: 'Use `password_hash.verify(attempt, user.hashed_password)`.',
      },
      {
        mistake: 'Hashing in an `async def` endpoint directly.',
        why: 'The CPU-heavy hash blocks the event loop for every concurrent request.',
        fix: 'Use a `def` endpoint or `run_in_threadpool`.',
      },
      {
        mistake: 'Copying old tutorials that use `passlib`.',
        why: 'passlib is unmaintained and breaks with newer Python/bcrypt versions.',
        fix: 'Use pwdlib (or the argon2-cffi / bcrypt packages directly).',
      },
    ],
    bestPractices: [
      'One shared `PasswordHash` instance in a security module.',
      'Store the full hash string in a column of at least 255 characters.',
      'Never return or log hashes.',
    ],
    realWorld:
      'The full-stack FastAPI template keeps `get_password_hash()` and `verify_password()` in `app/core/security.py`; the user CRUD calls them on signup, password change and login.',
    legacyNote:
      'Older FastAPI tutorials used `passlib.context.CryptContext(schemes=["bcrypt"])`. passlib is no longer maintained; the current FastAPI docs use `pwdlib` with Argon2 (`PasswordHash.recommended()`).',
    quiz: [
      {
        question: 'Which call checks a login attempt?',
        options: ['password_hash.hash(attempt)', 'password_hash.verify(attempt, stored_hash)', 'stored_hash == attempt', 'password_hash.decrypt(stored_hash)'],
        answer: 1,
        explanation: '`verify()` re-computes the hash with the stored salt/parameters and compares.',
      },
      {
        question: 'Why does hashing "abc" twice give two different strings?',
        options: ['A bug', 'A new random salt each time', 'The time is included', 'Argon2 is non-deterministic in verification'],
        answer: 1,
        explanation: 'Random salts make each hash unique; verify() still works for both.',
      },
      {
        question: 'Which algorithm does `PasswordHash.recommended()` use?',
        options: ['MD5', 'SHA-256', 'Argon2id', 'AES'],
        answer: 2,
        explanation: 'pwdlib recommends Argon2 (the argon2id variant).',
      },
    ],
  },
  {
    id: 'argon2-bcrypt',
    moduleId: 'm10',
    groupId: 'm10-foundations',
    title: 'Argon2 vs bcrypt (and Upgrading Old Hashes)',
    summary: 'Argon2id is the modern first choice, bcrypt the proven classic; pwdlib can verify both and transparently upgrade old hashes at login.',
    kind: 'decision',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['password-hashing'],
    related: ['login-endpoint', 'security-best-practices'],
    keywords: ['argon2', 'argon2id', 'bcrypt', 'scrypt', 'PBKDF2', 'work factor', 'verify_and_update', 'rehash', 'passlib'],
    learningObjectives: [
      'Compare Argon2id and bcrypt',
      'Configure pwdlib with several hashers',
      'Upgrade legacy hashes on login with verify_and_update',
    ],
    what:
      '**Argon2** won the Password Hashing Competition (2015); its **argon2id** variant is the OWASP-recommended default. It is *memory-hard*: each hash needs a configurable amount of RAM (e.g. 64 MiB), which makes GPU/ASIC cracking expensive. **bcrypt** (1999) is CPU-hard with a tunable *cost factor*; still secure and very widely deployed, but it only uses the first **72 bytes** of a password. Others: **scrypt** (memory-hard) and **PBKDF2** (accepted for FIPS compliance).',
    why:
      'You will meet both: new projects should use Argon2id, while existing databases often contain bcrypt hashes (from Django, Rails, older FastAPI tutorials). You need to verify the old ones and gradually move users to the new algorithm without forcing everyone to reset their password.',
    how:
      '1. Configure `PasswordHash((Argon2Hasher(), BcryptHasher()))` — the **first** hasher creates new hashes; all listed hashers can verify.\n2. At login call `valid, new_hash = password_hash.verify_and_update(password, stored_hash)`.\n3. If `valid` and `new_hash` is not `None`, the stored hash used an old algorithm or outdated parameters → save `new_hash`.\n4. Over time, every active user is migrated to Argon2id transparently.',
    when:
      'Argon2id for new systems; keep a bcrypt hasher only to verify legacy hashes during migration; PBKDF2 when compliance demands it.',
    whenNot:
      'Do not invent your own scheme (e.g. "SHA-256 ten thousand times + pepper"). Do not lower cost parameters to make login faster — 100–500 ms per login is acceptable.',
    where:
      'Any system migrating from Django/Rails/passlib-based apps, and any team tuning hashing cost as hardware gets faster.',
    analogy:
      'bcrypt is a heavy lock that takes strength to pick; Argon2 is a heavy lock that also needs a huge workbench (memory) — much harder to mass-produce lock-picking machines for.',
    explanation: [
      {
        heading: 'Quick comparison',
        body: '- **Argon2id** — memory-hard + CPU-hard, tunable memory/time/parallelism, no length limit. Recommended default.\n- **bcrypt** — CPU-hard, cost factor (e.g. 12), 72-byte input limit, everywhere.\n- **scrypt** — memory-hard, less common in web frameworks.\n- **PBKDF2-SHA256** — FIPS-approved, needs very high iteration counts (600 000+).',
      },
      {
        heading: 'Tuning the cost',
        body: 'Pick parameters so one hash takes roughly 100–500 ms on your production servers. Measure it (the example prints the time). Because parameters are stored inside each hash string, you can raise them later and `verify_and_update` will rehash users as they log in.',
      },
    ],
    examples: [
      {
        id: 'pwdlib-upgrade-bcrypt',
        title: 'Verify an old bcrypt hash and upgrade it to Argon2',
        language: 'python',
        filename: 'upgrade.py',
        code: `import time

from pwdlib import PasswordHash
from pwdlib.hashers.argon2 import Argon2Hasher
from pwdlib.hashers.bcrypt import BcryptHasher

# First hasher = used for NEW hashes; others can still VERIFY old ones
password_hash = PasswordHash((Argon2Hasher(), BcryptHasher()))

old_bcrypt = BcryptHasher().hash("hunter2")  # pretend this is from an old system
print("old bcrypt hash:", old_bcrypt)

valid, new_hash = password_hash.verify_and_update("hunter2", old_bcrypt)
print("valid:", valid)
print("upgraded to:", new_hash[:30] + "...")

t = time.perf_counter()
password_hash.hash("hunter2")
print(f"one argon2 hash took ~{(time.perf_counter() - t) * 1000:.0f} ms")`,
        lineByLine: [
          { lines: '8', text: 'Argon2 is first, so new hashes are Argon2; bcrypt is kept only for verifying legacy hashes.' },
          { lines: '10-11', text: 'A bcrypt hash: `$2b$` = bcrypt, `12` = cost factor, then salt+hash.' },
          { lines: '13', text: '`verify_and_update` checks the password and, if the hash is outdated, returns a fresh Argon2 hash.' },
          { lines: '14-15', text: 'Store `new_hash` in the user row when it is not None.' },
          { lines: '17-19', text: 'Measure how long one hash takes on this machine — the cost you pay per login.' },
        ],
        run: 'pip install "pwdlib[argon2,bcrypt]"\npython upgrade.py',
        output: `old bcrypt hash: $2b$12$9eS/.tOAu.cOCbI10wafOukqwJXdjSeBNUFZneS1T81RYMfZ07v4G
valid: True
upgraded to: $argon2id$v=19$m=65536,t=3,p=4...
one argon2 hash took ~179 ms`,
        outputNote: 'Real output (pwdlib 0.4). Hashes and timings differ every run/machine.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using bcrypt with very long passphrases and expecting all characters to count.',
        why: 'bcrypt ignores everything after 72 bytes (newer libraries raise an error instead).',
        fix: 'Prefer Argon2id, or enforce a maximum length with bcrypt.',
      },
      {
        mistake: 'Forcing all users to reset passwords to change algorithm.',
        why: 'Unnecessary friction; many users churn.',
        fix: 'Upgrade on next login with `verify_and_update`.',
      },
    ],
    bestPractices: [
      'Argon2id for new hashes; keep legacy hashers only for verification.',
      'Store the full hash string; it is self-describing.',
      'Re-evaluate cost parameters every year or two.',
    ],
    realWorld:
      'A company moving a Django app to FastAPI imported 2 million users with PBKDF2/bcrypt hashes. The new login endpoint verified them with a multi-hasher setup and silently upgraded each user to Argon2id; after six months 85 % were migrated.',
    legacyNote:
      'passlib\'s `CryptContext(schemes=["argon2", "bcrypt"], deprecated="auto")` played this role in older code; pwdlib\'s `PasswordHash((Argon2Hasher(), BcryptHasher()))` + `verify_and_update` is the maintained equivalent.',
    quiz: [
      {
        question: 'What makes Argon2 "memory-hard"?',
        options: ['It stores passwords in RAM', 'Each hash requires a large amount of memory, which hurts GPU cracking', 'It cannot run on servers', 'It uses no CPU'],
        answer: 1,
        explanation: 'Requiring lots of memory per guess makes massively parallel cracking expensive.',
      },
      {
        question: 'In `PasswordHash((Argon2Hasher(), BcryptHasher()))`, which algorithm creates new hashes?',
        options: ['bcrypt', 'Argon2', 'Both', 'Neither'],
        answer: 1,
        explanation: 'The first hasher in the tuple is used for hashing; all are used for verifying.',
      },
      {
        question: 'What does verify_and_update return for a valid but outdated hash?',
        options: ['(True, None)', '(True, new_hash)', '(False, new_hash)', 'An exception'],
        answer: 1,
        explanation: 'It signals validity and gives a fresh hash to store.',
      },
    ],
  },
];
