import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: 'oauth2-overview',
    moduleId: 'm10',
    groupId: 'm10-tokens',
    title: 'OAuth2 in Plain English',
    summary: 'OAuth2 is the standard framework for issuing access tokens; its roles, flows and the Bearer token header are what FastAPI\'s security tools are built on.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 18,
    prerequisites: ['authn-vs-authz', 'http-headers'],
    related: ['oauth2-password-bearer', 'jwt', 'access-tokens', 'oauth2-scopes-permissions'],
    keywords: ['OAuth2', 'OAuth 2.0', 'OpenID Connect', 'OIDC', 'grant type', 'password flow', 'authorization code', 'PKCE', 'client credentials', 'bearer token'],
    learningObjectives: [
      'Name the four OAuth2 roles',
      'Describe the main grant types and when each is used',
      'Explain what a bearer token is and how it is sent',
    ],
    what:
      '**OAuth2** (RFC 6749) is a standard that describes how a client gets an **access token** and uses it to call an API. It defines **roles**, **flows** (called *grant types*) and the **Bearer token** convention: `Authorization: Bearer <token>`. **OpenID Connect (OIDC)** is a layer on top of OAuth2 that adds standard *login/identity* (an ID token about the user). FastAPI\'s `fastapi.security` module implements the OAuth2 building blocks and documents them in Swagger UI.',
    why:
      'Without a standard, every API invents its own login and token format, and every client must learn it. OAuth2 gives a common vocabulary that tools understand: Swagger UI\'s **Authorize** button, mobile SDKs, API gateways and identity providers all speak it.',
    how:
      '**Roles**\n- **Resource owner** — the user who owns the data.\n- **Client** — the app that wants access (your React frontend, a mobile app, a script).\n- **Authorization server** — issues tokens (your `/token` endpoint, or Google/Auth0/Keycloak).\n- **Resource server** — the API that accepts tokens (your FastAPI routes).\n\n**Typical flow (password grant, used in FastAPI\'s tutorial)**\n1. The client POSTs `username` and `password` as **form data** to the token URL.\n2. The authorization server checks them and returns `{"access_token": "...", "token_type": "bearer"}`.\n3. The client sends `Authorization: Bearer <access_token>` on every API call.\n4. The resource server verifies the token and serves the request.',
    when:
      'Whenever an API is called by apps on behalf of users. In small projects your FastAPI app plays both the authorization server and resource server; in larger ones a dedicated identity provider issues tokens and your API only verifies them.',
    whenNot:
      'Simple machine-to-machine integrations may just use API keys. Classic server-rendered websites may prefer session cookies.',
    where:
      '"Sign in with Google/GitHub" (authorization code flow), mobile apps, SPAs, CLI tools, microservices (client credentials), and FastAPI\'s own security tutorial (password flow).',
    analogy:
      'A hotel: you (resource owner) show ID at reception (authorization server) and get a key card (access token). Doors (resource server) only check the key card — they never see your ID again. The card expires at checkout.',
    explanation: [
      {
        heading: 'Grant types you should know',
        body: '- **Authorization Code + PKCE** — the user is redirected to the identity provider\'s login page; the app receives a code and exchanges it for tokens. The recommended flow for web, mobile and SPAs in production.\n- **Client Credentials** — a service authenticates as itself (no user). Machine-to-machine.\n- **Refresh Token** — exchange a refresh token for a new access token.\n- **Resource Owner Password Credentials ("password flow")** — the app collects the username/password itself. Simple and good for first-party apps and learning; the OAuth 2.1 draft removes it for third-party use, so prefer Authorization Code when another party\'s app is involved.',
      },
      {
        heading: 'What "Bearer" means',
        body: 'A **bearer token** works for whoever *bears* (holds) it — like cash. Anyone who steals it can use it until it expires. So: always use HTTPS, keep tokens short-lived, and never put them in URLs.',
      },
      {
        heading: 'OAuth2 does not define the token format',
        body: 'OAuth2 only says "an access token". It can be an opaque random string looked up in a database, or a self-contained **JWT** that the API verifies by signature. FastAPI tutorials (and this module) use JWTs.',
      },
    ],
    examples: [
      {
        id: 'oauth2-password-flow-http',
        title: 'The password flow on the wire',
        language: 'http',
        code: `POST /token HTTP/1.1
Host: api.example.com
Content-Type: application/x-www-form-urlencoded

grant_type=password&username=asha&password=s3cure-pass

HTTP/1.1 200 OK
Content-Type: application/json

{"access_token":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJhc2hhIiwicm9sZSI6InVzZXIiLCJleHAiOjE3OTY1MDE0MjN9.8Ckkmna8N1dYIQbRf9NTs-joE5_-_Ka5suEVfvxvyDM","token_type":"bearer"}

GET /users/me HTTP/1.1
Host: api.example.com
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJhc2hhIi...

HTTP/1.1 200 OK
Content-Type: application/json

{"id":2,"username":"asha","role":"user"}`,
        description: 'Three messages: credentials go to the token endpoint once (as form data, per the OAuth2 spec); the token is then sent in the Authorization header on every call.',
        outputNote: 'The JSON bodies and token are real responses from this module\'s complete auth example (TestClient); the raw HTTP framing is shown for illustration.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Sending credentials to /token as JSON.',
        why: 'The OAuth2 spec (and `OAuth2PasswordRequestForm`) expects `application/x-www-form-urlencoded` form fields; JSON gets a 422.',
        fix: 'Send form data (`data=` in httpx/TestClient, `URLSearchParams` in JS).',
      },
      {
        mistake: 'Thinking OAuth2 alone tells you who the user is.',
        why: 'OAuth2 is about delegated access; identity is standardised by OpenID Connect.',
        fix: 'Use OIDC (ID tokens, userinfo) when integrating external login providers.',
      },
    ],
    bestPractices: [
      'Use HTTPS everywhere — bearer tokens are like cash.',
      'Use the Authorization Code + PKCE flow when a third-party identity provider or third-party clients are involved.',
      'Keep access tokens short-lived and use refresh tokens for long sessions.',
    ],
    realWorld:
      '"Sign in with GitHub" on a developer tool: the tool redirects you to GitHub (authorization server), you approve, GitHub returns a code, the tool exchanges it for an access token with `read:user` scope, then calls GitHub\'s API (resource server) as you.',
    quiz: [
      {
        question: 'Which OAuth2 role issues tokens?',
        options: ['Resource owner', 'Client', 'Authorization server', 'Resource server'],
        answer: 2,
        explanation: 'The authorization server authenticates and issues access tokens.',
      },
      {
        question: 'How is an access token usually sent to the API?',
        options: ['In the URL query string', 'Authorization: Bearer <token> header', 'In the request body of every call', 'As a password field'],
        answer: 1,
        explanation: 'The Bearer scheme in the Authorization header is the standard.',
      },
      {
        question: 'Which grant type is meant for service-to-service calls without a user?',
        options: ['Password', 'Authorization Code', 'Client Credentials', 'Implicit'],
        answer: 2,
        explanation: 'Client Credentials lets a client authenticate as itself.',
      },
    ],
  },
  {
    id: 'oauth2-password-bearer',
    moduleId: 'm10',
    groupId: 'm10-tokens',
    title: 'OAuth2PasswordBearer and OAuth2PasswordRequestForm',
    summary: 'FastAPI\'s two building blocks: one reads the Bearer token from requests (and powers Swagger\'s Authorize button), the other parses the login form.',
    kind: 'tool',
    difficulty: 'intermediate',
    estimatedMinutes: 18,
    prerequisites: ['oauth2-overview', 'depends', 'form-data'],
    related: ['login-endpoint', 'current-user-dependency', 'swagger-ui', 'automatic-docs'],
    keywords: ['OAuth2PasswordBearer', 'tokenUrl', 'OAuth2PasswordRequestForm', 'fastapi.security', 'Authorize button', 'WWW-Authenticate', 'python-multipart'],
    learningObjectives: [
      'Create an OAuth2PasswordBearer scheme and use it as a dependency',
      'Parse login credentials with OAuth2PasswordRequestForm',
      'Know what each returns and when it raises 401',
    ],
    what:
      '- `OAuth2PasswordBearer(tokenUrl="token")` is a **dependency class**. Used as `token: Annotated[str, Depends(oauth2_scheme)]`, it reads the `Authorization` header, checks it starts with `Bearer `, and gives you the token string. It does **not** validate the token — that is your job. It also tells OpenAPI where clients get tokens (`tokenUrl`), which adds the **Authorize** button to Swagger UI.\n- `OAuth2PasswordRequestForm` is a **dependency class** that parses the OAuth2 login form: `username`, `password`, optional `scope` (space-separated → `form.scopes` list), `grant_type`, `client_id`, `client_secret`.',
    why:
      'They save you from parsing headers and forms by hand, enforce the standard format, and integrate with the interactive docs so you can log in and test protected endpoints right in the browser.',
    how:
      '1. `oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")` — `"token"` is the relative URL of your login endpoint.\n2. Login endpoint: `form: Annotated[OAuth2PasswordRequestForm, Depends()]` → `form.username`, `form.password`.\n3. Protected endpoint (or better, a `get_current_user` dependency): `token: Annotated[str, Depends(oauth2_scheme)]`.\n4. If the header is missing or not `Bearer ...`, the scheme raises **401** `{"detail": "Not authenticated"}` with `WWW-Authenticate: Bearer`.\n5. Swagger UI: click **Authorize**, enter username/password → it calls `tokenUrl`, stores the token and sends it on every "Try it out".',
    when:
      'In every FastAPI app that uses the password flow with bearer tokens. With an external identity provider you might use `OAuth2AuthorizationCodeBearer` or `HTTPBearer` instead — the idea is the same.',
    where:
      'In `app/core/security.py` or `app/api/deps.py` next to `get_current_user`.',
    analogy:
      '`OAuth2PasswordBearer` is the doorman who only checks that you are holding *a* key card and hands it to security; `OAuth2PasswordRequestForm` is the reception form you fill in to get the card.',
    explanation: [
      {
        heading: 'Form data needs python-multipart',
        body: '`OAuth2PasswordRequestForm` reads form fields, which requires the `python-multipart` package (installed with `pip install "fastapi[standard]"`).',
      },
      {
        heading: 'OAuth2PasswordRequestFormStrict',
        body: 'The normal form makes `grant_type` optional. `OAuth2PasswordRequestFormStrict` requires `grant_type=password`, exactly as the spec says.',
      },
      {
        heading: 'auto_error=False',
        body: '`OAuth2PasswordBearer(tokenUrl="token", auto_error=False)` returns `None` instead of raising 401 when no token is present — useful for endpoints that work for anonymous users but show more to logged-in ones.',
      },
    ],
    examples: [
      {
        id: 'oauth2-bearer-form-demo',
        title: 'What the two classes give you',
        language: 'python',
        filename: 'bearer.py',
        code: `import json
from typing import Annotated

from fastapi import Depends, FastAPI
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from fastapi.testclient import TestClient

app = FastAPI()
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")  # "clients get tokens at POST /token"


@app.post("/token")
def token(form: Annotated[OAuth2PasswordRequestForm, Depends()]):
    # just echo what the form parsed (no real checking yet)
    return {"username": form.username, "password": form.password, "scopes": form.scopes,
            "grant_type": form.grant_type}


@app.get("/secret")
def secret(token: Annotated[str, Depends(oauth2_scheme)]):
    return {"token_received": token}


c = TestClient(app)
print(c.post("/token", data={"username": "asha", "password": "pw", "scope": "read write"}).json())
print(c.post("/token", json={"username": "asha", "password": "pw"}).status_code, "<- JSON body is rejected")
print(c.get("/secret").status_code, c.get("/secret").json(), c.get("/secret").headers["www-authenticate"])
print(c.get("/secret", headers={"Authorization": "Bearer abc123"}).json())
print(c.get("/secret", headers={"Authorization": "Basic abc123"}).status_code)
print(json.dumps(app.openapi()["components"]["securitySchemes"]))`,
        lineByLine: [
          { lines: '9', text: 'The scheme. `tokenUrl="token"` must match your login route path.' },
          { lines: '12-16', text: 'The login form dependency: note `Depends()` with no argument — FastAPI uses the class itself. `scope` is split into a list.' },
          { lines: '19-21', text: 'The scheme as a dependency returns the raw token string — no validation yet.' },
          { lines: '25', text: 'Form data (`data=`) is the correct format for the token endpoint.' },
          { lines: '26', text: 'JSON is rejected with 422: the form fields are missing.' },
          { lines: '27', text: 'No Authorization header → 401 "Not authenticated" with `WWW-Authenticate: Bearer`.' },
          { lines: '28-29', text: 'A Bearer header passes the token through; another scheme (Basic) is rejected.' },
          { lines: '30', text: 'The OpenAPI security scheme Swagger UI uses for its Authorize button.' },
        ],
        run: 'python bearer.py',
        output: `{'username': 'asha', 'password': 'pw', 'scopes': ['read', 'write'], 'grant_type': None}
422 <- JSON body is rejected
401 {'detail': 'Not authenticated'} Bearer
{'token_received': 'abc123'}
401
{"OAuth2PasswordBearer": {"type": "oauth2", "flows": {"password": {"scopes": {}, "tokenUrl": "token"}}}}`,
        outputNote: 'Real output (FastAPI 0.165).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Assuming `Depends(oauth2_scheme)` means the user is authenticated.',
        why: 'It only extracts the string; "Bearer garbage" passes.',
        fix: 'Always decode/verify the token in `get_current_user`.',
      },
      {
        mistake: '`tokenUrl` not matching the real login route.',
        why: 'Swagger\'s Authorize button posts to a non-existent URL (404).',
        fix: 'Keep them in sync (including any router prefix, e.g. `tokenUrl="/api/v1/login/access-token"`).',
      },
      {
        mistake: '`Form data requires "python-multipart" to be installed`.',
        why: 'Form parsing needs that package.',
        fix: '`pip install python-multipart` (included in `fastapi[standard]`).',
      },
    ],
    bestPractices: [
      'Define the scheme once and reuse it in `get_current_user`.',
      'Return `{"access_token": ..., "token_type": "bearer"}` from the token URL — Swagger expects it.',
      'Use the Authorize button to test protected routes during development.',
    ],
    realWorld:
      'In the FastAPI full-stack template, `reusable_oauth2 = OAuth2PasswordBearer(tokenUrl=f"{settings.API_V1_STR}/login/access-token")` powers every protected route and the docs\' Authorize dialog.',
    quiz: [
      {
        question: 'What does `Depends(oauth2_scheme)` return for `Authorization: Bearer xyz`?',
        options: ['A User object', 'The string "xyz"', 'True', 'A decoded JWT payload'],
        answer: 1,
        explanation: 'It extracts the token string only; validation is up to you.',
      },
      {
        question: 'In which format must the login credentials be sent to an OAuth2PasswordRequestForm endpoint?',
        options: ['JSON', 'Form data', 'Query parameters', 'Headers'],
        answer: 1,
        explanation: 'OAuth2 specifies form-encoded fields.',
      },
      {
        question: 'What happens when the Authorization header is missing?',
        options: ['Token is None', '401 Not authenticated (with auto_error=True)', '403', '422'],
        answer: 1,
        explanation: 'By default the scheme raises 401 with WWW-Authenticate: Bearer.',
      },
    ],
  },
  {
    id: 'jwt',
    moduleId: 'm10',
    groupId: 'm10-tokens',
    title: 'JWT: JSON Web Tokens',
    summary: 'A JWT is header.payload.signature — readable JSON claims plus a signature that proves the server issued them and nobody changed them.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['oauth2-overview', 'what-is-json'],
    related: ['access-tokens', 'token-verification', 'token-expiration', 'refresh-tokens'],
    keywords: ['JWT', 'JSON Web Token', 'PyJWT', 'HS256', 'RS256', 'claims', 'sub', 'exp', 'base64url', 'signature', 'python-jose'],
    learningObjectives: [
      'Explain the three parts of a JWT',
      'Create and decode a JWT with PyJWT',
      'Explain why a JWT is signed but not encrypted',
      'Know the registered claims (sub, exp, iat, iss, aud, jti)',
    ],
    what:
      'A **JSON Web Token (JWT, said "jot")** is a compact string with three Base64URL-encoded parts separated by dots: **header.payload.signature**.\n\n- **Header** — which algorithm signed it: `{"alg": "HS256", "typ": "JWT"}`.\n- **Payload** — the **claims** (statements about the user): `{"sub": "asha", "role": "admin", "exp": 1893456000}`.\n- **Signature** — a cryptographic signature over header + payload made with a **secret key**. Change one character of the payload and the signature no longer matches.',
    why:
      'With a JWT the API can verify a token **without a database lookup**: if the signature is valid and it has not expired, the server knows it issued this token and the claims are untouched. That makes JWTs fast and easy to use across many servers or microservices that share the key.',
    how:
      '1. **Create**: `jwt.encode(claims, SECRET_KEY, algorithm="HS256")` → Base64URL(header) + "." + Base64URL(payload), then HMAC-SHA256 of that string with the secret → Base64URL(signature).\n2. **Send**: the client stores the token and sends it as `Authorization: Bearer <jwt>`.\n3. **Verify**: `jwt.decode(token, SECRET_KEY, algorithms=["HS256"])` recomputes the signature, compares, checks `exp`, and returns the payload dict — or raises an exception.',
    when:
      'Stateless access tokens for APIs, tokens shared between services, short-lived signed links (email verification, password reset).',
    whenNot:
      'When you need instant revocation of every session (e.g. "log out everywhere now"), opaque tokens checked in a database or Redis are simpler. Never put secrets or personal data in a JWT payload.',
    where:
      'FastAPI\'s security tutorial, almost every SPA + API setup, identity providers (Auth0, Cognito, Keycloak, Firebase) which issue RS256-signed JWTs.',
    analogy:
      'A JWT is a concert wristband with a tamper-evident hologram. Anyone can *read* what is printed on it (VIP, Saturday), but only the organiser can make the hologram, and peeling it off destroys it.',
    explanation: [
      {
        heading: 'Signed, not encrypted',
        body: 'Base64URL is an *encoding*, not encryption — anyone can decode the payload (the example does it by hand). The signature only guarantees **integrity and origin**. So: no passwords, no secrets, no sensitive personal data in claims. (Encrypted JWTs — JWE — exist but are rarely needed.)',
      },
      {
        heading: 'Registered claims',
        body: '- `sub` — subject (user id/username).\n- `exp` — expiration time (Unix timestamp).\n- `iat` — issued at.\n- `nbf` — not valid before.\n- `iss` — issuer (who created it).\n- `aud` — audience (which API it is for).\n- `jti` — unique token id (for revocation lists).\n\nYou can add your own private claims (`role`, `scopes`, `type`).',
      },
      {
        heading: 'HS256 vs RS256',
        body: '- **HS256** (HMAC) — one shared secret both signs and verifies. Simple; fine when the same app issues and verifies.\n- **RS256/ES256** (asymmetric) — a private key signs, a public key verifies. Use when many services must verify but only one may issue (identity providers publish their public keys as JWKS).',
      },
      {
        heading: 'The secret key',
        body: 'Generate a long random key — `openssl rand -hex 32` or `python -c "import secrets; print(secrets.token_hex(32))"` — load it from an environment variable, and never commit it. PyJWT 2.10+ even warns (`InsecureKeyLengthWarning`) when an HMAC key is shorter than 32 bytes.',
      },
    ],
    examples: [
      {
        id: 'jwt-anatomy',
        title: 'Create a JWT and take it apart',
        language: 'python',
        filename: 'jwt_anatomy.py',
        code: `import base64
import json
from datetime import datetime, timedelta, timezone

import jwt  # PyJWT

SECRET_KEY = "change-me-use-openssl-rand-hex-32"
ALGORITHM = "HS256"

payload = {
    "sub": "asha",  # subject: who the token is about
    "role": "admin",
    "exp": datetime(2030, 1, 1, tzinfo=timezone.utc),  # fixed so output is stable
}
token = jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)
print("TOKEN:", token)

header_b64, payload_b64, signature_b64 = token.split(".")


def b64decode(part: str) -> dict:
    padded = part + "=" * (-len(part) % 4)  # base64url needs padding back
    return json.loads(base64.urlsafe_b64decode(padded))


print("HEADER: ", b64decode(header_b64))
print("PAYLOAD:", b64decode(payload_b64))
print("SIGNATURE (bytes):", len(base64.urlsafe_b64decode(signature_b64 + "=")))

# Verify: checks signature AND expiry, returns the payload
print("VERIFIED:", jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM]))`,
        lineByLine: [
          { lines: '5', text: '`pip install pyjwt` — imported as `jwt`.' },
          { lines: '7-8', text: 'The signing secret (33 bytes here; in real apps a random value from the environment) and the algorithm.' },
          { lines: '10-14', text: 'The claims. PyJWT converts the `exp` datetime to a Unix timestamp.' },
          { lines: '15', text: 'Encode = build header + payload and sign them.' },
          { lines: '18', text: 'A JWT is literally three strings joined by dots.' },
          { lines: '21-23', text: 'Decoding Base64URL by hand — no key needed! This is why payloads are not secret.' },
          { lines: '27', text: 'HS256 signatures are 32 bytes (SHA-256 output).' },
          { lines: '30', text: 'Real verification: recompute the signature with the key, check `exp`, return the claims.' },
        ],
        run: 'pip install pyjwt\npython jwt_anatomy.py',
        output: `TOKEN: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJhc2hhIiwicm9sZSI6ImFkbWluIiwiZXhwIjoxODkzNDU2MDAwfQ.AkcPSCCJDIWELwbM0Mdmu34Oz-YC4d-6IFsZL7HlapM
HEADER:  {'alg': 'HS256', 'typ': 'JWT'}
PAYLOAD: {'sub': 'asha', 'role': 'admin', 'exp': 1893456000}
SIGNATURE (bytes): 32
VERIFIED: {'sub': 'asha', 'role': 'admin', 'exp': 1893456000}`,
        outputNote: 'Real output (PyJWT 2.15). Because the payload and key are fixed, you will get exactly the same token.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Putting sensitive data (email, address, password) in the payload.',
        why: 'Anyone holding the token can Base64-decode it.',
        fix: 'Only ids and minimal non-secret claims.',
      },
      {
        mistake: 'Calling `jwt.decode(token, key)` without `algorithms=[...]`.',
        why: 'PyJWT requires it to prevent algorithm-confusion attacks; it raises an error otherwise.',
        fix: 'Always pass an explicit allow-list: `algorithms=["HS256"]`.',
      },
      {
        mistake: 'Using a short or default secret like "secret".',
        why: 'HMAC keys can be brute-forced offline from any captured token.',
        fix: 'A 32+ byte random key from the environment.',
      },
    ],
    bestPractices: [
      'Use PyJWT (as the FastAPI docs do) — maintained and simple.',
      'Always include `exp`; keep access tokens short-lived.',
      'Use RS256/ES256 when several services verify tokens issued by one.',
      'Rotate signing keys periodically (use the `kid` header to support several keys).',
    ],
    realWorld:
      'Firebase Authentication issues RS256 JWTs. A FastAPI backend downloads Google\'s public keys, verifies each incoming token\'s signature, `aud` and `iss`, and reads `sub` as the user id — without ever calling Firebase per request.',
    legacyNote:
      'Older FastAPI tutorials used `python-jose` (`from jose import jwt, JWTError`). It is barely maintained; the current docs use PyJWT (`import jwt`, `from jwt.exceptions import InvalidTokenError`). The API is very similar.',
    quiz: [
      {
        question: 'What are the three parts of a JWT?',
        options: ['user.password.salt', 'header.payload.signature', 'key.value.hash', 'iss.sub.exp'],
        answer: 1,
        explanation: 'Base64URL header, Base64URL payload, Base64URL signature, separated by dots.',
      },
      {
        question: 'Can someone without the secret key read a JWT\'s payload?',
        options: ['No, it is encrypted', 'Yes, it is only Base64URL-encoded', 'Only on HTTPS', 'Only if it is expired'],
        answer: 1,
        explanation: 'Signing protects integrity, not confidentiality.',
      },
      {
        question: 'Which claim holds the expiration time?',
        options: ['iat', 'exp', 'nbf', 'jti'],
        answer: 1,
        explanation: '`exp` is a Unix timestamp after which the token must be rejected.',
      },
      {
        question: 'An attacker changes "role":"user" to "role":"admin" in the payload. What happens on verification?',
        options: ['They become admin', 'The signature check fails', 'The token is refreshed', 'Nothing changes'],
        answer: 1,
        explanation: 'The signature was computed over the original payload, so it no longer matches.',
      },
    ],
  },
  {
    id: 'access-tokens',
    moduleId: 'm10',
    groupId: 'm10-tokens',
    title: 'Access Tokens',
    summary: 'The short-lived credential a client sends with every API call; create it at login with the user\'s id, a few claims and an expiry.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['jwt'],
    related: ['token-expiration', 'refresh-tokens', 'login-endpoint', 'current-user-dependency'],
    keywords: ['access token', 'bearer', 'create_access_token', 'token_type', 'stateless', 'opaque token', 'localStorage', 'httpOnly cookie'],
    learningObjectives: [
      'Write a create_access_token helper',
      'Return the OAuth2-standard token response',
      'Decide where a frontend should store the token',
    ],
    what:
      'An **access token** is the credential that grants access to the API. It is issued after successful login and sent with **every** request (`Authorization: Bearer <token>`). It is short-lived (minutes to an hour). In this module access tokens are JWTs containing `sub` (who), optional extras like `role`, and `exp` (until when).',
    why:
      'Sending the username and password on every call would expose them constantly and force a slow password-hash check per request. An access token is checked by a fast signature verification, can be limited in time and scope, and can expire without the user changing their password.',
    how:
      '1. Login succeeds → `create_access_token(subject=user.username, role=user.role)`.\n2. The helper builds claims `{sub, role, exp = now + 15 min}` and signs them with `jwt.encode`.\n3. The endpoint returns `{"access_token": "<jwt>", "token_type": "bearer"}` (OAuth2 standard shape).\n4. The client attaches it to requests until it expires; then it logs in again or uses a refresh token.',
    when:
      'On every authenticated API call from SPAs, mobile apps, CLIs and scripts.',
    where:
      'The `/token` (or `/login`) endpoint creates it; `get_current_user` consumes it.',
    analogy:
      'A day pass at a gym: shown at the turnstile on every entry, valid only today, and useless after midnight.',
    explanation: [
      {
        heading: 'JWT vs opaque access tokens',
        body: '- **JWT** — self-contained; the API verifies it without a lookup. Hard to revoke before expiry → keep it short.\n- **Opaque** — a random string (`secrets.token_urlsafe(32)`) stored server-side with its user and expiry. Every request needs a lookup (DB/Redis) but revocation is instant.',
      },
      {
        heading: 'Where should a browser app keep the token?',
        body: '- **In memory** (a JS variable) — safest against XSS persistence, lost on page reload (use a refresh token cookie to get a new one).\n- **httpOnly, Secure, SameSite cookie** — JavaScript cannot read it (XSS-resistant), but cookies are sent automatically → you must consider CSRF.\n- **localStorage** — simple and common, but any XSS bug can steal the token.\n\nMobile apps use the OS secure storage (Keychain/Keystore).',
      },
    ],
    examples: [
      {
        id: 'access-token-inspect',
        title: 'Getting an access token and looking inside',
        language: 'python',
        filename: 'access.py',
        description: 'Uses the complete auth app from this module (`main.py`, see "Complete Auth System"). The helper there is:\n\n```python\ndef create_access_token(subject: str, role: str) -> str:\n    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)\n    return jwt.encode({"sub": subject, "role": role, "exp": expire}, SECRET_KEY, algorithm=ALGORITHM)\n```',
        code: `import base64
import json

from fastapi.testclient import TestClient
from main import app

with TestClient(app) as c:
    c.post("/register", json={"username": "asha", "password": "s3cure-pass"})
    body = c.post("/token", data={"username": "asha", "password": "s3cure-pass"}).json()
    print("token_type:", body["token_type"])

    payload_part = body["access_token"].split(".")[1]
    claims = json.loads(base64.urlsafe_b64decode(payload_part + "=" * (-len(payload_part) % 4)))
    print("claims inside:", claims)

    headers = {"Authorization": f"Bearer {body['access_token']}"}
    print("GET /users/me ->", c.get("/users/me", headers=headers).json())`,
        lineByLine: [
          { lines: '8-9', text: 'Register, then log in with form data to receive the token response.' },
          { lines: '12-14', text: 'Peek into the payload: `sub`, `role` and `exp` — exactly what create_access_token put there.' },
          { lines: '16-17', text: 'Use the token as a Bearer credential on a protected route.' },
        ],
        run: 'python access.py',
        output: `token_type: bearer
claims inside: {'sub': 'asha', 'role': 'user', 'exp': 1796502367}
GET /users/me -> {'id': 2, 'username': 'asha', 'role': 'user'}`,
        outputNote: 'Real output. `exp` depends on when you run it (now + 15 minutes); id 2 because the app seeds an admin user with id 1.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Issuing access tokens that last for days or never expire.',
        why: 'A stolen token works for that whole time and cannot easily be revoked.',
        fix: '5–60 minutes plus a refresh token.',
      },
      {
        mistake: 'Returning `{"token": "..."}` instead of the standard shape.',
        why: 'Swagger UI and OAuth2 clients expect `access_token` and `token_type`.',
        fix: 'Return `{"access_token": token, "token_type": "bearer"}`.',
      },
    ],
    bestPractices: [
      'Short lifetimes; include `exp` always.',
      'Keep claims minimal (id, role/scopes).',
      'Prefer in-memory or httpOnly cookie storage in browsers over localStorage.',
    ],
    realWorld:
      'A mobile banking app receives a 5-minute access token after login + 2FA and silently refreshes it in the background; a stolen token is useless after a few minutes.',
    quiz: [
      {
        question: 'Which response shape does OAuth2 (and Swagger UI) expect from a token endpoint?',
        options: ['{"jwt": "..."}', '{"access_token": "...", "token_type": "bearer"}', '{"token": "..."}', 'A plain string'],
        answer: 1,
        explanation: 'access_token + token_type is the standard response.',
      },
      {
        question: 'Why are access tokens short-lived?',
        options: ['To save bandwidth', 'To limit the damage if one is stolen', 'Because JWT requires it', 'To force password changes'],
        answer: 1,
        explanation: 'A short lifetime shrinks the window in which a stolen bearer token is useful.',
      },
      {
        question: 'Which storage protects a token from being read by JavaScript (XSS)?',
        options: ['localStorage', 'sessionStorage', 'httpOnly cookie', 'URL query string'],
        answer: 2,
        explanation: 'httpOnly cookies are invisible to JS — but then you must handle CSRF.',
      },
    ],
  },
  {
    id: 'token-expiration',
    moduleId: 'm10',
    groupId: 'm10-tokens',
    title: 'Token Expiration',
    summary: 'The exp claim makes tokens die on schedule; PyJWT enforces it automatically, with optional leeway for clock skew.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 12,
    prerequisites: ['jwt', 'access-tokens'],
    related: ['token-verification', 'refresh-tokens'],
    keywords: ['exp', 'expiration', 'ExpiredSignatureError', 'leeway', 'clock skew', 'iat', 'timedelta', 'require exp'],
    learningObjectives: [
      'Set exp with timezone-aware datetimes',
      'Handle ExpiredSignatureError',
      'Use leeway and require claims',
    ],
    what:
      '**Token expiration** is the built-in "best before" date of a token. In a JWT it is the `exp` claim: a Unix timestamp (seconds since 1970-01-01 UTC). `jwt.decode()` rejects a token whose `exp` is in the past by raising `ExpiredSignatureError`.',
    why:
      'Bearer tokens can leak (logs, browser extensions, stolen laptops). Expiration limits how long a leaked token is useful and forces periodic re-checks (is the user still active? still an admin?).',
    how:
      '1. On creation: `exp = datetime.now(timezone.utc) + timedelta(minutes=15)` — PyJWT converts it to an int.\n2. On verification: PyJWT compares `exp` with the current time; expired → `ExpiredSignatureError` (a subclass of `InvalidTokenError`) → you return 401.\n3. `leeway=10` tolerates up to 10 s of clock difference between servers.\n4. `options={"require": ["exp"]}` rejects tokens that have no `exp` at all (otherwise they never expire!).',
    when:
      'Every token you issue. Typical lifetimes: access token 5–60 min; refresh token 7–30 days; email verification link 24 h; password reset link 15–60 min.',
    where:
      '`create_access_token()` sets it; `get_current_user()` relies on `jwt.decode` to enforce it; the frontend watches for 401 and refreshes.',
    analogy:
      'A parking ticket printed with a time: the warden only needs to read the time to know whether it is still valid.',
    explanation: [
      {
        heading: 'Always use timezone-aware UTC',
        body: '`datetime.utcnow()` is deprecated and naive; use `datetime.now(timezone.utc)`. A naive local time can make tokens expire hours early or late depending on the server\'s timezone.',
      },
      {
        heading: 'Expiration is not logout',
        body: 'A JWT stays valid until `exp` even if the user clicks "log out". For true logout before expiry you need a denylist (store revoked `jti`s in Redis until their `exp`), or short access tokens plus revocable refresh tokens.',
      },
    ],
    examples: [
      {
        id: 'jwt-expiry-leeway',
        title: 'exp, ExpiredSignatureError, leeway and required claims',
        language: 'python',
        filename: 'expiry.py',
        code: `from datetime import datetime, timedelta, timezone

import jwt

SECRET_KEY = "a-very-long-random-secret-of-at-least-32-bytes"
now = datetime.now(timezone.utc)

token = jwt.encode({"sub": "asha", "iat": now, "exp": now + timedelta(minutes=15)},
                   SECRET_KEY, algorithm="HS256")
claims = jwt.decode(token, SECRET_KEY, algorithms=["HS256"])
print("exp is a Unix timestamp:", type(claims["exp"]).__name__)
print("lifetime (s):", claims["exp"] - claims["iat"])

# A token that expired 5 seconds ago
old = jwt.encode({"sub": "asha", "exp": now - timedelta(seconds=5)}, SECRET_KEY, algorithm="HS256")
try:
    jwt.decode(old, SECRET_KEY, algorithms=["HS256"])
except jwt.ExpiredSignatureError as e:
    print("strict:", type(e).__name__, "-", e)

# leeway tolerates small clock differences between servers
print("with 10s leeway:", jwt.decode(old, SECRET_KEY, algorithms=["HS256"], leeway=10)["sub"])

# a token WITHOUT exp never expires — require it explicitly
forever = jwt.encode({"sub": "asha"}, SECRET_KEY, algorithm="HS256")
try:
    jwt.decode(forever, SECRET_KEY, algorithms=["HS256"], options={"require": ["exp", "sub"]})
except jwt.MissingRequiredClaimError as e:
    print("require exp:", e)`,
        lineByLine: [
          { lines: '6', text: 'Timezone-aware "now" in UTC.' },
          { lines: '8-12', text: 'A 15-minute token: `exp - iat` = 900 seconds.' },
          { lines: '15-19', text: 'An already-expired token is rejected with ExpiredSignatureError.' },
          { lines: '22', text: '`leeway=10` accepts tokens up to 10 s past expiry (clock skew between machines).' },
          { lines: '25-29', text: 'Without `exp` a JWT is valid forever — `require` makes PyJWT reject such tokens.' },
        ],
        run: 'python expiry.py',
        output: `exp is a Unix timestamp: int
lifetime (s): 900
strict: ExpiredSignatureError - Signature has expired
with 10s leeway: asha
require exp: Token is missing the "exp" claim`,
        outputNote: 'Real output (PyJWT 2.15).',
        runnable: false,
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using `datetime.now()` (naive local time) for exp.',
        why: 'The timestamp can be off by your UTC offset.',
        fix: '`datetime.now(timezone.utc)`.',
      },
      {
        mistake: 'Forgetting exp on some tokens (e.g. "remember me").',
        why: 'They are valid forever if leaked.',
        fix: 'Always set exp; require it when decoding.',
      },
      {
        mistake: 'Returning 500 on expired tokens.',
        why: 'An uncaught ExpiredSignatureError becomes an internal server error.',
        fix: 'Catch `InvalidTokenError` (parent class) and return 401.',
      },
    ],
    bestPractices: [
      'Short access tokens, longer refresh tokens.',
      'Small leeway (≤ 30 s) only if your servers\' clocks drift.',
      'Frontend: on 401, try one refresh, then send the user to login.',
    ],
    realWorld:
      'Google OAuth access tokens expire after 1 hour; client libraries refresh them automatically using a long-lived refresh token.',
    quiz: [
      {
        question: 'What does PyJWT raise for an expired token?',
        options: ['ValueError', 'ExpiredSignatureError', 'KeyError', 'Nothing'],
        answer: 1,
        explanation: 'ExpiredSignatureError (subclass of InvalidTokenError).',
      },
      {
        question: 'What is leeway for?',
        options: ['Extending tokens by days', 'Tolerating small clock differences', 'Skipping signature checks', 'Refreshing tokens'],
        answer: 1,
        explanation: 'A few seconds of leeway avoid false rejections due to clock skew.',
      },
      {
        question: 'A JWT without an exp claim…',
        options: ['Expires after 15 min by default', 'Never expires unless you require exp', 'Is invalid in all libraries', 'Expires at midnight'],
        answer: 1,
        explanation: 'Without exp there is nothing to check; require it explicitly.',
      },
    ],
  },
  {
    id: 'token-verification',
    moduleId: 'm10',
    groupId: 'm10-tokens',
    title: 'Token Verification',
    summary: 'Verify signature, algorithm, expiry and (optionally) audience and issuer — and turn every failure into a clean 401.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 18,
    prerequisites: ['jwt', 'token-expiration'],
    related: ['current-user-dependency', 'security-best-practices', 'http-exception'],
    keywords: ['jwt.decode', 'InvalidTokenError', 'InvalidSignatureError', 'DecodeError', 'algorithms', 'alg none', 'audience', 'issuer', 'verify_signature'],
    learningObjectives: [
      'List what a correct verification checks',
      'Handle PyJWT exceptions and map them to 401',
      'Avoid the "alg: none" and unverified-decode traps',
    ],
    what:
      '**Token verification** is everything the server does to decide whether an incoming token can be trusted: (1) it is a well-formed JWT, (2) it was signed with **our key** using an **allowed algorithm**, (3) it has **not expired**, (4) optional: `aud` (meant for this API) and `iss` (issued by our auth server) match, (5) the subject still exists and is active.',
    why:
      'Tokens come from the outside world and attackers can craft anything: edited payloads, tokens signed with their own key, tokens with `"alg": "none"`, expired tokens, tokens meant for a different service. Correct verification rejects all of them.',
    how:
      '1. `jwt.decode(token, SECRET_KEY, algorithms=["HS256"])` — checks format, algorithm allow-list, signature, `exp`, `nbf`.\n2. Add `audience="my-api"` and `issuer="https://auth.example.com"` when you use those claims.\n3. Catch `jwt.InvalidTokenError` (the base class of `ExpiredSignatureError`, `InvalidSignatureError`, `DecodeError`, `InvalidAlgorithmError`, `InvalidAudienceError`…) → raise `HTTPException(401, headers={"WWW-Authenticate": "Bearer"})`.\n4. Load the user from `sub`; missing or inactive → 401.',
    when:
      'On every request to a protected route — implemented once in `get_current_user`.',
    where:
      'In `get_current_user` (your own tokens) or in a dependency that verifies tokens from an identity provider using its public JWKS keys.',
    analogy:
      'A bouncer checking a ticket: is it a real ticket (format), does it have our hologram (signature), is it for tonight (exp), is it for this venue (aud), was it sold by our box office (iss)?',
    explanation: [
      {
        heading: 'Never trust an unverified decode',
        body: '`jwt.decode(token, options={"verify_signature": False})` returns the claims of *any* token, even forged ones. It is only acceptable for debugging or to read the `kid` header before choosing a key — never for authentication decisions.',
      },
      {
        heading: 'The "alg: none" attack',
        body: 'The JWT standard allows an "unsecured" algorithm `none` (no signature). Old libraries that trusted the token\'s own `alg` header could be fooled into accepting unsigned tokens. Passing an explicit `algorithms=["HS256"]` allow-list blocks this (and HS/RS confusion attacks).',
      },
      {
        heading: 'One generic error message',
        body: 'Return the same `"Could not validate credentials"` 401 for every failure. Telling attackers *why* a token failed (bad signature vs expired) helps them; log the detail server-side instead.',
      },
    ],
    examples: [
      {
        id: 'jwt-verify-failures',
        title: 'Five tokens, five outcomes',
        language: 'python',
        filename: 'verify_tokens.py',
        code: `from datetime import datetime, timedelta, timezone

import jwt
from jwt.exceptions import ExpiredSignatureError, InvalidSignatureError, InvalidTokenError

SECRET_KEY = "a-very-long-random-secret-of-at-least-32-bytes"
ALGORITHM = "HS256"


def create_token(sub: str, expires_in: timedelta) -> str:
    now = datetime.now(timezone.utc)
    return jwt.encode({"sub": sub, "iat": now, "exp": now + expires_in}, SECRET_KEY, algorithm=ALGORITHM)


def verify(token: str) -> str:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return f"OK  sub={payload['sub']}"
    except ExpiredSignatureError:
        return "REJECTED: token expired"
    except InvalidSignatureError:
        return "REJECTED: signature does not match (tampered or wrong key)"
    except InvalidTokenError as e:
        return f"REJECTED: invalid token ({type(e).__name__})"


good = create_token("asha", timedelta(minutes=15))
expired = create_token("asha", timedelta(seconds=-1))
wrong_key = jwt.encode({"sub": "asha"}, "some-other-long-secret-an-attacker-guessed!!", algorithm=ALGORITHM)
h, p, s = good.split(".")
tampered = f"{h}.{p[:-2]}xx.{s}"  # attacker edits the payload

print("valid    ->", verify(good))
print("expired  ->", verify(expired))
print("wrong key->", verify(wrong_key))
print("tampered ->", verify(tampered))
print("garbage  ->", verify("not-a-jwt"))`,
        lineByLine: [
          { lines: '4', text: 'PyJWT\'s exception hierarchy: all specific errors inherit from InvalidTokenError.' },
          { lines: '15-24', text: 'Verification with specific handling for teaching purposes. In an API you would map all of them to one 401.' },
          { lines: '27-31', text: 'Build a valid, an expired, a foreign-key-signed, a tampered and a garbage token.' },
        ],
        run: 'python verify_tokens.py',
        output: `valid    -> OK  sub=asha
expired  -> REJECTED: token expired
wrong key-> REJECTED: signature does not match (tampered or wrong key)
tampered -> REJECTED: signature does not match (tampered or wrong key)
garbage  -> REJECTED: invalid token (DecodeError)`,
        outputNote: 'Real output (PyJWT 2.15).',
      },
      {
        id: 'jwt-alg-none-aud',
        title: 'Blocking unsigned tokens and checking audience/issuer',
        language: 'python',
        filename: 'verify_more.py',
        code: `import jwt

SECRET_KEY = "a-very-long-random-secret-of-at-least-32-bytes"

# An attacker crafts an UNSIGNED token claiming to be admin
forged = jwt.encode({"sub": "admin", "role": "admin"}, key=None, algorithm="none")
print("forged token:", forged)

try:
    jwt.decode(forged, SECRET_KEY, algorithms=["HS256"])  # we only accept HS256
except jwt.InvalidTokenError as e:
    print("rejected:", type(e).__name__, "-", e)

# Peeking WITHOUT verification is possible (anyone can read a JWT!) - never trust it
print("unverified peek:", jwt.decode(forged, options={"verify_signature": False}))

# Audience / issuer checks
token = jwt.encode({"sub": "asha", "aud": "billing-api", "iss": "auth.example.com"},
                   SECRET_KEY, algorithm="HS256")
print("aud+iss ok:", jwt.decode(token, SECRET_KEY, algorithms=["HS256"],
                                audience="billing-api", issuer="auth.example.com")["sub"])
try:
    jwt.decode(token, SECRET_KEY, algorithms=["HS256"], audience="orders-api")
except jwt.InvalidAudienceError as e:
    print("wrong audience:", e)`,
        lineByLine: [
          { lines: '6-7', text: 'An unsigned token: header `{"alg": "none"}`, empty signature (note the trailing dot).' },
          { lines: '9-12', text: 'Our allow-list only contains HS256, so "none" is refused.' },
          { lines: '15', text: 'Decoding without verification shows why payloads are not secret — and why you must never trust them unverified.' },
          { lines: '18-21', text: 'A token meant for "billing-api" issued by "auth.example.com" passes both checks.' },
          { lines: '22-25', text: 'The same token presented to "orders-api" is rejected.' },
        ],
        run: 'python verify_more.py',
        output: `forged token: eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiJ9.
rejected: InvalidAlgorithmError - The specified alg value is not allowed
unverified peek: {'sub': 'admin', 'role': 'admin'}
aud+iss ok: asha
wrong audience: Audience doesn't match`,
        outputNote: 'Real output (PyJWT 2.15).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Catching only ExpiredSignatureError.',
        why: 'Other failures (bad signature, malformed token) crash the request with a 500.',
        fix: 'Catch `InvalidTokenError`, the common base class.',
      },
      {
        mistake: 'Verifying the token but not checking that the user still exists / is active.',
        why: 'Deleted or banned users keep access until their token expires.',
        fix: 'Load the user by `sub` and check `is_active` in get_current_user.',
      },
      {
        mistake: 'Using `verify_signature: False` "temporarily".',
        why: 'Anyone can then forge any identity.',
        fix: 'Never disable verification outside debugging scripts.',
      },
    ],
    bestPractices: [
      'Explicit `algorithms=[...]` allow-list, always.',
      'Map every verification failure to one generic 401 with `WWW-Authenticate: Bearer`.',
      'Check `aud`/`iss` when tokens come from an external identity provider.',
      'Require `exp` (and `sub`) claims.',
    ],
    realWorld:
      'A company runs 12 microservices behind Keycloak. Each service verifies RS256 tokens with Keycloak\'s public keys and checks `aud` equals its own name, so a token stolen from the low-risk "newsletter" service cannot be replayed against "payments".',
    quiz: [
      {
        question: 'Why must you pass `algorithms=["HS256"]` to jwt.decode?',
        options: ['For speed', 'To block tokens using other algorithms such as "none"', 'To encrypt the payload', 'It is optional decoration'],
        answer: 1,
        explanation: 'An explicit allow-list prevents algorithm-confusion and unsigned-token attacks.',
      },
      {
        question: 'Which exception class catches every PyJWT verification failure?',
        options: ['ExpiredSignatureError', 'InvalidTokenError', 'ValueError', 'HTTPException'],
        answer: 1,
        explanation: 'InvalidTokenError is the base class of all decode/verification errors.',
      },
      {
        question: 'What does the `aud` check protect against?',
        options: ['Expired tokens', 'Tokens issued for a different API being replayed here', 'Weak passwords', 'SQL injection'],
        answer: 1,
        explanation: 'Audience binds a token to its intended recipient.',
      },
    ],
  },
  {
    id: 'refresh-tokens',
    moduleId: 'm10',
    groupId: 'm10-tokens',
    title: 'Refresh Tokens',
    summary: 'A long-lived token used only to get new access tokens — with rotation and revocation so users stay logged in safely.',
    kind: 'pattern',
    difficulty: 'advanced',
    estimatedMinutes: 25,
    prerequisites: ['access-tokens', 'token-expiration', 'token-verification'],
    related: ['login-endpoint', 'security-best-practices', 'csrf-protection', 'caching-redis'],
    keywords: ['refresh token', 'rotation', 'revocation', 'jti', 'token type', 'reuse detection', 'logout', 'httpOnly cookie'],
    learningObjectives: [
      'Explain why refresh tokens exist',
      'Issue access + refresh token pairs with a type claim',
      'Implement a /refresh endpoint with rotation and reuse detection',
    ],
    what:
      'A **refresh token** is a second, **long-lived** token (days or weeks) that is never sent to normal API endpoints. Its only use is to call a `/refresh` endpoint and receive a **new short-lived access token** (and usually a new refresh token). This lets access tokens stay very short (minutes) without forcing users to type their password every 15 minutes.',
    why:
      'There is a trade-off: short access tokens are safer but annoying; long ones are convenient but dangerous if stolen. Refresh tokens get both: the frequently-sent access token expires quickly, while the rarely-sent refresh token can be stored more carefully, **revoked** server-side (logout, password change, suspicious activity), and **rotated** on each use.',
    how:
      '1. Login returns `access_token` (15 min, `type: "access"`) and `refresh_token` (7 days, `type: "refresh"`, unique `jti`).\n2. The client uses the access token until the API returns 401 (expired).\n3. The client POSTs the refresh token to `/refresh`.\n4. The server verifies it, checks `type == "refresh"`, checks its `jti` is not revoked/used, **marks it used**, and returns a new pair (**rotation**).\n5. If an already-used refresh token shows up again, someone copied it → reject (and in production revoke the whole token family / force re-login).\n6. Logout = revoke the refresh token.',
    when:
      'Apps where users expect to stay logged in for days (mobile apps, SPAs, desktop clients) while you want access tokens to be short.',
    whenNot:
      'Short-lived scripts, server-to-server API keys, or apps where users log in for one short session.',
    where:
      'Mobile apps (refresh token in Keychain/Keystore), SPAs (refresh token in an httpOnly Secure SameSite cookie scoped to `/refresh`), identity providers (Auth0, Cognito, Google OAuth).',
    analogy:
      'A season pass (refresh token) kept safe at home, and daily wristbands (access tokens) you get by showing the season pass at the gate each morning. Lose a wristband → it is useless tomorrow. Lose the season pass → report it and it is cancelled.',
    explanation: [
      {
        heading: 'Why a type claim?',
        body: 'Both tokens are signed with the same key. Without a `type` claim, a refresh token could be used as an access token (giving 7-day API access) or vice versa. Check the type in both `get_current_user` and `/refresh` (or use separate keys).',
      },
      {
        heading: 'Where to store revocation data',
        body: 'Store refresh tokens (or their `jti`) in the database or Redis with user id, expiry and a "used/revoked" flag. Lookups happen only on refresh — rare compared to normal API calls — so the cost is small. Many teams store a **hash** of opaque refresh tokens instead of JWTs.',
      },
      {
        heading: 'Logout everywhere',
        body: 'Delete/revoke all refresh tokens of the user. Existing access tokens still work until they expire (minutes) — that is the accepted trade-off of stateless access tokens.',
      },
    ],
    examples: [
      {
        id: 'refresh-token-rotation',
        title: 'Access + refresh pair with rotation and reuse detection',
        language: 'python',
        filename: 'refresh.py',
        code: `from datetime import datetime, timedelta, timezone
from typing import Annotated
from uuid import uuid4

import jwt
from fastapi import Body, FastAPI, HTTPException
from fastapi.testclient import TestClient
from jwt.exceptions import InvalidTokenError

SECRET_KEY = "f8ef586fc6f4833f3e3227e6faaf0a79362a1090db0f30ab961bb346cbf29c62"
ALGORITHM = "HS256"
ACCESS_TTL = timedelta(minutes=15)
REFRESH_TTL = timedelta(days=7)

revoked_jti: set[str] = set()  # use a DB/Redis table in real apps


def make_token(sub: str, token_type: str, ttl: timedelta) -> str:
    now = datetime.now(timezone.utc)
    claims = {"sub": sub, "type": token_type, "jti": str(uuid4()), "iat": now, "exp": now + ttl}
    return jwt.encode(claims, SECRET_KEY, algorithm=ALGORITHM)


def issue_pair(sub: str) -> dict:
    return {
        "access_token": make_token(sub, "access", ACCESS_TTL),
        "refresh_token": make_token(sub, "refresh", REFRESH_TTL),
        "token_type": "bearer",
    }


app = FastAPI()


@app.post("/login")
def login():  # password check omitted: see the login-endpoint topic
    return issue_pair("asha")


@app.post("/refresh")
def refresh(refresh_token: Annotated[str, Body(embed=True)]):
    try:
        claims = jwt.decode(refresh_token, SECRET_KEY, algorithms=[ALGORITHM])
    except InvalidTokenError:
        raise HTTPException(401, "Invalid refresh token")
    if claims.get("type") != "refresh":
        raise HTTPException(401, "Not a refresh token")
    if claims["jti"] in revoked_jti:
        raise HTTPException(401, "Refresh token already used or revoked")
    revoked_jti.add(claims["jti"])  # rotation: each refresh token works once
    return issue_pair(claims["sub"])


c = TestClient(app)
pair = c.post("/login").json()
print("login keys:", sorted(pair))
r1 = c.post("/refresh", json={"refresh_token": pair["refresh_token"]})
print("refresh #1:", r1.status_code, sorted(r1.json()))
r2 = c.post("/refresh", json={"refresh_token": pair["refresh_token"]})
print("reuse old refresh:", r2.status_code, r2.json())
r3 = c.post("/refresh", json={"refresh_token": pair["access_token"]})
print("access as refresh:", r3.status_code, r3.json())`,
        lineByLine: [
          { lines: '12-13', text: 'Two lifetimes: minutes for access, days for refresh.' },
          { lines: '15', text: 'Revocation store. An in-memory set only for the demo — use a database or Redis so it survives restarts and works across workers.' },
          { lines: '18-21', text: 'Every token gets a `type` and a unique `jti` (JWT id).' },
          { lines: '24-29', text: 'Login and refresh both return a fresh pair.' },
          { lines: '40-41', text: '`Body(embed=True)` expects JSON like `{"refresh_token": "..."}`.' },
          { lines: '42-49', text: 'Verify signature/expiry, check the type, refuse already-used tokens, then mark this one used (rotation).' },
          { lines: '56-61', text: 'First refresh works; replaying the same refresh token fails; an access token cannot be used to refresh.' },
        ],
        executionSteps: [
          'POST /login returns an access token (15 min) and a refresh token (7 days), each with its own jti.',
          'When the access token expires, the client POSTs the refresh token to /refresh.',
          'The server verifies the signature and expiry, checks `type == "refresh"` and that the jti is unused.',
          'The jti is recorded as used, and a brand-new pair is returned.',
          'If an attacker (or bug) replays the old refresh token, its jti is already recorded → 401.',
        ],
        run: 'python refresh.py',
        output: `login keys: ['access_token', 'refresh_token', 'token_type']
refresh #1: 200 ['access_token', 'refresh_token', 'token_type']
reuse old refresh: 401 {'detail': 'Refresh token already used or revoked'}
access as refresh: 401 {'detail': 'Not a refresh token'}`,
        outputNote: 'Real output (FastAPI 0.165, PyJWT 2.15). Token values are random and therefore not printed.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Accepting refresh tokens on normal API routes (no type check).',
        why: 'A stolen refresh token becomes a 7-day access token.',
        fix: 'Check the `type` claim in `get_current_user` and `/refresh`.',
      },
      {
        mistake: 'Refresh tokens that never rotate and cannot be revoked.',
        why: 'A stolen refresh token grants access for weeks with no way to stop it.',
        fix: 'Store jti/hashes server-side, rotate on use, revoke on logout/password change.',
      },
      {
        mistake: 'Storing the refresh token in localStorage.',
        why: 'Any XSS can steal the most powerful token you have.',
        fix: 'httpOnly Secure SameSite cookie (with CSRF protection) or secure OS storage on mobile.',
      },
    ],
    bestPractices: [
      'Short access tokens (≤ 15 min), refresh tokens with rotation.',
      'Detect reuse and revoke the whole session family when it happens.',
      'Revoke refresh tokens on logout, password change and role change.',
      'Scope the refresh cookie to the `/refresh` path.',
    ],
    realWorld:
      'Auth0 and Okta implement "refresh token rotation with reuse detection": if a previously used refresh token is presented, every token in that family is invalidated and the user must log in again.',
    quiz: [
      {
        question: 'What is a refresh token used for?',
        options: ['Calling every API endpoint', 'Getting a new access token', 'Hashing passwords', 'CSRF protection'],
        answer: 1,
        explanation: 'It is only exchanged at the refresh endpoint for new access tokens.',
      },
      {
        question: 'What is refresh token rotation?',
        options: ['Changing the signing algorithm daily', 'Issuing a new refresh token on each refresh and invalidating the old one', 'Rotating servers', 'Encrypting tokens'],
        answer: 1,
        explanation: 'Each refresh token works once; reuse indicates theft.',
      },
      {
        question: 'Why add a "type" claim to tokens?',
        options: ['Decoration', 'So refresh and access tokens cannot be used interchangeably', 'For Swagger UI', 'Required by PyJWT'],
        answer: 1,
        explanation: 'Both are signed with the same key; the type distinguishes their purpose.',
      },
    ],
  },
];
