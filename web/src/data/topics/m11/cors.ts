import type { Topic } from '../../../types/content';

const PREFLIGHT_VISUAL = {
  type: 'sequence' as const,
  title: 'A preflight request from a React app',
  caption: 'The browser asks permission (OPTIONS) before sending the real POST.',
  actors: [
    { id: 'js', label: 'React app (localhost:5173)', icon: 'Monitor', color: 'sky' as const },
    { id: 'browser', label: 'Browser', icon: 'Globe', color: 'amber' as const },
    { id: 'cors', label: 'CORSMiddleware', icon: 'Shield', color: 'lime' as const },
    { id: 'ep', label: 'POST /products', icon: 'FunctionSquare', color: 'emerald' as const },
  ],
  steps: [
    { from: 'js', to: 'browser', label: 'fetch(POST, JSON, Authorization)', detail: 'The JavaScript asks the browser to POST JSON with an Authorization header to http://localhost:8000 — a different origin.' },
    { from: 'browser', to: 'cors', label: 'OPTIONS /products', detail: 'Because the request is not "simple" (JSON body + Authorization header), the browser first sends a preflight OPTIONS request asking for permission.', payload: 'Origin: http://localhost:5173\nAccess-Control-Request-Method: POST\nAccess-Control-Request-Headers: content-type, authorization' },
    { from: 'cors', to: 'browser', label: '200 + allow headers', detail: 'CORSMiddleware answers the preflight itself (the endpoint is NOT called). The origin, method and headers are all allowed.', payload: 'access-control-allow-origin: http://localhost:5173\naccess-control-allow-methods: GET, POST\naccess-control-allow-headers: Accept, Accept-Language, Authorization, Content-Language, Content-Type\naccess-control-max-age: 600' },
    { from: 'browser', to: 'ep', label: 'POST /products', detail: 'Permission granted, so the browser now sends the real request. CORSMiddleware passes it to the endpoint.' },
    { from: 'ep', to: 'browser', label: '200 + ACAO header', detail: 'The response carries Access-Control-Allow-Origin again; the browser checks it and lets JavaScript read the body.', payload: 'access-control-allow-origin: http://localhost:5173' },
    { from: 'browser', to: 'js', label: 'response.json()', detail: 'The React app receives the data.' },
  ],
};

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'same-origin-policy',
    moduleId: 'm11',
    groupId: 'm11-cors',
    title: 'Why Browsers Block Requests: Same-Origin Policy and Preflight',
    summary: 'Browsers stop JavaScript on one origin from reading responses from another origin — unless the server opts in with CORS headers.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['what-is-a-url', 'http-headers', 'what-is-frontend'],
    related: ['cors', 'cors-origins', 'cors-allowed-methods', 'cors-allowed-headers'],
    keywords: ['same-origin policy', 'SOP', 'origin', 'preflight', 'OPTIONS', 'CORS error', 'simple request', 'blocked by CORS policy'],
    learningObjectives: [
      'Define an origin (scheme + host + port)',
      'Explain what the same-origin policy protects against',
      'Tell a simple request from one that triggers a preflight OPTIONS request',
      'Understand that the browser — not the server — enforces CORS',
    ],
    what:
      "An **origin** is the combination of **scheme + host + port** of a URL. `http://localhost:5173` and `http://localhost:8000` are **different origins** (different ports), and so are `http://myshop.com` and `https://myshop.com` (different schemes).\n\nThe **same-origin policy (SOP)** is a browser security rule: JavaScript running on a page from origin A may *send* requests to origin B, but it may **not read the response** unless origin B explicitly says \"A is allowed\". That permission system is called **CORS** (Cross-Origin Resource Sharing).",
    why:
      "Without the SOP, any website you visit could run JavaScript that calls `https://yourbank.com/api/accounts` using your logged-in cookies and read your balance. The SOP keeps one site's scripts from reading another site's data.\n\nThat protection also blocks *your own* frontend (on port 5173) from reading *your own* API (on port 8000) — so you must configure CORS on the API.",
    how:
      "1. JavaScript calls `fetch(\"http://localhost:8000/products\")` from a page on `http://localhost:5173`.\n2. The browser adds an `Origin: http://localhost:5173` header automatically.\n3. **Simple requests** (GET/HEAD/POST with only basic headers and a form-like content type) are sent directly.\n4. **Non-simple requests** — e.g. `PUT`/`DELETE`, a JSON body (`Content-Type: application/json`), or an `Authorization` header — first trigger a **preflight**: an automatic `OPTIONS` request with `Access-Control-Request-Method` and `Access-Control-Request-Headers` asking \"may I?\".\n5. The server answers with `Access-Control-Allow-*` headers. If they allow the origin/method/headers, the browser sends the real request.\n6. On the real response, the browser checks `Access-Control-Allow-Origin`. If it does not match, the browser **hides the response** from JavaScript and prints a red \"blocked by CORS policy\" error in the console.",
    when:
      'You need to think about this whenever a browser-based frontend is served from a different origin than the API: React/Vue dev servers, a separate frontend domain, a browser extension, or a third-party site using your public API.',
    whenNot:
      "CORS does **not** apply to non-browser clients: `curl`, Postman, Python `requests`/`httpx`, mobile apps and server-to-server calls ignore it completely. CORS is **not** an authentication or security mechanism for your API — it only controls which *websites* can read responses inside a browser.",
    where:
      "Every single-page-app + API project: `localhost:5173` (Vite) → `localhost:8000` (FastAPI) in development; `https://app.example.com` → `https://api.example.com` in production.",
    analogy:
      'The browser is a strict parent. Your child (JavaScript from site A) can phone anyone, but the parent only lets the child hear the answer if the person called (server B) says at the start of the call "yes, I am happy to talk to site A".',
    explanation: [
      {
        heading: 'Same origin or not?',
        body: "Compared with `http://localhost:5173`:\n\n- `http://localhost:5173/about` — **same** origin (only the path differs)\n- `http://localhost:8000` — different (port)\n- `https://localhost:5173` — different (scheme)\n- `http://127.0.0.1:5173` — different (host text differs, even though it is the same machine)",
      },
      {
        heading: 'The server still runs the request!',
        body: "For simple requests, the server **processes the request and returns 200** even for a disallowed origin — it just does not include the `Access-Control-Allow-Origin` header, so the browser hides the body. Real TestClient output from a GET sent with `Origin: https://evil.example` (not allowed):\n\n```text\n--- simple GET from unknown origin -> 200\naccess-control-allow-credentials: true\nvary: Origin\nbody: [{\"id\":1,\"name\":\"Mug\"}]\n```\n\nThat is why CORS is not a substitute for authentication: never rely on it to protect data or to stop side effects.",
      },
      {
        heading: 'Reading the browser error',
        body: "A typical console message:\n\n```text\nAccess to fetch at 'http://localhost:8000/products' from origin 'http://localhost:5173'\nhas been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present\non the requested resource.\n```\n\nIt means: the server did not list your origin. Fix it on the **server** (CORSMiddleware), not in the frontend.\n\n> A 500 crash or a wrong URL can also *look* like a CORS error if the error response lacks CORS headers. Check the Network tab for the real status code.",
      },
    ],
    visual: PREFLIGHT_VISUAL,
    examples: [
      {
        id: 'sop-fetch-js',
        title: 'The frontend side: a request that triggers a preflight',
        language: 'javascript',
        filename: 'src/api.js',
        description: 'This runs in the browser on http://localhost:5173. Because it sends JSON and an Authorization header, the browser sends an OPTIONS preflight first.',
        code: `const response = await fetch("http://localhost:8000/products", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",   // JSON -> not a "simple" request
    "Authorization": "Bearer abc123",      // custom auth header -> preflight
  },
  body: JSON.stringify({ name: "Mug" }),
});
console.log(response.status, await response.json());`,
        lineByLine: [
          { lines: '1', text: 'A cross-origin call: page origin is :5173, API origin is :8000.' },
          { lines: '4-5', text: 'A JSON content type and an Authorization header make this a non-simple request, so the browser preflights it.' },
          { lines: '9', text: 'Only runs if the server allowed the origin; otherwise fetch rejects with a TypeError and the console shows a CORS error.' },
        ],
        outputNote: 'Browser-only code; not executed here. In the Network tab you would see an OPTIONS request followed by the POST.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Trying to "fix" CORS in the frontend (e.g. adding `Access-Control-Allow-Origin` to the fetch headers or using `mode: "no-cors"`).',
        why: 'Allow headers must come from the server. `no-cors` gives you an opaque response you cannot read.',
        fix: 'Configure `CORSMiddleware` on the FastAPI side.',
      },
      {
        mistake: 'Testing with curl/Postman and concluding "CORS works".',
        why: 'These tools ignore CORS entirely; only browsers enforce it.',
        fix: 'Test from the real frontend, or send an `Origin` header with TestClient and inspect the `access-control-*` response headers.',
      },
      {
        mistake: 'Thinking CORS protects the API from attackers.',
        why: 'Any non-browser client can call the API directly, and simple requests are executed by the server even for disallowed origins.',
        fix: 'Protect data with authentication/authorization (m10). Treat CORS only as a browser read-permission.',
      },
    ],
    bestPractices: [
      'Remember: origin = scheme + host + port.',
      'Use the browser Network tab to see the OPTIONS preflight and the real status codes.',
      'Never rely on CORS for security; always authenticate requests.',
    ],
    realWorld:
      'A student builds a Vite React app on port 5173 and a FastAPI backend on port 8000. The first `fetch` fails with "blocked by CORS policy". Adding `CORSMiddleware(allow_origins=["http://localhost:5173"], ...)` on the API fixes it — no frontend change needed.',
    quiz: [
      {
        question: 'Which pair is the SAME origin?',
        options: ['http://a.com and https://a.com', 'http://a.com:80/x and http://a.com/y', 'http://a.com and http://api.a.com', 'http://localhost:3000 and http://localhost:8000'],
        answer: 1,
        explanation: 'Port 80 is the default for http, and the path does not matter. Scheme, subdomain or port differences make different origins.',
      },
      {
        question: 'Who enforces CORS?',
        options: ['The FastAPI server', 'The browser', 'The database', 'Uvicorn'],
        answer: 1,
        explanation: 'The server only sends permission headers; the browser decides whether JavaScript may read the response.',
      },
      {
        question: 'Which request triggers a preflight OPTIONS request?',
        options: ['A plain GET with no custom headers', 'A POST with Content-Type: application/json', 'Loading an <img> from another site', 'A curl command'],
        answer: 1,
        explanation: 'A JSON content type is not one of the "simple" content types, so the browser preflights the request.',
      },
      {
        question: 'An unknown origin sends a simple GET. What does the server return?',
        options: ['403 Forbidden', '400 Disallowed CORS origin', 'A normal 200 response, but without Access-Control-Allow-Origin', 'Nothing'],
        answer: 2,
        explanation: 'For simple requests CORSMiddleware lets the request through; it just omits the allow-origin header so the browser hides the body.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'cors',
    moduleId: 'm11',
    groupId: 'm11-cors',
    title: 'CORS with CORSMiddleware',
    summary: 'Configure FastAPI\'s CORSMiddleware so your frontend can call the API, and verify it with real preflight requests.',
    kind: 'tool',
    difficulty: 'intermediate',
    estimatedMinutes: 25,
    prerequisites: ['same-origin-policy', 'what-is-middleware'],
    related: ['cors-origins', 'cors-allowed-methods', 'cors-allowed-headers', 'cors-credentials', 'middleware-execution-order'],
    keywords: ['CORS', 'CORSMiddleware', 'Access-Control-Allow-Origin', 'preflight', 'OPTIONS', 'allow_origins', 'max_age', 'expose_headers'],
    learningObjectives: [
      'Add CORSMiddleware with the right options',
      'Read the access-control-* headers in real responses',
      'Explain how CORSMiddleware handles simple vs preflight requests',
      'Test CORS with TestClient by sending Origin headers',
    ],
    what:
      "**CORS** (Cross-Origin Resource Sharing) is the set of HTTP headers a server uses to tell browsers which other origins may read its responses. FastAPI re-exports Starlette's `CORSMiddleware`, which adds those headers for you and answers preflight `OPTIONS` requests automatically.",
    why:
      'Without it, every browser frontend on a different origin (your React dev server, your production web app) is blocked from reading your API\'s responses.',
    how:
      "`CORSMiddleware` looks at the `Origin` header of each request:\n\n1. **No `Origin` header** (curl, server-to-server) → passes through untouched.\n2. **Preflight** (`OPTIONS` + `Access-Control-Request-Method`) → answers **itself**, without calling your endpoint: 200 `OK` with `Access-Control-Allow-*` headers if origin, method and headers are allowed; **400** with a message like `Disallowed CORS method` if not.\n3. **Normal request** with an `Origin` → calls your endpoint, then adds `Access-Control-Allow-Origin: <origin>` (and `Vary: Origin`) to the response if the origin is allowed.\n\nOptions: `allow_origins`, `allow_origin_regex`, `allow_methods` (default only `GET`), `allow_headers`, `allow_credentials` (default `False`), `expose_headers`, `max_age` (seconds the browser may cache a preflight; default 600).",
    when:
      'Any time a browser app on another origin calls your API. Configure it once at app creation.',
    whenNot:
      'Not needed if the frontend is served from the **same origin** as the API (e.g. FastAPI serves the built HTML, or a reverse proxy puts both under `https://example.com` with `/api` routed to FastAPI). Not needed for mobile apps or backend-to-backend calls.',
    where:
      'Nearly every FastAPI project that has a separate web frontend. The origins list usually comes from an environment variable (`CORS_ORIGINS`) so dev, staging and production differ.',
    analogy:
      'CORSMiddleware is a guest list at the door of a party. The bouncer (the browser) checks if your name (origin) is on the list the host (server) handed out. For special requests (bringing a +1 = custom headers), you must ask at the door first (preflight).',
    explanation: [
      {
        heading: 'A typical configuration',
        body: "```python\napp.add_middleware(\n    CORSMiddleware,\n    allow_origins=[\"http://localhost:5173\", \"https://myshop.com\"],\n    allow_methods=[\"GET\", \"POST\"],\n    allow_headers=[\"Content-Type\", \"Authorization\"],\n    allow_credentials=True,\n    max_age=600,\n)\n```\nEach option has its own topic in this group: origins, methods, headers and credentials.",
      },
      {
        heading: 'Reading the response headers',
        body: "- `access-control-allow-origin` — which origin may read this response (echoed back when allowed).\n- `access-control-allow-methods` / `-headers` — on preflights: what may be used.\n- `access-control-allow-credentials: true` — cookies/auth may be included.\n- `access-control-max-age` — how long the browser caches the preflight answer.\n- `vary: Origin` — tells caches the response differs per origin.",
      },
      {
        heading: 'Load configuration from settings',
        body: "```python\n# .env: CORS_ORIGINS=http://localhost:5173,https://myshop.com\norigins = [o.strip() for o in settings.cors_origins.split(\",\")]\napp.add_middleware(CORSMiddleware, allow_origins=origins, ...)\n```\nSee `configuration-management` (m07).",
      },
      {
        heading: 'Order: add CORS last',
        body: 'Add `CORSMiddleware` after your other middleware so it is the **outermost** layer. Then every response — including error responses built by other middleware — gets CORS headers, and the browser shows the real error instead of a fake "CORS error".',
      },
    ],
    visual: PREFLIGHT_VISUAL,
    syntax: 'from fastapi.middleware.cors import CORSMiddleware\n\napp.add_middleware(\n    CORSMiddleware,\n    allow_origins=["https://app.example.com"],\n    allow_methods=["GET", "POST"],\n    allow_headers=["Content-Type", "Authorization"],\n    allow_credentials=True,\n)',
    examples: [
      {
        id: 'cors-testclient',
        title: 'Verify CORS with TestClient: simple requests and preflights',
        language: 'python',
        filename: 'cors_demo.py',
        description: 'We act like a browser by sending `Origin` and preflight headers, then print only the CORS-related response headers.',
        code: `from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "https://myshop.com"],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Authorization"],
    allow_credentials=True,
    max_age=600,
)


@app.get("/products")
def products():
    return [{"id": 1, "name": "Mug"}]


if __name__ == "__main__":
    from fastapi.testclient import TestClient

    client = TestClient(app)

    def show(title, r):
        print(f"--- {title} -> {r.status_code}")
        for k, v in r.headers.items():
            if k.startswith("access-control") or k == "vary":
                print(f"{k}: {v}")
        print("body:", r.text)

    show("1. simple GET from allowed origin",
         client.get("/products", headers={"Origin": "http://localhost:5173"}))
    show("2. simple GET from unknown origin",
         client.get("/products", headers={"Origin": "https://evil.example"}))
    show("3. preflight from allowed origin",
         client.options("/products", headers={
             "Origin": "http://localhost:5173",
             "Access-Control-Request-Method": "POST",
             "Access-Control-Request-Headers": "content-type, authorization",
         }))
    show("6. preflight from unknown origin",
         client.options("/products", headers={
             "Origin": "https://evil.example",
             "Access-Control-Request-Method": "GET",
         }))`,
        lineByLine: [
          { lines: '6-13', text: 'Register CORSMiddleware with two allowed origins, two methods, two headers, credentials and a 10-minute preflight cache.' },
          { lines: '26-31', text: 'Helper that prints the status, the CORS headers and the body.' },
          { lines: '33-36', text: 'Simple GETs: like a browser, we only add an `Origin` header.' },
          { lines: '37-42', text: 'A preflight: `OPTIONS` + `Access-Control-Request-Method` (+ the headers the real request will use).' },
          { lines: '43-47', text: 'A preflight from an origin that is not on the list.' },
        ],
        executionSteps: [
          'Case 1: origin allowed → endpoint runs; middleware echoes the origin in `access-control-allow-origin`.',
          'Case 2: origin unknown → endpoint STILL runs (200 + body), but no `access-control-allow-origin` header, so a browser would hide the body.',
          'Case 3: preflight → middleware answers itself with 200 "OK" and the allowed methods/headers; endpoint not called.',
          'Case 6: preflight from an unknown origin → 400 "Disallowed CORS origin" and no allow-origin header.',
        ],
        run: 'python cors_demo.py',
        output: `--- 1. simple GET from allowed origin -> 200
access-control-allow-credentials: true
access-control-allow-origin: http://localhost:5173
vary: Origin
body: [{"id":1,"name":"Mug"}]
--- 2. simple GET from unknown origin -> 200
access-control-allow-credentials: true
vary: Origin
body: [{"id":1,"name":"Mug"}]
--- 3. preflight from allowed origin -> 200
vary: Origin, Access-Control-Request-Method, Access-Control-Request-Headers, Access-Control-Request-Private-Network
access-control-allow-methods: GET, POST
access-control-max-age: 600
access-control-allow-headers: Accept, Accept-Language, Authorization, Content-Language, Content-Type
access-control-allow-credentials: true
access-control-allow-origin: http://localhost:5173
body: OK
--- 6. preflight from unknown origin -> 400
vary: Origin, Access-Control-Request-Method, Access-Control-Request-Headers, Access-Control-Request-Private-Network
access-control-allow-methods: GET, POST
access-control-max-age: 600
access-control-allow-headers: Accept, Accept-Language, Authorization, Content-Language, Content-Type
access-control-allow-credentials: true
body: Disallowed CORS origin`,
        outputNote: 'Real output, FastAPI 0.165 / Starlette 1.10. Cases 4 and 5 (disallowed method/header) are shown in the methods and headers topics.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Adding a trailing slash or path to an origin: `"http://localhost:5173/"`.',
        why: 'Origins are compared as exact strings; the browser sends `http://localhost:5173` with no slash, so it never matches.',
        fix: 'Write origins as `scheme://host[:port]` only.',
      },
      {
        mistake: 'Only allowing GET (the default) and then sending POST/PUT/DELETE from the frontend.',
        why: '`allow_methods` defaults to `("GET",)`; preflights for other methods get 400 "Disallowed CORS method".',
        fix: 'List the methods you use, e.g. `["GET", "POST", "PUT", "DELETE"]`.',
      },
      {
        mistake: 'Using `allow_origins=["*"]` together with cookies/credentials.',
        why: 'The CORS spec forbids `*` with credentials; Starlette works around it by echoing ANY origin back, which lets every website make logged-in requests.',
        fix: 'List explicit origins when `allow_credentials=True` (see the credentials topic).',
      },
    ],
    bestPractices: [
      'List explicit origins per environment, loaded from settings.',
      'Allow only the methods and headers your frontend actually uses.',
      'Add CORSMiddleware last (outermost) so error responses also get CORS headers.',
      'Use `expose_headers=["X-Process-Time", "X-Request-ID"]` if JavaScript must read custom response headers.',
      'Write a test that sends an `Origin` header and asserts `access-control-allow-origin`.',
    ],
    realWorld:
      'An e-commerce API allows `https://shop.example.com` and `https://admin.example.com` in production, plus `http://localhost:5173` only in the dev environment (via `CORS_ORIGINS` in `.env`). Its CI has a test that sends a preflight from each origin and checks the 200/400 result.',
    quiz: [
      {
        question: 'What does CORSMiddleware return for a valid preflight OPTIONS request?',
        options: ['It calls your endpoint and returns its result', '200 "OK" with Access-Control-Allow-* headers, without calling your endpoint', '204 with no headers', '405 Method Not Allowed'],
        answer: 1,
        explanation: 'Preflights are answered by the middleware itself (real output: status 200, body "OK").',
      },
      {
        question: 'What is the default `allow_methods` in Starlette\'s CORSMiddleware?',
        options: ['All methods', 'Only GET', 'GET and POST', 'None'],
        answer: 1,
        explanation: 'The default is `("GET",)`. You must list other methods explicitly or use `["*"]`.',
      },
      {
        question: 'What does `max_age=600` control?',
        options: ['Cookie lifetime', 'How long the browser may cache the preflight answer (seconds)', 'Request timeout', 'Token expiry'],
        answer: 1,
        explanation: 'It becomes the `Access-Control-Max-Age` header so the browser can skip repeated preflights for 10 minutes.',
      },
    ],
    challenge: {
      title: 'Write a CORS test',
      description: 'Using TestClient, write a test `test_cors_allows_frontend()` that sends a preflight for `PUT /items/1` from `http://localhost:5173` and asserts status 200 and the correct `access-control-allow-origin`. Configure the app so it passes.',
      hints: ['Use `client.options(...)` with `Origin` and `Access-Control-Request-Method: PUT`.', 'PUT must be in `allow_methods`.'],
      solution: `from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.testclient import TestClient

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["GET", "PUT"],
)


@app.put("/items/{item_id}")
def update_item(item_id: int):
    return {"id": item_id}


def test_cors_allows_frontend():
    client = TestClient(app)
    r = client.options(
        "/items/1",
        headers={"Origin": "http://localhost:5173", "Access-Control-Request-Method": "PUT"},
    )
    assert r.status_code == 200
    assert r.headers["access-control-allow-origin"] == "http://localhost:5173"`,
      solutionExplanation: 'The preflight succeeds only because PUT is in `allow_methods` and the origin is listed. Run it with `pytest`.',
    },
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'cors-origins',
    moduleId: 'm11',
    groupId: 'm11-cors',
    title: 'CORS Origins: allow_origins, Wildcards and Regex',
    summary: 'Decide exactly which websites may read your API: an explicit list, "*" for public APIs, or a regex for many subdomains.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 12,
    prerequisites: ['cors'],
    related: ['cors-credentials', 'configuration-management', 'same-origin-policy'],
    keywords: ['allow_origins', 'allow_origin_regex', 'wildcard', '*', 'subdomains', 'Access-Control-Allow-Origin'],
    learningObjectives: [
      'Write correct origin strings',
      'Choose between an explicit list, "*" and allow_origin_regex',
      'Avoid regex patterns that attackers can bypass',
    ],
    what:
      "`allow_origins` is the list of origins whose JavaScript may read your responses. `[\"*\"]` means any origin. `allow_origin_regex` is a regular expression for matching many origins (for example every subdomain of your site).",
    why:
      'The origin list is the core of CORS: too narrow and your frontend breaks; too wide and any website can read responses meant for your users.',
    how:
      "- With an explicit list, the middleware compares the request's `Origin` header to each entry **exactly** and echoes the origin back if it matches.\n- With `[\"*\"]` (and no credentials), it sends `Access-Control-Allow-Origin: *`.\n- With `allow_origin_regex`, the whole origin must match the pattern (Starlette uses a full match).",
    when:
      "- **Explicit list**: almost always (private APIs, logged-in users).\n- **`*`**: truly public, read-only, no-cookie APIs (open data, public docs).\n- **Regex**: many dynamic subdomains, such as preview deployments `https://pr-123.preview.myshop.com`.",
    whenNot:
      'Do not use `*` for APIs that rely on cookies or that return user-specific data. Do not write loose regexes like `.*myshop.com` that also match `evilmyshop.com`.',
    where:
      'Vercel/Netlify preview deployments (regex), public weather or open-data APIs (`*`), company dashboards (explicit list).',
    analogy:
      'An explicit list is a named guest list; `*` is "everyone welcome"; a regex is "anyone wearing a company badge".',
    examples: [
      {
        id: 'cors-origin-variants',
        title: 'Wildcard vs regex in practice',
        language: 'python',
        filename: 'cors_origins.py',
        description: 'Builds small apps with different origin rules and prints the CORS headers a browser would receive.',
        code: `from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.testclient import TestClient


def make_app(**cors):
    app = FastAPI()
    app.add_middleware(CORSMiddleware, **cors)

    @app.get("/data")
    def data():
        return {"ok": True}

    return app


public = make_app(allow_origins=["*"])
r = TestClient(public).get("/data", headers={"Origin": "https://any-site.com"})
print("allow_origins=['*'] ->", r.headers.get("access-control-allow-origin"))

regex = make_app(allow_origin_regex=r"https://.*\\.myshop\\.com")
c = TestClient(regex)
for o in ("https://admin.myshop.com", "https://myshop.com.evil.io"):
    r = c.get("/data", headers={"Origin": o})
    print("regex", o, "->", r.headers.get("access-control-allow-origin"))`,
        lineByLine: [
          { lines: '6-14', text: 'A helper that builds an app with whatever CORS options we pass.' },
          { lines: '17-19', text: 'Public API: any origin gets `*`.' },
          { lines: '21', text: 'Regex: any https subdomain of myshop.com. The dots are escaped so they match a literal ".".' },
          { lines: '23-25', text: 'A real subdomain matches; a look-alike domain that merely *starts* with "myshop.com" does not, because the whole origin must match.' },
        ],
        run: 'python cors_origins.py',
        output: `allow_origins=['*'] -> *
regex https://admin.myshop.com -> https://admin.myshop.com
regex https://myshop.com.evil.io -> None`,
        outputNote: 'Real output, Starlette 1.10.',
      },
    ],
    explanation: [
      {
        heading: 'Writing origins correctly',
        body: "- `https://myshop.com` ✔\n- `https://myshop.com/` ✘ (trailing slash)\n- `myshop.com` ✘ (no scheme)\n- `http://localhost:5173` ✔ and `http://127.0.0.1:5173` are **different** — list both if you use both.",
      },
      {
        heading: 'Environment-specific origins',
        body: "Development: `http://localhost:5173`. Staging: `https://staging.myshop.com`. Production: `https://myshop.com`. Keep them in configuration, not hard-coded, so production never accidentally allows localhost.",
      },
    ],
    commonMistakes: [
      {
        mistake: 'Unescaped dots in the regex: `https://.*.myshop.com`.',
        why: '`.` matches any character, so `https://xmyshopxcom` style tricks may pass.',
        fix: 'Escape dots: `r"https://.*\\.myshop\\.com"` and prefer specific patterns like `[a-z0-9-]+`.',
      },
      {
        mistake: 'Leaving `http://localhost:5173` in the production origin list.',
        why: 'Any developer machine (or attacker running a local page) could read responses in a logged-in browser.',
        fix: 'Load origins from environment-specific settings.',
      },
    ],
    bestPractices: [
      'Default to an explicit list of origins.',
      'Use `*` only for public, credential-free APIs.',
      'Anchor and escape regexes; test a look-alike domain to prove it fails.',
    ],
    realWorld:
      'A startup deploys every pull request to `https://pr-<number>.preview.acme.dev`. Their FastAPI staging API uses `allow_origin_regex=r"https://pr-[0-9]+\\.preview\\.acme\\.dev"` so every preview works without editing a list, while production uses a strict two-origin list.',
    quiz: [
      {
        question: 'Which origin string is written correctly?',
        options: ['https://myshop.com/', 'myshop.com', 'https://myshop.com', 'https://myshop.com/api'],
        answer: 2,
        explanation: 'An origin is scheme + host (+ port) with no trailing slash or path.',
      },
      {
        question: 'When is `allow_origins=["*"]` appropriate?',
        options: ['For a banking API with cookies', 'For a public, read-only API with no credentials', 'Always in production', 'Never'],
        answer: 1,
        explanation: 'Wildcard origins are fine for public data that any website may read and that does not use cookies.',
      },
      {
        question: 'Why did `https://myshop.com.evil.io` NOT match `https://.*\\.myshop\\.com`?',
        options: ['Regex is case-sensitive', 'The whole origin must match the pattern, and it does not end in .myshop.com', 'Because of https', 'Starlette blocks .io domains'],
        answer: 1,
        explanation: 'Starlette fully matches the origin against the regex, so trailing extra text causes a mismatch.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'cors-allowed-methods',
    moduleId: 'm11',
    groupId: 'm11-cors',
    title: 'CORS Allowed Methods',
    summary: 'allow_methods controls which HTTP methods a cross-origin page may use; the default is GET only.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 10,
    prerequisites: ['cors', 'http-methods'],
    related: ['cors-allowed-headers', 'cors-origins'],
    keywords: ['allow_methods', 'Access-Control-Allow-Methods', 'Access-Control-Request-Method', 'Disallowed CORS method', 'PUT', 'DELETE'],
    learningObjectives: [
      'Configure allow_methods for the methods your frontend uses',
      'Recognise the 400 "Disallowed CORS method" preflight response',
      'Understand what ["*"] expands to',
    ],
    what:
      "`allow_methods` lists the HTTP methods (GET, POST, PUT, PATCH, DELETE…) that browsers may use cross-origin. It is reported in the `Access-Control-Allow-Methods` header of preflight responses.",
    why:
      "When the frontend wants to `DELETE /orders/5`, the browser first asks in a preflight: `Access-Control-Request-Method: DELETE`. If DELETE is not allowed, the browser never sends the real request.",
    how:
      "1. The browser sends `OPTIONS` with `Access-Control-Request-Method: DELETE`.\n2. CORSMiddleware checks DELETE against `allow_methods`.\n3. Allowed → 200 with `Access-Control-Allow-Methods`. Not allowed → **400** body `Disallowed CORS method`.\n\nThe default is `(\"GET\",)`. `[\"*\"]` expands to every standard method.",
    when:
      'Whenever your frontend uses anything other than GET cross-origin.',
    whenNot:
      'You do not need to list `OPTIONS` yourself — preflights are handled by the middleware.',
    where:
      'CRUD admin dashboards (GET, POST, PUT/PATCH, DELETE), read-only public APIs (GET only).',
    analogy:
      'A library card that lets you read books (GET) but not donate (POST) or remove (DELETE) them, unless the librarian ticked those boxes.',
    explanation: [
      {
        heading: 'Real preflight responses',
        body: "With `allow_methods=[\"GET\", \"POST\"]`, a preflight asking for DELETE (real output):\n\n```text\n--- preflight asking for DELETE -> 400\naccess-control-allow-methods: GET, POST\naccess-control-allow-origin: http://localhost:5173\nbody: Disallowed CORS method\n```\n\nWith the defaults (only `allow_origins` set), even POST is refused:\n\n```text\npreflight POST with defaults -> 400 Disallowed CORS method\naccess-control-allow-methods: GET\n```",
      },
      {
        heading: 'What ["*"] means',
        body: "With `allow_methods=[\"*\"]`, Starlette 1.10 advertises (real output):\n\n```text\naccess-control-allow-methods: DELETE, GET, HEAD, OPTIONS, PATCH, POST, PUT, QUERY\n```\nConvenient in development; in production listing only what you use documents intent and reduces surprise.",
      },
    ],
    examples: [
      {
        id: 'cors-methods-default',
        title: 'Default allow_methods only allows GET',
        language: 'python',
        filename: 'cors_methods.py',
        description: 'An app with only `allow_origins` configured receives a preflight for POST.',
        code: `from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.testclient import TestClient

app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173"])  # everything else default


@app.post("/items")
def create_item():
    return {"created": True}


client = TestClient(app)
r = client.options("/items", headers={
    "Origin": "http://localhost:5173",
    "Access-Control-Request-Method": "POST",
})
print("preflight POST with defaults ->", r.status_code, r.text)
print("access-control-allow-methods:", r.headers["access-control-allow-methods"])`,
        lineByLine: [
          { lines: '6', text: 'Only the origin is configured; `allow_methods` keeps its default `("GET",)`.' },
          { lines: '15-18', text: 'Simulate the browser preflight for a POST.' },
        ],
        run: 'python cors_methods.py',
        output: `preflight POST with defaults -> 400 Disallowed CORS method
access-control-allow-methods: GET`,
        outputNote: 'Real output, Starlette 1.10.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Forgetting PATCH when the frontend uses partial updates.',
        why: 'Preflights for PATCH get 400 and the browser reports a CORS error.',
        fix: 'Include every method the frontend sends: `["GET", "POST", "PATCH", "DELETE"]`.',
      },
      {
        mistake: 'Thinking `allow_methods` restricts non-browser clients.',
        why: 'curl or Python clients do not send preflights; your route definitions decide which methods exist.',
        fix: 'Rely on route methods (405 Method Not Allowed) and auth for real restrictions.',
      },
    ],
    bestPractices: [
      'List methods explicitly in production.',
      'Keep the list in sync with what the frontend actually calls.',
    ],
    realWorld:
      'An admin panel\'s "Delete user" button silently failed in the browser while working in Postman. The API\'s CORS config only allowed GET and POST; adding DELETE fixed it.',
    quiz: [
      {
        question: 'A preflight asks for PUT but `allow_methods=["GET", "POST"]`. What is the response?',
        options: ['200 OK', '400 "Disallowed CORS method"', '405 Method Not Allowed', '403 Forbidden'],
        answer: 1,
        explanation: 'CORSMiddleware rejects the preflight with 400 and the body "Disallowed CORS method".',
      },
      {
        question: 'Which request header tells the server which method the real request will use?',
        options: ['Access-Control-Allow-Methods', 'Access-Control-Request-Method', 'Method', 'Allow'],
        answer: 1,
        explanation: 'The browser sends `Access-Control-Request-Method`; the server answers with `Access-Control-Allow-Methods`.',
      },
      {
        question: 'Do you need to add "OPTIONS" to allow_methods for preflights to work?',
        options: ['Yes, always', 'No, the middleware handles preflight OPTIONS itself', 'Only for POST', 'Only with credentials'],
        answer: 1,
        explanation: 'Preflight OPTIONS requests are intercepted and answered by CORSMiddleware.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'cors-allowed-headers',
    moduleId: 'm11',
    groupId: 'm11-cors',
    title: 'CORS Allowed (and Exposed) Headers',
    summary: 'allow_headers decides which request headers a cross-origin page may send; expose_headers decides which response headers JavaScript may read.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 12,
    prerequisites: ['cors', 'http-headers'],
    related: ['cors-allowed-methods', 'cors-credentials', 'timing-middleware'],
    keywords: ['allow_headers', 'expose_headers', 'Access-Control-Allow-Headers', 'Access-Control-Request-Headers', 'Authorization', 'safelisted headers', 'Disallowed CORS headers'],
    learningObjectives: [
      'Allow the custom request headers your frontend sends (e.g. Authorization, X-API-Key)',
      'Know which headers are always allowed (CORS-safelisted)',
      'Expose custom response headers to JavaScript with expose_headers',
    ],
    what:
      "`allow_headers` lists **request** headers a cross-origin page may send, such as `Authorization` or `X-API-Key`. A few *safelisted* headers are always allowed: `Accept`, `Accept-Language`, `Content-Language`, `Content-Type`.\n\n`expose_headers` lists **response** headers JavaScript may read (by default it can only read a handful of basic ones like `Content-Type`).",
    why:
      "Most real APIs need custom headers: `Authorization: Bearer <token>` for JWT auth, `X-API-Key` for API keys. If they are not allowed, the preflight fails. And if your API returns `X-Request-ID` or `X-Process-Time`, the frontend can only read them if exposed.",
    how:
      "1. The browser preflight includes `Access-Control-Request-Headers: content-type, authorization`.\n2. CORSMiddleware checks every requested header (case-insensitive) against `allow_headers` + the safelist.\n3. All allowed → 200 with `Access-Control-Allow-Headers`. Any not allowed → **400** `Disallowed CORS headers`.\n4. On normal responses, `expose_headers` becomes `Access-Control-Expose-Headers`.\n\n`allow_headers=[\"*\"]` echoes back whatever headers the browser requested.",
    when:
      'Whenever the frontend sends auth tokens, API keys, tracing ids or any non-safelisted header; and whenever it needs to read custom response headers.',
    where:
      'JWT-protected SPAs (`Authorization`), multi-tenant APIs (`X-Tenant-ID`), observability (`X-Request-ID` exposed to the frontend for support tickets).',
    analogy:
      'allow_headers is the list of items you may bring INTO the venue; expose_headers is the list of items you may take OUT with you.',
    explanation: [
      {
        heading: 'Real output: a header that is not allowed',
        body: "With `allow_headers=[\"Content-Type\", \"Authorization\"]`, a preflight asking for `x-api-key` (real output):\n\n```text\n--- preflight with a non-allowed header -> 400\naccess-control-allow-headers: Accept, Accept-Language, Authorization, Content-Language, Content-Type\naccess-control-allow-origin: http://localhost:5173\nbody: Disallowed CORS headers\n```\n\nNotice the safelisted headers were added automatically to the allowed list.",
      },
      {
        heading: 'Real output: wildcard headers and exposed headers',
        body: "With `allow_headers=[\"*\"]` and `expose_headers=[\"X-Process-Time\"]`:\n\n```text\naccess-control-allow-headers: x-api-key, x-trace-id      (preflight: echoes the requested headers)\naccess-control-expose-headers: X-Process-Time           (normal GET response)\n```",
      },
    ],
    examples: [
      {
        id: 'cors-headers-config',
        title: 'Allow Authorization and expose X-Request-ID',
        language: 'python',
        filename: 'main.py',
        description: 'A typical config for a JWT-protected SPA that also shows the request id to users for support.',
        code: `from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.testclient import TestClient

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Process-Time"],
)


@app.get("/items")
def items():
    return []


client = TestClient(app)
r = client.options("/items", headers={
    "Origin": "http://localhost:5173",
    "Access-Control-Request-Method": "DELETE",
    "Access-Control-Request-Headers": "x-api-key, x-trace-id",
})
print("preflight with '*' ->", r.status_code)
for k in ("access-control-allow-methods", "access-control-allow-headers"):
    print(f"{k}: {r.headers[k]}")
r = client.get("/items", headers={"Origin": "http://localhost:5173"})
print("access-control-expose-headers:", r.headers["access-control-expose-headers"])`,
        lineByLine: [
          { lines: '9-10', text: 'Wildcards for methods and headers — handy in development.' },
          { lines: '11', text: 'Let browser JavaScript read our custom timing header.' },
          { lines: '20-24', text: 'A preflight requesting two custom headers.' },
          { lines: '28-29', text: 'A normal GET shows the exposed header list.' },
        ],
        run: 'python main.py',
        output: `preflight with '*' -> 200
access-control-allow-methods: DELETE, GET, HEAD, OPTIONS, PATCH, POST, PUT, QUERY
access-control-allow-headers: x-api-key, x-trace-id
access-control-expose-headers: X-Process-Time`,
        outputNote: 'Real output, Starlette 1.10.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Not allowing `Authorization`, so every authenticated call fails in the browser only.',
        why: 'The preflight returns 400 "Disallowed CORS headers".',
        fix: 'Add `"Authorization"` to `allow_headers`.',
      },
      {
        mistake: 'Expecting `response.headers.get("X-Request-ID")` to work in JavaScript without `expose_headers`.',
        why: 'Browsers hide non-safelisted response headers from JavaScript.',
        fix: 'Add the header to `expose_headers`.',
      },
    ],
    bestPractices: [
      'List exact headers in production (`Content-Type`, `Authorization`, plus your custom ones).',
      'Expose only the response headers the frontend really needs.',
    ],
    realWorld:
      'A support widget shows "Reference: 7f3a9c1e" when an error happens, by reading the `X-Request-ID` response header — possible only because the API sets `expose_headers=["X-Request-ID"]`.',
    quiz: [
      {
        question: 'Which header is always allowed without listing it in allow_headers?',
        options: ['Authorization', 'X-API-Key', 'Content-Type', 'X-Request-ID'],
        answer: 2,
        explanation: 'Content-Type is CORS-safelisted (Starlette adds Accept, Accept-Language, Content-Language and Content-Type automatically).',
      },
      {
        question: 'Your frontend needs to read the `X-Process-Time` response header. What do you set?',
        options: ['allow_headers=["X-Process-Time"]', 'expose_headers=["X-Process-Time"]', 'allow_credentials=True', 'Nothing'],
        answer: 1,
        explanation: '`expose_headers` controls which response headers JavaScript can read.',
      },
      {
        question: 'A preflight requests a header that is not allowed. What happens?',
        options: ['200 with a warning', '400 "Disallowed CORS headers"', 'The header is silently dropped', '500 error'],
        answer: 1,
        explanation: 'CORSMiddleware rejects the preflight with 400.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'cors-credentials',
    moduleId: 'm11',
    groupId: 'm11-cors',
    title: 'CORS Credentials (and Why "*" Is Not Allowed With Them)',
    summary: 'allow_credentials=True lets cross-origin requests carry cookies and auth — but only safely with an explicit origin list.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['cors', 'cors-origins'],
    related: ['fastapi-cookies', 'jwt', 'refresh-tokens'],
    keywords: ['allow_credentials', 'Access-Control-Allow-Credentials', 'cookies', 'credentials include', 'withCredentials', 'wildcard credentials'],
    learningObjectives: [
      'Explain what "credentials" means in CORS',
      'Configure the frontend (credentials: "include") and the backend together',
      'Explain why "*" with credentials is forbidden by the spec — and what Starlette actually does',
    ],
    what:
      "In CORS, **credentials** are cookies, HTTP authentication and TLS client certificates. By default browsers do **not** send cookies on cross-origin `fetch` calls. To send them, the frontend sets `credentials: \"include\"` **and** the server must reply `Access-Control-Allow-Credentials: true` with a **specific** `Access-Control-Allow-Origin` (not `*`). In FastAPI: `allow_credentials=True`.",
    why:
      "Cookie-based sessions (and HttpOnly refresh-token cookies) only work cross-origin with credentials enabled. But credentials make a mistake dangerous: if *any* site may make credentialed requests, a malicious page can act as your logged-in user and read the results.",
    how:
      "1. Frontend: `fetch(url, { credentials: \"include\" })` (axios: `withCredentials: true`).\n2. The browser attaches cookies for the API domain.\n3. The server must answer with `Access-Control-Allow-Credentials: true` **and** `Access-Control-Allow-Origin: <that exact origin>`.\n4. If the server answers `Access-Control-Allow-Origin: *`, the browser refuses — the spec forbids `*` with credentials.",
    when:
      'Cookie-based authentication or HttpOnly refresh-token cookies across origins (e.g. `app.example.com` → `api.example.com`).',
    whenNot:
      'If you send JWTs in the `Authorization` header (not cookies), you usually do not need credentials at all — just allow the `Authorization` header. Keep `allow_credentials=False` unless you need cookies.',
    where:
      'Session-cookie apps, "remember me" refresh cookies, SSO setups where the API and the web app live on different subdomains.',
    analogy:
      'Credentials are your house keys. You may hand your keys to a specific, named friend — but never to "whoever asks".',
    explanation: [
      {
        heading: 'What Starlette does with "*" + credentials (real output)',
        body: "The CORS spec says `Access-Control-Allow-Origin: *` cannot be combined with credentials. Starlette 1.10 does not raise an error — instead it **echoes back whatever origin asked**:\n\n```text\nallow_origins=['*']                     : {'access-control-allow-origin': '*'}\n'*' + credentials, request from any site: {'access-control-allow-origin': 'https://any-site.com',\n                                           'access-control-allow-credentials': 'true'}\n```\n\nThat makes the browser happy — and means **every website on the internet** may make logged-in requests to your API and read the answers. Treat `allow_origins=[\"*\"]` + `allow_credentials=True` as a security bug.",
      },
      {
        heading: 'Cookies also need SameSite',
        body: 'Cross-site cookies must be set with `SameSite=None; Secure` (HTTPS) or the browser will not send them. For subdomains of the same site (`app.example.com` → `api.example.com`), `SameSite=Lax` often works because they are the same *site* (even though they are different *origins*).',
      },
    ],
    examples: [
      {
        id: 'cors-credentials-wildcard',
        title: 'Proving the "*" + credentials danger',
        language: 'python',
        filename: 'cors_credentials.py',
        description: 'Compare the headers returned to an arbitrary website with and without credentials.',
        code: `from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.testclient import TestClient


def make_app(**cors):
    app = FastAPI()
    app.add_middleware(CORSMiddleware, **cors)

    @app.get("/data")
    def data():
        return {"ok": True}

    return app


def acao(app):
    r = TestClient(app).get("/data", headers={"Origin": "https://any-site.com"})
    return {k: v for k, v in r.headers.items() if k.startswith("access-control")}


print("allow_origins=['*'] :", acao(make_app(allow_origins=["*"])))
print("'*' + credentials   :", acao(make_app(allow_origins=["*"], allow_credentials=True)))
print("explicit + creds    :", acao(make_app(allow_origins=["https://myshop.com"], allow_credentials=True)))`,
        lineByLine: [
          { lines: '6-14', text: 'Helper that builds an app with the given CORS options.' },
          { lines: '17-19', text: 'Send a request as if from https://any-site.com and keep only the CORS headers.' },
          { lines: '22', text: 'Public config: `*`, no credentials — safe for public data.' },
          { lines: '23', text: 'Dangerous config: Starlette echoes the attacker\'s origin and allows credentials.' },
          { lines: '24', text: 'Safe credentials config: an unknown origin gets no allow-origin header.' },
        ],
        run: 'python cors_credentials.py',
        output: `allow_origins=['*'] : {'access-control-allow-origin': '*'}
'*' + credentials   : {'access-control-allow-origin': 'https://any-site.com', 'access-control-allow-credentials': 'true'}
explicit + creds    : {'access-control-allow-credentials': 'true'}`,
        outputNote: 'Real output, Starlette 1.10.',
      },
      {
        id: 'cors-credentials-fetch',
        title: 'Frontend: sending cookies cross-origin',
        language: 'javascript',
        filename: 'src/api.js',
        description: 'Without `credentials: "include"` the browser would not attach the session cookie.',
        code: `const res = await fetch("https://api.myshop.com/me", {
  credentials: "include",   // send cookies for api.myshop.com
});
const me = await res.json();`,
        outputNote: 'Browser-only code; not executed here.',
      },
    ],
    commonMistakes: [
      {
        mistake: '`allow_origins=["*"], allow_credentials=True` "to make the error go away".',
        why: 'Starlette echoes any origin, so any website can perform credentialed requests as your users.',
        fix: 'List explicit origins whenever credentials are enabled.',
      },
      {
        mistake: 'Enabling `allow_credentials` on the server but forgetting `credentials: "include"` in fetch.',
        why: 'The browser still does not send cookies, so the API sees an anonymous request (401).',
        fix: 'Configure both sides.',
      },
    ],
    bestPractices: [
      'Keep `allow_credentials=False` unless you use cookies cross-origin.',
      'With credentials, always use an explicit origin list (never `*`, avoid broad regexes).',
      'Set cookies with `HttpOnly`, `Secure` and an appropriate `SameSite`.',
    ],
    realWorld:
      'A security audit of a startup API flagged `allow_origins=["*"], allow_credentials=True`. A proof-of-concept page on a random domain could read a logged-in user\'s profile. The fix was one line: an explicit list with the two company frontends.',
    quiz: [
      {
        question: 'What counts as "credentials" in CORS?',
        options: ['Only JWT tokens in JSON bodies', 'Cookies, HTTP auth and client certificates', 'API keys in query strings', 'Any POST body'],
        answer: 1,
        explanation: 'Credentials are cookies, HTTP authentication and TLS client certificates.',
      },
      {
        question: 'What does Starlette 1.10 send when allow_origins=["*"] and allow_credentials=True?',
        options: ['Access-Control-Allow-Origin: *', 'It raises an error at startup', 'It echoes the requesting origin, whatever it is', 'No CORS headers'],
        answer: 2,
        explanation: 'Real output showed the arbitrary origin echoed back with allow-credentials: true — effectively allowing every site.',
      },
      {
        question: 'Your SPA sends a JWT in the Authorization header (no cookies). Do you need allow_credentials=True?',
        options: ['Yes', 'No — just allow the Authorization header', 'Only in production', 'Only for POST'],
        answer: 1,
        explanation: 'Header-based tokens are not CORS "credentials"; you only need `Authorization` in allow_headers.',
      },
    ],
  },
];
