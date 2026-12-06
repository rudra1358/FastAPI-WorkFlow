import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: 'security-best-practices',
    moduleId: 'm10',
    groupId: 'm10-security',
    title: 'Auth Security Best Practices',
    summary: 'A practical checklist: secrets from the environment, HTTPS, short-lived tokens, rate limits, generic errors, least privilege, security headers and testing.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['complete-auth-example'],
    related: ['configuration-management', 'rate-limiting', 'custom-middleware', 'cors', 'csrf-protection', 'refresh-tokens'],
    keywords: ['security checklist', 'OWASP', 'HTTPS', 'HSTS', 'secret key', 'rate limiting', 'MFA', 'security headers', 'least privilege', 'logging'],
    learningObjectives: [
      'Apply a production checklist to an auth system',
      'Add security headers with middleware',
      'Know the most common auth vulnerabilities (OWASP API Top 10)',
    ],
    what:
      'Authentication code that "works" is not automatically safe. **Security best practices** are the habits that close the common gaps: protecting secrets, encrypting traffic, limiting damage from stolen tokens, slowing attackers down, not leaking information, and verifying all of it with tests.',
    why:
      'The OWASP API Security Top 10 lists *Broken Object Level Authorization*, *Broken Authentication* and *Broken Function Level Authorization* as the most common API vulnerabilities. They come from small omissions — one missing ownership check, one hard-coded key, one endpoint without rate limiting.',
    how:
      '**Secrets & transport**\n- `SECRET_KEY` and database passwords from environment variables / a secret manager; 32+ random bytes; never in git.\n- HTTPS everywhere (TLS at the load balancer/proxy), HSTS header.\n\n**Passwords & login**\n- Argon2id via pwdlib; minimum length ≥ 8 (better 12+), check breached-password lists.\n- Generic login errors, equalised timing, rate limiting and lockouts, MFA for admins.\n\n**Tokens**\n- Short access tokens (≤ 15–30 min), refresh tokens with rotation and revocation.\n- `algorithms=[...]` allow-list, require `exp`, verify `aud`/`iss` when relevant.\n- Never put tokens or secrets in URLs or logs.\n\n**Authorization**\n- Deny by default; ownership checks on every object; permission dependencies on routers.\n- Least privilege for users, API keys and the database user.\n\n**Operations**\n- Security headers, `Cache-Control: no-store` on private responses.\n- Log auth events (logins, failures, role changes) without sensitive data; alert on anomalies.\n- Keep dependencies updated (`pip-audit`), test 401/403 paths in CI.',
    when:
      'Before your first deploy, and as a review checklist for every new endpoint.',
    where:
      'Spread across `config.py` (secrets), `security.py` (hashing/tokens), `deps.py` (authz), middleware (headers), reverse proxy (TLS), CI (tests, audits).',
    analogy:
      'A good lock (hashing) is not enough: you also need not to leave the key under the doormat (secrets), lights on the street (logging), and a limit on how often someone can try the handle (rate limiting).',
    explanation: [
      {
        heading: 'Load secrets with pydantic-settings',
        body: '```python\nfrom pydantic import SecretStr\nfrom pydantic_settings import BaseSettings, SettingsConfigDict\n\nclass Settings(BaseSettings):\n    model_config = SettingsConfigDict(env_file=".env")\n    secret_key: SecretStr\n    access_token_expire_minutes: int = 15\n\nsettings = Settings()  # fails at startup if SECRET_KEY is missing\njwt.encode(claims, settings.secret_key.get_secret_value(), algorithm="HS256")\n```\n`SecretStr` prints as `**********`, so the key does not leak into logs by accident.',
      },
      {
        heading: 'OWASP API Top 10 items most related to auth',
        body: '- **API1 Broken Object Level Authorization** — missing ownership checks (IDOR).\n- **API2 Broken Authentication** — weak login, tokens without expiry, no brute-force protection.\n- **API3 Broken Object Property Level Authorization** — mass assignment / returning sensitive fields.\n- **API5 Broken Function Level Authorization** — normal users reaching admin functions.',
      },
      {
        heading: 'Browser-specific concerns',
        body: 'If a browser frontend calls your API, configure **CORS** narrowly (see the CORS topic) and, if you use cookies for auth, protect against **CSRF**. Prevent XSS in the frontend — XSS can steal any token JavaScript can read.',
      },
    ],
    examples: [
      {
        id: 'security-headers-middleware',
        title: 'Security headers on every response',
        language: 'python',
        filename: 'headers.py',
        code: `from fastapi import FastAPI, Request
from fastapi.testclient import TestClient

app = FastAPI()


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Cache-Control"] = "no-store"  # don't cache authenticated responses
    return response


@app.get("/users/me")
def me():
    return {"username": "asha"}


r = TestClient(app).get("/users/me")
for name in ["strict-transport-security", "x-content-type-options", "x-frame-options",
             "referrer-policy", "cache-control"]:
    print(f"{name}: {r.headers[name]}")`,
        lineByLine: [
          { lines: '7-9', text: 'An HTTP middleware runs around every request (see Module 11).' },
          { lines: '10', text: 'HSTS: browsers will only use HTTPS for this domain for two years.' },
          { lines: '11-13', text: 'Stop MIME sniffing, forbid framing (clickjacking), do not leak URLs in the Referer header.' },
          { lines: '14', text: 'Prevent proxies and browsers from caching private data.' },
        ],
        run: 'python headers.py',
        output: `strict-transport-security: max-age=63072000; includeSubDomains
x-content-type-options: nosniff
x-frame-options: DENY
referrer-policy: no-referrer
cache-control: no-store`,
        outputNote: 'Real output (FastAPI 0.165). In production these are often set by the reverse proxy (Nginx, Traefik) instead.',
      },
      {
        id: 'generate-secret-key',
        title: 'Generating a strong secret key',
        language: 'python',
        code: `import secrets

key = secrets.token_hex(32)  # 32 random bytes -> 64 hex characters
print(len(key), "hex chars")`,
        description: 'Run once, put the value into your `.env` / secret manager as `SECRET_KEY`. (Equivalent shell command: `openssl rand -hex 32`.)',
        output: '64 hex chars',
        outputNote: 'The key itself is random; only its length is shown.',
        runnable: true,
      },
    ],
    commonMistakes: [
      {
        mistake: 'Committing `.env` with real secrets.',
        why: 'Git history keeps it forever; leaked repos expose every token you ever issued.',
        fix: 'Add `.env` to `.gitignore`, commit `.env.example`, rotate any leaked key immediately.',
      },
      {
        mistake: 'Logging full request headers or bodies.',
        why: 'Bearer tokens, API keys and passwords land in log systems.',
        fix: 'Redact `Authorization`, cookies, `password` fields.',
      },
      {
        mistake: 'Serving the API over plain HTTP "because it is internal".',
        why: 'Tokens can be sniffed on the network.',
        fix: 'TLS everywhere, including internal traffic where possible.',
      },
    ],
    bestPractices: [
      'Secrets from the environment; rotate them periodically and after any leak.',
      'HTTPS + HSTS; short-lived tokens; refresh rotation.',
      'Rate limiting on login, registration and password reset.',
      'Automated tests for every 401/403 path; dependency vulnerability scanning in CI.',
    ],
    realWorld:
      'A fintech team runs a pre-release checklist on every new endpoint: authentication dependency present, ownership filter in the query, response model hides internal fields, rate limit set, test covers 401/403. Security reviews dropped from days to an hour.',
    quiz: [
      {
        question: 'Where should SECRET_KEY come from in production?',
        options: ['Hard-coded in main.py', 'Environment variable / secret manager', 'The client request', 'A query parameter'],
        answer: 1,
        explanation: 'Keep secrets out of the code and out of git.',
      },
      {
        question: 'What is the most common API vulnerability according to OWASP?',
        options: ['Slow responses', 'Broken object level authorization (missing ownership checks)', 'Too many endpoints', 'Using JSON'],
        answer: 1,
        explanation: 'API1: users accessing other users\' objects by changing ids.',
      },
      {
        question: 'What does the HSTS header do?',
        options: ['Hashes passwords', 'Tells browsers to always use HTTPS for the site', 'Enables CORS', 'Blocks bots'],
        answer: 1,
        explanation: 'Strict-Transport-Security makes browsers refuse plain HTTP for the domain.',
      },
    ],
  },
  {
    id: 'cors-for-auth',
    moduleId: 'm10',
    groupId: 'm10-security',
    title: 'CORS for Authenticated Frontends (Brief)',
    summary: 'When a browser app on another origin calls your API with tokens or cookies, CORS must allow that exact origin — and never "*" with credentials.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 10,
    prerequisites: ['access-tokens'],
    related: ['cors', 'cors-credentials', 'same-origin-policy', 'csrf-protection'],
    keywords: ['CORS', 'CORSMiddleware', 'allow_credentials', 'allow_origins', 'preflight', 'Authorization header', 'origin'],
    learningObjectives: [
      'Explain why authenticated browser requests trigger CORS',
      'Configure CORSMiddleware for a frontend that sends tokens or cookies',
      'Know where to learn the details (Module 11)',
    ],
    what:
      '**CORS** (Cross-Origin Resource Sharing) is the browser mechanism that decides whether JavaScript on one origin (e.g. `https://app.example.com`) may call an API on another origin (`https://api.example.com`). Sending an `Authorization` header or cookies makes the browser first send a **preflight** `OPTIONS` request; your API must answer it with the right `Access-Control-Allow-*` headers. Full details are in Module 11 (the **CORS with CORSMiddleware** topic, linked under Related).',
    why:
      'Without CORS configured, your login works in Swagger UI and curl but fails in the React app with a "blocked by CORS policy" error. Configured too loosely, any website could make authenticated requests with your users\' cookies.',
    how:
      '1. Add `CORSMiddleware` with `allow_origins=["https://app.example.com"]` (exact origins).\n2. `allow_credentials=True` if the frontend sends cookies (or you want credentials allowed); with credentials, `"*"` is not permitted for origins.\n3. Allow the `Authorization` header (and `Content-Type`) in `allow_headers`.\n4. The browser preflights, sees the allowed origin, then sends the real request.',
    when:
      'Whenever a browser frontend on a different origin (different scheme, host or port — including `localhost:5173` vs `localhost:8000` in development) calls your API.',
    whenNot:
      'Server-to-server calls, mobile apps and curl ignore CORS entirely — it is a browser protection, not an API authentication mechanism.',
    where:
      'Every SPA (React/Vue/Svelte) + FastAPI deployment on separate domains.',
    explanation: [
      {
        heading: 'CORS is not authentication',
        body: 'CORS only tells *browsers* which origins may read responses. Attackers using curl are unaffected. You still need tokens, hashing and authorization checks.',
      },
    ],
    examples: [
      {
        id: 'cors-auth-preflight',
        title: 'Allowing one frontend origin with credentials',
        language: 'python',
        filename: 'cors_auth.py',
        code: `from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.testclient import TestClient

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://app.example.com"],  # exact frontend origin(s), never "*" with credentials
    allow_credentials=True,  # allow cookies / Authorization header
    allow_methods=["GET", "POST"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.get("/users/me")
def me():
    return {"username": "asha"}


c = TestClient(app)
pre = {"Access-Control-Request-Method": "GET", "Access-Control-Request-Headers": "Authorization"}
ok = c.options("/users/me", headers={"Origin": "https://app.example.com", **pre})
print("allowed origin preflight:", ok.status_code, ok.headers.get("access-control-allow-origin"),
      "| credentials:", ok.headers.get("access-control-allow-credentials"))
bad = c.options("/users/me", headers={"Origin": "https://evil.example", **pre})
print("other origin preflight:  ", bad.status_code, bad.text)`,
        lineByLine: [
          { lines: '6-12', text: 'CORS configuration: one trusted origin, credentials allowed, only the needed methods and headers.' },
          { lines: '20-21', text: 'Simulate the browser\'s preflight for a GET carrying an Authorization header.' },
          { lines: '22-24', text: 'The trusted origin is echoed back with credentials allowed.' },
          { lines: '25-26', text: 'Any other origin is refused, so the browser will block the real request.' },
        ],
        run: 'python cors_auth.py',
        output: `allowed origin preflight: 200 https://app.example.com | credentials: true
other origin preflight:   400 Disallowed CORS origin`,
        outputNote: 'Real output (FastAPI 0.165 / Starlette 1.10).',
      },
    ],
    commonMistakes: [
      {
        mistake: '`allow_origins=["*"]` together with `allow_credentials=True`.',
        why: 'Browsers reject this combination; and reflecting any origin with credentials would let any site act as your users.',
        fix: 'List exact origins.',
      },
      {
        mistake: 'Forgetting the dev server origin (`http://localhost:5173`).',
        why: 'The frontend works in production but not locally (or vice versa).',
        fix: 'Load allowed origins from settings per environment.',
      },
    ],
    bestPractices: [
      'Exact origin allow-list from configuration.',
      'Allow only the methods and headers you use.',
      'Read Module 11 for preflight caching, exposed headers and regex origins.',
    ],
    realWorld:
      'A React app on `https://app.shop.com` calls `https://api.shop.com`. The API allows exactly those origins (plus `http://localhost:5173` in development) and the `Authorization` header; requests from any other site are blocked by browsers.',
    quiz: [
      {
        question: 'Who enforces CORS?',
        options: ['The database', 'The browser', 'curl', 'The OS firewall'],
        answer: 1,
        explanation: 'CORS is a browser security mechanism.',
      },
      {
        question: 'Can you use allow_origins=["*"] with allow_credentials=True?',
        options: ['Yes, it is recommended', 'No — browsers reject wildcard origins with credentials', 'Only on HTTPS', 'Only for GET'],
        answer: 1,
        explanation: 'Credentialed requests require an explicit origin.',
      },
      {
        question: 'Does CORS protect your API from attackers using curl?',
        options: ['Yes', 'No — it only affects browsers', 'Only with cookies', 'Only with JWTs'],
        answer: 1,
        explanation: 'Non-browser clients ignore CORS entirely.',
      },
    ],
  },
  {
    id: 'csrf-protection',
    moduleId: 'm10',
    groupId: 'm10-security',
    title: 'CSRF: When Cookies Carry Your Auth',
    summary: 'Cookies are sent automatically, so another site can trigger requests as your user; SameSite cookies and CSRF tokens stop it. Bearer headers are not affected.',
    kind: 'concept',
    difficulty: 'advanced',
    estimatedMinutes: 20,
    prerequisites: ['access-tokens', 'cors-for-auth'],
    related: ['refresh-tokens', 'security-best-practices', 'cors-credentials'],
    keywords: ['CSRF', 'XSRF', 'cross-site request forgery', 'SameSite', 'httpOnly', 'double submit cookie', 'CSRF token', 'cookies'],
    learningObjectives: [
      'Explain how a CSRF attack works',
      'Know when an API is vulnerable (cookie-based auth) and when not (Bearer header)',
      'Implement SameSite cookies and a double-submit CSRF token',
    ],
    what:
      '**Cross-Site Request Forgery (CSRF)** tricks a logged-in user\'s browser into sending a request to your API from another website. Browsers attach **cookies** to requests for your domain automatically — even when the request was started by `evil.example`. If your API authenticates by cookie alone, it cannot tell the forged request from a real one.',
    why:
      'Storing tokens in httpOnly cookies is a popular way to protect them from XSS — but it re-introduces CSRF. You need to understand the trade-off and add the matching protection. APIs that use `Authorization: Bearer` headers set by JavaScript are not vulnerable to classic CSRF, because other sites cannot set that header for your domain.',
    how:
      '**The attack**\n1. Asha is logged in at `bank.example`; her browser holds the session cookie.\n2. She visits `evil.example`, which contains a hidden form posting to `https://bank.example/transfer`.\n3. Her browser sends the POST **with her cookie** → the bank executes the transfer.\n\n**Defences**\n- `SameSite=Lax` (or `Strict`) cookies: browsers do not send them on cross-site POSTs. A strong baseline — set it on every auth cookie.\n- **CSRF token** (double-submit): the server sets a random `csrf_token` cookie that JavaScript *can* read; the frontend copies it into an `X-CSRF-Token` header; the server checks header == cookie. The attacker\'s site can make the browser *send* cookies but cannot *read* them, so it cannot produce the header.\n- Check the `Origin` / `Referer` header on state-changing requests.\n- Never change state with GET requests.',
    when:
      'Whenever authentication relies on cookies (session cookies, JWT or refresh token in a cookie) and the API has state-changing endpoints (POST/PUT/PATCH/DELETE).',
    whenNot:
      'Pure Bearer-header APIs (tokens in memory/localStorage sent via `Authorization`) and machine clients do not need CSRF tokens — though they must then defend against XSS more carefully.',
    where:
      'Server-rendered apps with sessions, SPAs that keep refresh tokens in httpOnly cookies (protect `/refresh`!), admin panels.',
    analogy:
      'Your house lets in anyone wearing your jacket (the cookie). A thief can\'t take the jacket, but they can trick you into walking through someone else\'s door while wearing it. A CSRF token is a secret handshake that only your own app knows how to do.',
    explanation: [
      {
        heading: 'Cookie flags for auth cookies',
        body: '- `HttpOnly` — JavaScript cannot read the cookie (protects against XSS theft).\n- `Secure` — only sent over HTTPS.\n- `SameSite=Lax` — not sent on cross-site subrequests and POSTs; `Strict` is even tighter; `None` requires `Secure` and allows cross-site use (then CSRF tokens are essential).\n- `Path=/refresh` — limit where the cookie is sent.',
      },
      {
        heading: 'CSRF and CORS are different things',
        body: 'CORS controls whether a page may **read** a cross-origin response. CSRF is about a cross-site request being **sent** and having side effects — a plain HTML form POST does not even need CORS permission. Correct CORS does not replace CSRF protection.',
      },
    ],
    examples: [
      {
        id: 'csrf-double-submit',
        title: 'Cookie session + double-submit CSRF token',
        language: 'python',
        filename: 'csrf.py',
        code: `import secrets
from typing import Annotated

from fastapi import Cookie, Depends, FastAPI, Header, HTTPException, Response
from fastapi.testclient import TestClient

app = FastAPI()
SESSIONS: dict[str, str] = {}  # session_id -> username


@app.post("/login")
def login(response: Response):
    session_id = secrets.token_urlsafe(32)
    csrf_token = secrets.token_urlsafe(32)
    SESSIONS[session_id] = "asha"
    # auth cookie: JS cannot read it; browser sends it automatically
    response.set_cookie("session_id", session_id, httponly=True, secure=True, samesite="lax")
    # CSRF cookie: readable by OUR frontend JS, which copies it into a header
    response.set_cookie("csrf_token", csrf_token, httponly=False, secure=True, samesite="lax")
    return {"ok": True}


def verify_csrf(
    csrf_cookie: Annotated[str | None, Cookie(alias="csrf_token")] = None,
    csrf_header: Annotated[str | None, Header(alias="X-CSRF-Token")] = None,
):
    # double-submit check: an attacker's site can make the browser SEND cookies,
    # but it cannot READ them, so it cannot put the right value in the header
    if not csrf_cookie or not csrf_header or not secrets.compare_digest(csrf_cookie, csrf_header):
        raise HTTPException(status_code=403, detail="CSRF check failed")


@app.post("/transfer", dependencies=[Depends(verify_csrf)])
def transfer(session_id: Annotated[str | None, Cookie()] = None):
    user = SESSIONS.get(session_id or "")
    if user is None:
        raise HTTPException(status_code=401, detail="Not logged in")
    return {"user": user, "transferred": 100}


c = TestClient(app, base_url="https://testserver")  # https so Secure cookies are kept
c.post("/login")
print("forged request (cookies only):", c.post("/transfer").status_code, c.post("/transfer").json())
token = c.cookies.get("csrf_token")
r = c.post("/transfer", headers={"X-CSRF-Token": token})
print("real frontend (cookie + header):", r.status_code, r.json())`,
        lineByLine: [
          { lines: '11-20', text: 'Login sets two cookies: the httpOnly session cookie and a JS-readable CSRF cookie, both Secure + SameSite=Lax.' },
          { lines: '23-30', text: 'The CSRF dependency compares the cookie value with the header value in constant time.' },
          { lines: '33-38', text: 'The state-changing endpoint requires the CSRF check before looking at the session.' },
          { lines: '41-43', text: 'A request carrying only cookies (what a forged cross-site form would send) is rejected with 403.' },
          { lines: '44-46', text: 'The real frontend reads the CSRF cookie and echoes it in the header → accepted.' },
        ],
        run: 'python csrf.py',
        output: `forged request (cookies only): 403 {'detail': 'CSRF check failed'}
real frontend (cookie + header): 200 {'user': 'asha', 'transferred': 100}`,
        outputNote: 'Real output (FastAPI 0.165). TestClient simulates the browser\'s cookie jar; base_url uses https so the Secure cookies are sent back.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Moving JWTs into cookies for XSS safety without adding CSRF protection.',
        why: 'Every state-changing endpoint becomes forgeable from other sites.',
        fix: 'SameSite=Lax/Strict plus CSRF tokens (or Origin checks).',
      },
      {
        mistake: 'Changing state with GET (e.g. `GET /logout`, `GET /delete?id=5`).',
        why: 'An `<img src=...>` on any page triggers it, and SameSite=Lax still sends cookies on top-level GET navigations.',
        fix: 'Use POST/PUT/PATCH/DELETE for changes.',
      },
      {
        mistake: 'Believing CORS settings prevent CSRF.',
        why: 'Simple form POSTs are sent without any CORS check.',
        fix: 'Add explicit CSRF defences.',
      },
    ],
    bestPractices: [
      'Auth cookies: HttpOnly, Secure, SameSite=Lax (or Strict), narrow Path.',
      'CSRF tokens on all state-changing requests when auth is cookie-based.',
      'Prefer Bearer headers for pure API clients; then focus on XSS prevention.',
    ],
    realWorld:
      'An SPA keeps its access token in memory and its refresh token in an httpOnly `SameSite=Strict` cookie scoped to `/auth/refresh`. The refresh endpoint additionally checks an `X-CSRF-Token` header and the `Origin` header, so no other site can mint tokens for the user.',
    quiz: [
      {
        question: 'Why are cookie-authenticated APIs exposed to CSRF?',
        options: ['Cookies are unencrypted', 'Browsers send cookies automatically, even on requests started by other sites', 'Cookies expire too late', 'Cookies cannot be httpOnly'],
        answer: 1,
        explanation: 'Automatic cookie sending is what the attack exploits.',
      },
      {
        question: 'Is an API that only accepts `Authorization: Bearer` headers vulnerable to classic CSRF?',
        options: ['Yes, always', 'No — other sites cannot set that header for your domain', 'Only on GET', 'Only with JWTs'],
        answer: 1,
        explanation: 'The attacker cannot attach your token to a cross-site request.',
      },
      {
        question: 'How does the double-submit pattern stop the attacker?',
        options: ['It encrypts cookies', 'The attacker cannot read the CSRF cookie, so cannot copy it into the header', 'It blocks all POSTs', 'It uses CORS'],
        answer: 1,
        explanation: 'Only same-origin JavaScript can read the cookie and set the matching header.',
      },
    ],
  },
];
