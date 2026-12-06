import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'performance-optimization',
    moduleId: 'm16',
    groupId: 'm16-hardening',
    title: 'Performance Optimization',
    summary: 'Measure first, then fix the usual suspects: blocking I/O, missing indexes, connection pools, caching, serialization and compression.',
    kind: 'practice',
    difficulty: 'advanced',
    estimatedMinutes: 30,
    prerequisites: ['async-endpoints', 'production-monitoring', 'uvicorn-workers'],
    related: ['database-scaling', 'caching-redis', 'def-vs-async-def', 'redis-patterns', 'response-model'],
    keywords: ['performance', 'latency', 'throughput', 'gzip', 'GZipMiddleware', 'orjson', 'ORJSONResponse', 'connection pool', 'index', 'N+1', 'profiling', 'load testing'],
    learningObjectives: [
      'Follow a measure → find bottleneck → fix → re-measure loop',
      'Avoid blocking the event loop and use connection pooling',
      'Know that return types / response_model give fast serialization (ORJSONResponse is deprecated)',
      'Compress large responses with GZipMiddleware',
    ],
    what:
      '**Performance optimization** means making the API answer faster (lower **latency**) and handle more requests per second with the same hardware (higher **throughput**). In a typical FastAPI app, almost all time is spent *waiting*: on the database, on other APIs, on the network, not in Python itself.',
    why:
      'Slow APIs lose users and cost money (more servers). But optimizing the wrong thing wastes effort: shaving 1 ms off JSON encoding is pointless if one query takes 800 ms because of a missing index.',
    how:
      '1. **Measure**: p95 latency per route from metrics (m16 *Monitoring*), traces showing where time goes (m17 *Observability*), and a load test (Locust, k6, `hey`).\n2. **Find the bottleneck**, usually in this order:\n   - **Database**: missing indexes, N+1 queries (one query per item in a loop), fetching unused columns or rows.\n   - **Blocking calls inside `async def`** (`requests.get`, `time.sleep`, sync DB drivers): they freeze the whole event loop. Use async libraries (httpx.AsyncClient, asyncpg/psycopg async) or plain `def` endpoints (run in the thread pool).\n   - **No connection pooling**: opening a new DB/HTTP connection per request costs milliseconds; reuse an engine pool and one shared `httpx.AsyncClient` created in lifespan.\n   - **Repeated expensive work**: cache it (Redis, HTTP caching headers).\n   - **Large responses**: paginate; compress with gzip.\n3. **Fix one thing, re-measure.**\n4. **Scale out** (more workers/instances) only after the obvious waste is gone.',
    when:
      'When metrics show a real problem (latency SLO missed, CPU saturated, costs rising), or before a known traffic event.',
    whenNot:
      'Do not micro-optimize code that is not on a hot path, and do not add caching before you know the data can be slightly stale.',
    where:
      'Every production API eventually: search endpoints, dashboards with heavy aggregations, ML inference endpoints.',
    explanation: [
      {
        heading: 'JSON serialization: what is current',
        body: 'Older guides recommend `default_response_class=ORJSONResponse` for speed. In FastAPI 0.165 `ORJSONResponse` and `UJSONResponse` are **deprecated**: using them emits *"FastAPI now serializes data directly to JSON bytes via Pydantic when a return type or response model is set, which is faster and doesn’t need a custom response class."*\n\nSo the modern fast path is simply: **declare a return type or `response_model`** (e.g. `-> list[Product]`). Pydantic’s Rust core then produces the JSON bytes directly.',
      },
      {
        heading: 'Database checklist',
        body: '- Add indexes on columns used in `WHERE`, `JOIN`, `ORDER BY` (check with `EXPLAIN ANALYZE`).\n- Fix N+1 with `selectinload()` / `joinedload()` in SQLAlchemy.\n- Select only needed columns for big tables; paginate lists.\n- Size the pool: `create_engine(url, pool_size=10, max_overflow=20, pool_pre_ping=True)`. Remember: total connections = pool × workers × instances, which must stay below the database limit (consider PgBouncer).',
      },
      {
        heading: 'Other levers',
        body: '- **Workers/instances**: use all CPU cores (see *How Many Workers?*).\n- **Offload slow work** to background tasks or queues (emails, reports, ML batch jobs).\n- **HTTP caching**: `Cache-Control` and `ETag` headers let clients/CDNs skip requests entirely.\n- **Compression**: `GZipMiddleware` (or at the proxy) for large JSON; skip tiny responses.\n- **uvloop/httptools**: installed with `uvicorn[standard]` / `fastapi[standard]`; Uvicorn uses them automatically.',
      },
    ],
    examples: [
      {
        id: 'gzip-and-response-model',
        title: 'Typed return for fast serialization + gzip compression',
        language: 'python',
        filename: 'perf_app.py',
        code: `from fastapi import FastAPI
from fastapi.middleware.gzip import GZipMiddleware
from pydantic import BaseModel

app = FastAPI()
app.add_middleware(GZipMiddleware, minimum_size=1000)  # skip tiny responses


class Product(BaseModel):
    id: int
    name: str
    price: float


PRODUCTS = [Product(id=i, name=f"Product {i}", price=9.99) for i in range(500)]


@app.get("/products")
def list_products() -> list[Product]:  # return type => fast Pydantic serialization
    return PRODUCTS


@app.get("/ping")
def ping() -> dict[str, str]:
    return {"pong": "ok"}`,
        lineByLine: [
          { lines: '2', text: 'Starlette’s gzip middleware, re-exported by FastAPI.' },
          { lines: '6', text: 'Compress responses of at least 1000 bytes, only when the client sends `Accept-Encoding: gzip`.' },
          { lines: '9-12', text: 'A Pydantic model describing each item.' },
          { lines: '18-20', text: 'The return annotation tells FastAPI to validate and serialize with Pydantic straight to JSON bytes, which is the fastest built-in path.' },
          { lines: '23-25', text: 'A tiny response stays uncompressed (compression overhead is not worth it).' },
        ],
        run: 'python perf_test.py   # requests /products with and without gzip, and /ping',
        output: `uncompressed bytes: 22281
gzip bytes:         2559 gzip
/ping encoding:     none (below minimum_size)
same data:          True`,
        outputNote: 'Real TestClient output. Gzip shrank the repetitive JSON list by about 89 %. Real-world ratios depend on the data.',
      },
      {
        id: 'blocking-vs-async',
        title: 'The most common async performance bug',
        language: 'python',
        code: `import httpx
from fastapi import FastAPI

app = FastAPI()


# BAD: blocks the event loop; every other request waits ~1 s
@app.get("/bad")
async def bad():
    import time
    time.sleep(1)  # or requests.get(...), or a sync DB driver call
    return {"ok": True}


# GOOD: plain def -> FastAPI runs it in the thread pool
@app.get("/ok-sync")
def ok_sync():
    import time
    time.sleep(1)
    return {"ok": True}


# BEST for I/O: real async library, other requests keep flowing
@app.get("/good")
async def good():
    async with httpx.AsyncClient(timeout=5) as client:
        r = await client.get("https://example.com")
    return {"status": r.status_code}`,
        description: 'See m13 *def vs async def* for the full explanation. In production, create one shared `AsyncClient` in lifespan instead of one per request so connections are pooled.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Calling blocking libraries inside `async def`.',
        why: 'The event loop freezes; throughput collapses to one request at a time per worker.',
        fix: 'Use async libraries or make the endpoint a plain `def`.',
      },
      {
        mistake: 'Adding servers before checking queries.',
        why: 'A missing index costs the same on every server; you pay more for the same slowness.',
        fix: 'Profile and index first; scale afterwards.',
      },
      {
        mistake: 'Switching to ORJSONResponse for speed in new code.',
        why: 'It is deprecated in current FastAPI; a return type/response_model is already the fast path.',
        fix: 'Annotate return types or set `response_model`.',
      },
    ],
    bestPractices: [
      'Measure → change one thing → measure again.',
      'Paginate every list endpoint.',
      'Reuse connections (DB pool, shared HTTP client).',
      'Load test before launches with realistic data volumes.',
    ],
    realWorld:
      'A dashboard endpoint took 2.4 s. Tracing showed 120 small queries (N+1). Adding `selectinload` cut it to 4 queries and 180 ms; a 60-second Redis cache then brought typical responses under 20 ms.',
    quiz: [
      {
        question: 'What is usually the first thing to check for a slow endpoint?',
        options: ['JSON library', 'Database queries and indexes', 'Python version', 'Font size in /docs'],
        answer: 1,
        explanation: 'Most API time is spent waiting on I/O, usually the database.',
      },
      {
        question: 'In FastAPI 0.165, what is the recommended fast JSON path?',
        options: ['ORJSONResponse', 'UJSONResponse', 'Declaring a return type or response_model', 'json.dumps manually'],
        answer: 2,
        explanation: 'Pydantic serializes directly to JSON bytes; the custom classes are deprecated.',
      },
      {
        question: 'Why use `minimum_size` in GZipMiddleware?',
        options: ['To encrypt data', 'Compressing tiny responses costs more than it saves', 'To limit uploads', 'Required by browsers'],
        answer: 1,
        explanation: 'Small bodies are left uncompressed.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'database-backups',
    moduleId: 'm16',
    groupId: 'm16-hardening',
    title: 'Database Backups and Restore Testing',
    summary: 'pg_dump, managed automated backups and point-in-time recovery, and why an untested backup is not a backup.',
    kind: 'practice',
    difficulty: 'advanced',
    estimatedMinutes: 20,
    prerequisites: ['docker-compose', 'sqlalchemy-orm'],
    related: ['alembic-migrations', 'database-scaling', 'production-security'],
    keywords: ['backup', 'pg_dump', 'pg_restore', 'point-in-time recovery', 'PITR', 'RPO', 'RTO', 'snapshot', 'managed database'],
    learningObjectives: [
      'Create and restore a PostgreSQL logical backup with pg_dump/pg_restore',
      'Explain managed backups, snapshots and point-in-time recovery',
      'Define RPO and RTO and test restores regularly',
    ],
    what:
      'A **backup** is a copy of your data stored somewhere else so you can recover after mistakes or disasters: a bad migration, an accidental `DELETE` without `WHERE`, ransomware, a deleted volume, a cloud region outage.\n\n- **Logical backup**: `pg_dump` exports SQL/archive files (schema + data). Portable, good for small/medium databases.\n- **Physical backup / snapshots**: copies of the database files or disk; faster for large databases.\n- **Point-in-time recovery (PITR)**: base backup + continuous write-ahead log (WAL) archiving, so you can restore to any second, e.g. just before a bad deploy.',
    why:
      'Data is usually the one thing you cannot recreate. Code is in Git and servers can be rebuilt, but lost customer orders are gone forever. And a backup that has never been restored might be empty, corrupt or missing a table, which you only discover during the emergency.',
    how:
      '1. Decide targets: **RPO** (Recovery Point Objective: how much data you can lose, e.g. 5 minutes) and **RTO** (Recovery Time Objective: how long recovery may take, e.g. 1 hour).\n2. Use a **managed database** (RDS, Cloud SQL, Azure Database for PostgreSQL, Render/Railway Postgres): enable automated daily backups and PITR; set retention.\n3. Add your own periodic `pg_dump` to separate storage (another account/region, object storage with versioning) for extra safety.\n4. **Test restores** on a schedule: restore into a fresh database, run sanity queries, measure the time.\n5. Encrypt backups and restrict access; they contain all your data.',
    when:
      'Before you store any data you care about. Take an extra manual backup before risky migrations.',
    whenNot:
      'Replicas are **not** backups: a `DELETE` is replicated to them instantly. Volume snapshots without application consistency may also be unreliable for busy databases.',
    where:
      'Every production system; compliance standards (SOC 2, ISO 27001) require documented, tested backup procedures.',
    analogy:
      'A spare house key kept at a friend’s place. Useless if it is the wrong key, so try it in the lock once.',
    explanation: [
      {
        heading: 'Managed services do most of it',
        body: 'Managed PostgreSQL offerings typically provide automated backups with a retention window and point-in-time restore, which creates a **new** database instance at the chosen time. Your job: enable it, choose retention, know the restore procedure, and rehearse it. Free tiers often have limited or no backups, so **check the current plan details**.',
      },
      {
        heading: 'Automating pg_dump',
        body: 'A scheduled job (cron, a Kubernetes CronJob, GitHub Actions schedule, platform cron job) can run `pg_dump --format=custom` and upload the file to S3/GCS with versioning and lifecycle rules (e.g. keep 30 daily, 12 monthly).',
      },
    ],
    examples: [
      {
        id: 'pg-dump-restore',
        title: 'Back up and restore-test a PostgreSQL database',
        language: 'bash',
        description: 'Run against the Postgres container from the Docker Compose topic.',
        code: `# Create some data
docker compose exec -T db psql -U app -d appdb -c \\
  "CREATE TABLE notes(id serial primary key, body text); INSERT INTO notes(body) VALUES ('hello'),('world');"

# 1) Backup (custom format = compressed, restorable selectively)
docker compose exec -T db pg_dump -U app -d appdb --format=custom > backup.dump
ls -la backup.dump

# 2) Restore TEST into a brand-new database (never over production!)
docker compose exec -T db createdb -U app restore_test
docker compose exec -T db pg_restore -U app -d restore_test --no-owner < backup.dump

# 3) Verify
docker compose exec -T db psql -U app -d restore_test -c "SELECT count(*) FROM notes;"`,
        output: `CREATE TABLE
INSERT 0 2
-rw-r--r-- 1 root root 2591 Dec  5 19:55 backup.dump
 count
-------
     2
(1 row)`,
        outputNote: 'Real output (PostgreSQL 17.12 in Docker). The restored copy has both rows, so the backup works.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Storing backups on the same server/volume as the database.',
        why: 'One disk failure or deleted volume destroys both.',
        fix: 'Store backups separately (other storage, account or region).',
      },
      {
        mistake: 'Never testing restores.',
        why: 'Corrupt, incomplete or wrong-version backups are discovered only during the crisis.',
        fix: 'Schedule restore drills and record how long they take.',
      },
      {
        mistake: 'Restoring directly over the production database.',
        why: 'A mistake overwrites whatever good data remained.',
        fix: 'Restore into a new database, verify, then switch the app’s DATABASE_URL.',
      },
    ],
    bestPractices: [
      'Define RPO/RTO and choose backup frequency/PITR accordingly.',
      'Automate backups and alert when one fails.',
      'Encrypt backups and limit who can access them.',
      'Take an on-demand backup before risky migrations.',
    ],
    realWorld:
      'A developer ran a migration that dropped a column in production. Using point-in-time recovery, the team created a copy of the database as of two minutes before the deploy, extracted the lost column’s data, and restored it within 40 minutes.',
    quiz: [
      {
        question: 'Why is a read replica not a backup?',
        options: ['It is too slow', 'Mistakes like DELETE are replicated to it immediately', 'It cannot be queried', 'It costs nothing'],
        answer: 1,
        explanation: 'Replicas copy every change, including destructive ones.',
      },
      {
        question: 'RPO means…',
        options: ['How long recovery may take', 'How much data loss (time) is acceptable', 'Replica promotion order', 'Requests per operation'],
        answer: 1,
        explanation: 'Recovery Point Objective.',
      },
      {
        question: 'Best way to test a backup?',
        options: ['Check the file size', 'Restore it into a fresh database and query it', 'Open it in a text editor', 'Trust the cloud provider'],
        answer: 1,
        explanation: 'Only a restore proves a backup works.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'production-security',
    moduleId: 'm16',
    groupId: 'm16-hardening',
    title: 'Production Security Checklist',
    summary: 'HTTPS, tight CORS, trusted hosts, security headers, rate limits, secrets, optional hidden docs and dependency updates.',
    kind: 'practice',
    difficulty: 'advanced',
    estimatedMinutes: 30,
    prerequisites: ['cors', 'https-tls-certificates', 'secrets-management'],
    related: ['rate-limiting', 'password-hashing', 'jwt', 'production-configuration', 'what-is-middleware'],
    keywords: ['security', 'security headers', 'HSTS', 'CSP', 'X-Frame-Options', 'TrustedHostMiddleware', 'CORS', 'docs_url=None', 'dependabot', 'pip-audit', 'OWASP'],
    learningObjectives: [
      'Apply a practical security checklist before going live',
      'Configure strict CORS and TrustedHostMiddleware',
      'Add security headers with a middleware',
      'Decide whether to hide /docs and keep dependencies patched',
    ],
    what:
      '**Production security** is the set of protections you add once your API is reachable by anyone on the internet, including attackers and automated bots. Most breaches come from simple gaps: exposed secrets, missing authorization checks, permissive CORS, outdated libraries, verbose errors.',
    why:
      'Bots scan every public IP and domain continuously. A single unprotected admin endpoint, a leaked key or a known vulnerability in an old dependency is found in hours, not months.',
    how:
      'Checklist:\n1. **HTTPS everywhere**, HTTP redirected, HSTS enabled.\n2. **Authentication and authorization** on every non-public endpoint; check object ownership (user A must not read `/orders/{id}` of user B). This is the #1 API risk in the OWASP API Security Top 10.\n3. **CORS**: list exact frontend origins; never `"*"` together with credentials.\n4. **TrustedHostMiddleware**: reject requests with unexpected `Host` headers.\n5. **Security headers**: `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, a `Content-Security-Policy`.\n6. **Rate limiting** on login, signup and expensive endpoints (m14 *Rate limiting*).\n7. **Secrets** from a secret store; `debug` off; generic 500 messages.\n8. **Input limits**: body size at the proxy, Pydantic constraints (`max_length`), pagination limits.\n9. **Dependencies**: pin versions, run `pip-audit`/Dependabot/Renovate, update regularly; scan Docker images.\n10. **Docs**: keep `/docs` for public APIs; for internal/private APIs you may disable them in production (`docs_url=None, redoc_url=None, openapi_url=None`).\n11. **Least privilege**: non-root containers, DB users with only needed permissions, private networks for DB/Redis.',
    when:
      'Before the first public deploy, and as a recurring review (each quarter, or on major changes).',
    whenNot:
      'Hiding `/docs` is **not** a security control by itself ("security through obscurity"); endpoints must be protected anyway. Do not disable docs for a public API your customers need.',
    where:
      'Security reviews, penetration tests and compliance audits all start from lists like this; OWASP’s API Security Top 10 is the standard reference.',
    explanation: [
      {
        heading: 'Headers: proxy or app?',
        body: 'Security headers can be added at the reverse proxy (Nginx `add_header`, Caddy `header`) or in FastAPI middleware as below. Doing it in the app keeps them consistent across platforms; doing it at the proxy covers static files too. Pick one place and test it (e.g. securityheaders.com).',
      },
      {
        heading: 'Error messages',
        body: 'FastAPI already returns a generic `Internal Server Error` for unhandled exceptions; never return `str(exc)` or tracebacks to clients. Log details server-side with a request ID the client can quote to support.',
      },
      {
        heading: 'Dependency hygiene',
        body: '```bash\npip install pip-audit\npip-audit -r requirements.txt     # reports packages with known CVEs\n```\nEnable Dependabot (GitHub) or Renovate to open pull requests for updates; your CI tests tell you if the update is safe.',
      },
    ],
    examples: [
      {
        id: 'security-hardening-app',
        title: 'Strict CORS, trusted hosts, security headers, hidden docs',
        language: 'python',
        filename: 'secure_app.py',
        code: `import os

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware

IS_PROD = os.environ.get("ENVIRONMENT") == "production"

app = FastAPI(
    # Hide interactive docs in production (optional - only if the API is not public)
    docs_url=None if IS_PROD else "/docs",
    redoc_url=None if IS_PROD else "/redoc",
    openapi_url=None if IS_PROD else "/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://myapp.com"],  # exact origins, never "*" with credentials
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["api.myapp.com", "testserver"])


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'"
    return response


@app.get("/status")
def status():
    return {"ok": True}`,
        lineByLine: [
          { lines: '7', text: 'Read the environment once (in a real app, from your Settings class).' },
          { lines: '9-14', text: 'In production all three docs URLs are disabled, so they return 404. Remove this if your API is public and documented.' },
          { lines: '16-22', text: 'CORS: only the real frontend origin may call the API from a browser with cookies/credentials.' },
          { lines: '23', text: 'Reject requests whose Host header is not ours (`testserver` is TestClient’s host, so remove it in real config).' },
          { lines: '26-34', text: 'Add security headers to every response. The CSP `default-src \'none\'` suits a JSON-only API; HTML apps need a more detailed policy.' },
        ],
        run: 'python secure_test.py   # ENVIRONMENT=production',
        output: `200 {'ok': True}
strict-transport-security: max-age=63072000; includeSubDomains
x-content-type-options: nosniff
x-frame-options: DENY
/docs -> 404
bad host -> 400
allowed origin ACAO: https://myapp.com
other origin ACAO:   None`,
        outputNote: 'Real TestClient output. A request with `Host: evil.com` got 400; a browser request from https://evil.com receives no Access-Control-Allow-Origin header, so the browser blocks the response.',
      },
    ],
    commonMistakes: [
      {
        mistake: '`allow_origins=["*"]` with `allow_credentials=True`.',
        why: 'Browsers forbid this combination, and permissive CORS invites cross-site abuse.',
        fix: 'List exact origins from configuration.',
      },
      {
        mistake: 'Checking that a user is logged in but not that they own the resource.',
        why: 'Broken object-level authorization: any user can read others’ data by changing the id.',
        fix: 'Filter queries by the current user (`WHERE owner_id = current_user.id`).',
      },
      {
        mistake: 'Never updating dependencies.',
        why: 'Known vulnerabilities in old versions are easy to exploit.',
        fix: 'Automate update PRs and audits; keep tests good enough to merge them confidently.',
      },
    ],
    bestPractices: [
      'Treat the checklist as part of the definition of "done" for a launch.',
      'Rate-limit authentication endpoints.',
      'Keep DB and Redis on private networks only.',
      'Run `pip-audit` and image scanning in CI.',
    ],
    realWorld:
      'Before launch, a team runs through the checklist and finds `/admin/users` protected only by "is logged in". They add role checks, tighten CORS to the production frontend, enable Dependabot and add an IP-based rate limit on `/auth/login`.',
    quiz: [
      {
        question: 'What does `docs_url=None` do?',
        options: ['Secures all endpoints', 'Disables the Swagger UI page', 'Deletes the OpenAPI schema from memory', 'Enables HTTPS'],
        answer: 1,
        explanation: 'It removes the docs route; endpoints still need real protection. Also set openapi_url=None to hide the schema.',
      },
      {
        question: 'Which header tells browsers to always use HTTPS for your domain?',
        options: ['X-Frame-Options', 'Strict-Transport-Security', 'Content-Type', 'Referrer-Policy'],
        answer: 1,
        explanation: 'HSTS.',
      },
      {
        question: 'TrustedHostMiddleware protects against…',
        options: ['SQL injection', 'Requests with unexpected Host headers (host header attacks)', 'Slow queries', 'Expired JWTs'],
        answer: 1,
        explanation: 'It returns 400 for hosts not in the allow list.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'scalability-overview',
    moduleId: 'm16',
    groupId: 'm16-hardening',
    title: 'Scalability: Growing With Traffic',
    summary: 'Vertical vs horizontal scaling, stateless apps, autoscaling, and where the next bottleneck will appear.',
    kind: 'concept',
    difficulty: 'advanced',
    estimatedMinutes: 15,
    prerequisites: ['uvicorn-workers', 'performance-optimization'],
    related: ['horizontal-scaling', 'load-balancing', 'database-scaling', 'redis-patterns'],
    keywords: ['scalability', 'autoscaling', 'vertical scaling', 'horizontal scaling', 'stateless', 'bottleneck', 'capacity'],
    learningObjectives: [
      'Define scalability and distinguish vertical from horizontal scaling',
      'Explain why stateless processes are required for horizontal scaling',
      'Recognise the typical order of bottlenecks (app → database → everything else)',
    ],
    what:
      '**Scalability** is the ability to handle more load (users, requests, data) by adding resources, ideally without rewriting the system.\n\n- **Vertical scaling (scale up)**: a bigger machine (more CPU/RAM).\n- **Horizontal scaling (scale out)**: more machines/containers running copies of the app behind a load balancer.\n- **Autoscaling**: the platform adds/removes instances automatically based on CPU, concurrency or queue length.',
    why:
      'Traffic grows and spikes (launches, marketing emails, exam season). A system that cannot scale either falls over or must be massively over-provisioned all the time, which wastes money.',
    how:
      '1. Make the app **stateless**: no sessions, caches or uploads stored only in a process’s memory/disk (the worker counter demo shows why). Use Redis, the database and object storage.\n2. Run several instances behind a load balancer; configure autoscaling with sensible min/max limits.\n3. Watch the **database**: it is usually the next bottleneck (connections, slow queries). Use pooling, indexes, caching and read replicas (m17 *Database Scaling*).\n4. Move slow work to **queues and workers** that scale independently.\n5. Load test to find the next limit before users do.',
    when:
      'Design for statelessness from the start (it is cheap); add instances and autoscaling when metrics show you need them.',
    whenNot:
      'Do not prematurely build for millions of users: a single well-tuned instance of FastAPI with a good database handles a lot of traffic. Vertical scaling is perfectly fine until it is not.',
    where:
      'Cloud Run/Container Apps scale on concurrency, Kubernetes HPA on CPU/custom metrics, ECS service autoscaling on CPU or ALB request count.',
    explanation: [
      {
        heading: 'More in Module 17',
        body: 'This topic is the deployment-side overview. Module 17 goes deeper: *Horizontal vs Vertical Scaling* (with a stateful vs stateless demo), *Load Balancing*, *Database Scaling* (replicas, partitioning, sharding), *Message Queues* and *System Design Fundamentals*.',
      },
      {
        heading: 'Connection math when scaling out',
        body: '10 instances × 2 workers × pool_size 10 = 200 database connections. A small managed Postgres may allow only around 100. Scale the pool down per process, or add a connection pooler (PgBouncer, RDS Proxy) when scaling out.',
      },
    ],
    examples: [
      {
        id: 'autoscale-config',
        title: 'Autoscaling knobs on common platforms',
        language: 'bash',
        code: `# Google Cloud Run: scale on concurrent requests per instance
gcloud run services update orders-api --min-instances 1 --max-instances 20 --concurrency 80

# Kubernetes: scale a deployment on CPU usage
kubectl autoscale deployment orders-api --cpu-percent=70 --min=2 --max=10

# Azure Container Apps: HTTP concurrency rule
az containerapp update -n orders-api -g rg-orders --min-replicas 1 --max-replicas 10 \\
  --scale-rule-name http --scale-rule-type http --scale-rule-http-concurrency 50`,
        outputNote: 'Illustrative commands; they require the respective cloud accounts/clusters.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Storing sessions or rate-limit counters in process memory, then scaling out.',
        why: 'Each instance sees different data; users get logged out or limits are bypassed.',
        fix: 'Move shared state to Redis or the database.',
      },
      {
        mistake: 'Autoscaling without a max limit.',
        why: 'A bug or attack can scale you to a huge bill and exhaust database connections.',
        fix: 'Always set max instances and budget alerts.',
      },
    ],
    bestPractices: [
      'Stateless app processes from day one.',
      'Scale the app tier horizontally, the database carefully.',
      'Set min/max instances and alert on reaching max.',
    ],
    realWorld:
      'A ticketing API runs 2 instances normally and autoscales to 30 when sales open. Because sessions and seat locks live in Redis, any instance can serve any request, and the database is protected by a connection pooler.',
    quiz: [
      {
        question: 'Horizontal scaling means…',
        options: ['A bigger server', 'More instances behind a load balancer', 'Wider monitors', 'More database columns'],
        answer: 1,
        explanation: 'Scale out = more copies.',
      },
      {
        question: 'Why must apps be stateless to scale horizontally?',
        options: ['Stateless apps are faster to type', 'Any instance must be able to handle any request', 'Load balancers require JSON', 'Python requires it'],
        answer: 1,
        explanation: 'Requests from one user may hit different instances.',
      },
      {
        question: 'What usually becomes the bottleneck after scaling the API tier?',
        options: ['The DNS', 'The database', 'The favicon', 'HTTPS certificates'],
        answer: 1,
        explanation: 'More API instances mean more queries and connections.',
      },
    ],
  },
];
