import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'horizontal-scaling',
    moduleId: 'm17',
    groupId: 'm17-scale',
    title: 'Horizontal vs Vertical Scaling',
    summary: 'Bigger machine or more machines? The trade-offs, and why horizontal scaling demands stateless instances.',
    kind: 'decision',
    difficulty: 'industry',
    estimatedMinutes: 20,
    prerequisites: ['scalability-overview', 'uvicorn-workers'],
    related: ['load-balancing', 'redis-patterns', 'database-scaling', 'microservices'],
    keywords: ['horizontal scaling', 'vertical scaling', 'scale out', 'scale up', 'stateless', 'sticky sessions', 'autoscaling', 'shared state'],
    learningObjectives: [
      'Compare vertical and horizontal scaling (cost, limits, availability)',
      'Demonstrate why in-memory state breaks with several instances',
      'Move state to shared stores to make instances interchangeable',
    ],
    what:
      '- **Vertical scaling (scale up)**: give one server more CPU, RAM or faster disks.\n- **Horizontal scaling (scale out)**: run more identical instances of the app and spread requests across them with a load balancer.\n\nHorizontal scaling only works if instances are **stateless**: any instance can handle any request because shared state lives outside them (database, Redis, object storage).',
    why:
      'Vertical scaling is simple but has a ceiling (the biggest machine), often needs a restart, and one machine is a single point of failure. Horizontal scaling grows almost without limit, survives instance failures, and enables autoscaling and zero-downtime rolling deploys.',
    how:
      '1. Remove in-process state: sessions → Redis/JWT, caches → Redis, uploads → S3/GCS, scheduled jobs → one dedicated scheduler.\n2. Package the app as an image; run N copies.\n3. Put a load balancer in front with health checks.\n4. Configure autoscaling on CPU, concurrency or queue depth.\n5. Watch shared dependencies (database connections!), because they do not scale out automatically.',
    when:
      '- **Vertical first** for databases and for small apps: it is simple and effective.\n- **Horizontal** for stateless API tiers, for high availability (at least 2 instances), and for spiky traffic.',
    whenNot:
      'Do not scale horizontally an app that keeps state in memory; it will behave randomly. Avoid **sticky sessions** (pinning a user to one instance) as a permanent fix: they break on instance failure and unbalance load.',
    where:
      'Every cloud platform: Cloud Run instances, ECS tasks, Kubernetes replicas, VM scale groups.',
    analogy:
      'A busy café. Vertical: hire a faster barista. Horizontal: open more counters. More counters only work if every counter can see the same orders board (shared state); if each counter kept its own paper list, customers would be lost.',
    explanation: [
      {
        heading: 'Comparison',
        body: '- **Cost curve**: big machines get disproportionately expensive; many small ones scale linearly.\n- **Availability**: one big server = single point of failure; N instances tolerate failures.\n- **Complexity**: vertical needs no code changes; horizontal needs stateless design and a load balancer.\n- **Databases**: usually scaled vertically first, then with replicas/partitioning (see *Database Scaling*).',
      },
    ],
    examples: [
      {
        id: 'stateful-vs-stateless',
        title: 'Two instances: in-memory cart vs Redis cart',
        language: 'python',
        filename: 'stateless.py',
        code: `import fakeredis
from fastapi import FastAPI
from fastapi.testclient import TestClient

shared_redis = fakeredis.FakeRedis()  # ONE Redis server that all instances talk to


def build_instance(name: str) -> FastAPI:
    """Each call = one more copy of the API (another container/VM)."""
    app = FastAPI()
    local_cart: dict[str, list[str]] = {}  # in-memory: only THIS copy sees it

    @app.post("/stateful/cart/{user}")
    def add_stateful(user: str, item: str):
        local_cart.setdefault(user, []).append(item)
        return {"instance": name, "cart": local_cart[user]}

    @app.post("/stateless/cart/{user}")
    def add_stateless(user: str, item: str):
        shared_redis.rpush(f"cart:{user}", item)
        cart = [i.decode() for i in shared_redis.lrange(f"cart:{user}", 0, -1)]
        return {"instance": name, "cart": cart}

    return app


instances = [TestClient(build_instance("api-1")), TestClient(build_instance("api-2"))]
items = ["book", "pen", "lamp"]

print("STATEFUL (memory):")
for i, item in enumerate(items):  # the load balancer alternates instances
    print(" ", instances[i % 2].post("/stateful/cart/ada", params={"item": item}).json())

print("STATELESS (Redis):")
for i, item in enumerate(items):
    print(" ", instances[i % 2].post("/stateless/cart/ada", params={"item": item}).json())`,
        lineByLine: [
          { lines: '5', text: 'One shared Redis (fakeredis here; a real Redis server in production).' },
          { lines: '8-11', text: 'Each call builds a separate app object with its own memory, like separate containers.' },
          { lines: '13-16', text: 'Stateful version: the cart lives in this instance’s dictionary.' },
          { lines: '18-22', text: 'Stateless version: the cart lives in Redis, visible to every instance.' },
          { lines: '27-36', text: 'Simulate a round-robin load balancer alternating between two instances.' },
        ],
        run: 'python stateless.py',
        output: `STATEFUL (memory):
  {'instance': 'api-1', 'cart': ['book']}
  {'instance': 'api-2', 'cart': ['pen']}
  {'instance': 'api-1', 'cart': ['book', 'lamp']}
STATELESS (Redis):
  {'instance': 'api-1', 'cart': ['book']}
  {'instance': 'api-2', 'cart': ['book', 'pen']}
  {'instance': 'api-1', 'cart': ['book', 'pen', 'lamp']}`,
        outputNote: 'Real output. With memory state, Ada’s cart "loses" items depending on which instance answers; with Redis every instance sees the full cart.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Scaling out an app with in-memory sessions or caches.',
        why: 'Users see inconsistent data depending on the instance.',
        fix: 'Externalise state first.',
      },
      {
        mistake: 'Running scheduled jobs inside every API instance.',
        why: 'With 5 instances the nightly email goes out 5 times.',
        fix: 'Run schedulers as a single separate process or use a distributed lock.',
      },
    ],
    bestPractices: [
      'At least 2 instances in production for availability.',
      'Stateless app tier; scale it horizontally.',
      'Scale databases vertically until you must do more.',
    ],
    realWorld:
      'A ticket-sale API runs 3 instances normally and autoscales to 40 for big releases. Seat holds live in Redis with TTLs, so any instance can confirm or release them.',
    quiz: [
      {
        question: 'Which is horizontal scaling?',
        options: ['Upgrading from 4 to 16 GB RAM', 'Running 6 instances behind a load balancer', 'Adding an index', 'Using a faster CPU'],
        answer: 1,
        explanation: 'Scale out = more instances.',
      },
      {
        question: 'Why did the stateful cart lose items?',
        options: ['A Redis bug', 'Each instance kept its own in-memory cart', 'The load balancer dropped requests', 'TestClient caches'],
        answer: 1,
        explanation: 'State must be shared for interchangeable instances.',
      },
      {
        question: 'A drawback of vertical scaling is…',
        options: ['Needs stateless code', 'A hard upper limit and a single point of failure', 'Requires a load balancer', 'Cannot run Python'],
        answer: 1,
        explanation: 'There is a biggest machine, and it can fail.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'load-balancing',
    moduleId: 'm17',
    groupId: 'm17-scale',
    title: 'Load Balancing',
    summary: 'Spread requests across healthy instances with round robin, least connections and health checks.',
    kind: 'concept',
    difficulty: 'industry',
    estimatedMinutes: 20,
    prerequisites: ['horizontal-scaling', 'reverse-proxy', 'health-checks'],
    related: ['nginx-reverse-proxy', 'api-gateway', 'deploy-aws'],
    keywords: ['load balancer', 'round robin', 'least connections', 'L4', 'L7', 'ALB', 'NLB', 'health check', 'nginx upstream', 'sticky sessions'],
    learningObjectives: [
      'Explain what a load balancer does and L4 vs L7',
      'Compare round robin, least connections and hashing algorithms',
      'Configure an Nginx upstream with multiple servers',
    ],
    what:
      'A **load balancer** is a component that receives incoming traffic and distributes it across multiple backend instances, skipping unhealthy ones.\n\n- **Layer 4 (transport)**: balances TCP connections without understanding HTTP (fast; AWS NLB).\n- **Layer 7 (application)**: understands HTTP, so it can route by path/host/header, terminate TLS and add headers (AWS ALB, Nginx, Envoy, Google Cloud Load Balancing).',
    why:
      'It is what makes horizontal scaling and high availability work: more instances share the load, failed instances are removed automatically, and deploys can replace instances one by one without downtime.',
    how:
      '1. Clients connect to the load balancer’s address (DNS points to it).\n2. It keeps a pool of backends and health-checks them (e.g. GET /ready every 10 s).\n3. For each request/connection it picks a healthy backend using an algorithm:\n   - **Round robin**: take turns.\n   - **Least connections**: pick the backend with the fewest active requests (better when request durations vary).\n   - **Weighted**: send more to bigger instances or a canary percentage.\n   - **Hash (IP or key)**: same client → same backend (stickiness, cache locality).\n4. It forwards the request (adding X-Forwarded-* headers) and relays the response.',
    when:
      'Whenever you run more than one instance, which in production should be always for availability.',
    whenNot:
      'On managed platforms (Cloud Run, App Runner, Render) load balancing is built in; you do not configure one yourself. Avoid relying on sticky sessions to hide state problems.',
    where:
      'Cloud LBs (AWS ALB/NLB, Google Cloud Load Balancing, Azure Load Balancer/Application Gateway), Nginx/HAProxy/Envoy, Kubernetes Services and Ingress controllers.',
    analogy:
      'A host at a busy restaurant seating guests: tables (servers) take turns, the host prefers the waiter with the fewest tables, and never seats anyone at a closed section (unhealthy).',
    explanation: [
      {
        heading: 'Nginx upstream with several instances',
        body: '```nginx\nupstream fastapi_app {\n    least_conn;\n    server 10.0.1.10:8000 max_fails=3 fail_timeout=30s;\n    server 10.0.1.11:8000 max_fails=3 fail_timeout=30s;\n    server 10.0.1.12:8000 backup;\n}\n```\n`least_conn` picks the least busy server; `max_fails` marks a server down after failures (open-source Nginx uses passive checks); `backup` is used only when others are down.',
      },
      {
        heading: 'The load balancer is not a single point of failure',
        body: 'Cloud load balancers are themselves distributed and redundant. If you run your own (Nginx/HAProxy), use at least two with a floating IP or DNS failover.',
      },
    ],
    examples: [
      {
        id: 'lb-algorithms',
        title: 'Load-balancing algorithms in a few lines',
        language: 'python',
        filename: 'lb.py',
        runnable: true,
        code: `import itertools
from collections import Counter

servers = ["api-1:8000", "api-2:8000", "api-3:8000"]

# --- Round robin: take turns ---
rr = itertools.cycle(servers)
print("round robin:", [next(rr) for _ in range(6)])

# --- Least connections: pick the server with fewest active requests ---
active = {"api-1:8000": 12, "api-2:8000": 3, "api-3:8000": 7}
print("least connections picks:", min(active, key=active.get))

# --- Health-aware: skip servers whose health check failed ---
healthy = {"api-1:8000": True, "api-2:8000": False, "api-3:8000": True}
rr_healthy = itertools.cycle([s for s in servers if healthy[s]])
print("healthy only:", Counter(next(rr_healthy) for _ in range(100)))`,
        lineByLine: [
          { lines: '7-8', text: 'Round robin cycles through the list.' },
          { lines: '11-12', text: 'Least connections chooses the minimum active count.' },
          { lines: '15-17', text: 'Unhealthy api-2 is excluded; traffic splits evenly between the rest.' },
        ],
        output: `round robin: ['api-1:8000', 'api-2:8000', 'api-3:8000', 'api-1:8000', 'api-2:8000', 'api-3:8000']
least connections picks: api-2:8000
healthy only: Counter({'api-1:8000': 50, 'api-3:8000': 50})`,
        outputNote: 'Real output (Python 3.13). Real load balancers do this per request/connection with live health data.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Health check that always returns 200 even when the DB is down.',
        why: 'The balancer keeps sending traffic to broken instances.',
        fix: 'Use a readiness check that verifies critical dependencies.',
      },
      {
        mistake: 'Forgetting that the app now sees the LB as the client.',
        why: 'All requests appear to come from one IP; rate limiting and logs break.',
        fix: 'Trust X-Forwarded-For from the LB (--proxy-headers, --forwarded-allow-ips).',
      },
    ],
    bestPractices: [
      'Use least-connections when request durations vary a lot.',
      'Enable connection draining so deploys finish in-flight requests.',
      'Terminate TLS at the load balancer; keep backends private.',
    ],
    realWorld:
      'An AWS ALB routes `/api/*` to an ECS service of FastAPI tasks and `/*` to a static frontend, health-checks `/ready`, and drains tasks for 30 seconds during deploys.',
    quiz: [
      {
        question: 'An L7 load balancer can…',
        options: ['Only forward TCP packets', 'Route by URL path or host and terminate TLS', 'Replace the database', 'Compile Python'],
        answer: 1,
        explanation: 'It understands HTTP.',
      },
      {
        question: 'Least connections is better than round robin when…',
        options: ['All requests take the same time', 'Request durations vary widely', 'There is one server', 'Never'],
        answer: 1,
        explanation: 'It avoids piling onto busy servers.',
      },
      {
        question: 'What happens to an instance failing its health check?',
        options: ['It gets more traffic', 'It is removed from rotation until healthy', 'The LB shuts down', 'DNS changes'],
        answer: 1,
        explanation: 'Health-aware routing.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'database-scaling',
    moduleId: 'm17',
    groupId: 'm17-scale',
    title: 'Database Scaling: Indexes, Replicas, Partitioning, Sharding',
    summary: 'The usual order: optimise queries and indexes, pool connections, cache, add read replicas, partition, and only then shard.',
    kind: 'decision',
    difficulty: 'industry',
    estimatedMinutes: 30,
    prerequisites: ['sqlalchemy-orm', 'performance-optimization', 'horizontal-scaling'],
    related: ['redis-patterns', 'distributed-systems-fundamentals', 'database-backups', 'system-design-fundamentals'],
    keywords: ['database scaling', 'index', 'EXPLAIN', 'read replica', 'replication lag', 'partitioning', 'sharding', 'connection pooling', 'PgBouncer', 'CQRS'],
    learningObjectives: [
      'Show the effect of an index with EXPLAIN',
      'Route reads to replicas and writes to the primary in FastAPI',
      'Distinguish partitioning from sharding',
      'Choose the least complex step that solves the problem',
    ],
    what:
      'The database is usually the first real bottleneck of a growing backend. Scaling techniques, from simplest to hardest:\n\n1. **Query optimisation and indexes**: an **index** is a sorted lookup structure (usually a B-tree) that lets the database find rows without scanning the whole table.\n2. **Connection pooling** (SQLAlchemy pool, PgBouncer): reuse connections.\n3. **Caching** hot reads in Redis.\n4. **Vertical scaling**: a bigger database server.\n5. **Read replicas**: copies of the primary that serve read-only queries (asynchronous replication, so slightly behind).\n6. **Partitioning**: splitting one large table into pieces (e.g. by month) *inside one database*; queries touch only relevant partitions.\n7. **Sharding**: splitting data across *multiple database servers* by a shard key (e.g. `customer_id`); each shard holds a subset.',
    why:
      'Each step multiplies capacity, but complexity rises sharply at the end. Many teams shard prematurely when an index or a cache would have solved the problem; others ignore indexes and buy ever-bigger servers.',
    how:
      '- **Indexes**: find slow queries (`pg_stat_statements`, slow query log, traces), run `EXPLAIN ANALYZE`, add indexes on filtered/joined/sorted columns. Indexes speed reads but slow writes slightly and use disk.\n- **Replicas**: two engines in SQLAlchemy (primary and replica); write endpoints use the primary session, read-heavy endpoints use the replica session. Handle **replication lag**: read-after-write flows should read from the primary.\n- **Partitioning** (PostgreSQL declarative partitioning): `CREATE TABLE events (...) PARTITION BY RANGE (created_at)`; old partitions can be dropped instantly.\n- **Sharding**: the application (or a layer like Citus/Vitess) routes each query by shard key. Cross-shard joins and transactions become hard; resharding is painful.',
    when:
      'Follow the order above and move to the next step only when measurements show the current one is exhausted.',
    whenNot:
      'Do not shard a database that fits on one server, which is the vast majority of applications. Do not add replicas to fix write bottlenecks (replicas only help reads). Do not add an index for every column.',
    where:
      'Managed Postgres offerings (RDS/Aurora, Cloud SQL/AlloyDB, Azure Flexible Server) provide replicas with a click; Citus (Postgres) and Vitess (MySQL) provide sharding; distributed SQL databases (CockroachDB, YugabyteDB, Spanner) shard automatically.',
    analogy:
      'A library. An index is the catalogue. Replicas are photocopies of popular books in several reading rooms (reading only). Partitioning is shelving by year inside one building. Sharding is splitting the collection across several buildings by author surname: big capacity, but a question spanning all authors means visiting every building.',
    explanation: [
      {
        heading: 'Partitioning vs sharding',
        body: '- **Partitioning**: one database server, one logical table split into physical parts. Transparent to the application. Helps big tables (time-series, logs) and retention.\n- **Sharding**: many servers, the application or middleware must know where data lives. Helps when a single server cannot hold the data or write load.',
      },
      {
        heading: 'Connection limits',
        body: 'PostgreSQL connections are relatively heavy. With many API instances, put **PgBouncer** (or RDS Proxy / built-in poolers) between the app and the database, and keep per-process pools small.',
      },
      {
        heading: 'CQRS in one sentence',
        body: '*Command Query Responsibility Segregation* separates the write model from read models (e.g. denormalised tables or a search index updated by events) when read patterns differ greatly from write patterns. Powerful, but adds eventual consistency; use it only where needed.',
      },
    ],
    examples: [
      {
        id: 'index-explain',
        title: 'The effect of one index (SQLite, 500k rows)',
        language: 'python',
        filename: 'index_demo.py',
        code: `import sqlite3
import time

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER, total REAL)")
db.executemany(
    "INSERT INTO orders (customer_id, total) VALUES (?, ?)",
    ((i % 50_000, i * 0.5) for i in range(500_000)),
)

QUERY = "SELECT count(*), sum(total) FROM orders WHERE customer_id = 4242"


def run(label: str) -> None:
    plan = db.execute("EXPLAIN QUERY PLAN " + QUERY).fetchone()[-1]
    start = time.perf_counter()
    for _ in range(20):
        db.execute(QUERY).fetchone()
    ms = (time.perf_counter() - start) / 20 * 1000
    print(f"{label:<13} {ms:7.3f} ms/query  plan: {plan}")


run("no index")
db.execute("CREATE INDEX ix_orders_customer_id ON orders (customer_id)")
run("with index")`,
        lineByLine: [
          { lines: '4-9', text: 'Build an in-memory table with 500,000 orders for 50,000 customers.' },
          { lines: '11', text: 'A typical "orders of one customer" query.' },
          { lines: '14-20', text: 'Show the query plan and the average time over 20 runs.' },
          { lines: '23-25', text: 'Measure, add an index on the filtered column, measure again. In SQLAlchemy: `mapped_column(index=True)` + an Alembic migration.' },
        ],
        run: 'python index_demo.py',
        output: `no index       13.205 ms/query  plan: SCAN orders
with index      0.005 ms/query  plan: SEARCH orders USING INDEX ix_orders_customer_id (customer_id=?)`,
        outputNote: 'Real output (SQLite 3 in Python 3.13). The plan changed from a full table SCAN to an index SEARCH; on this machine the query became roughly 2,600× faster. Absolute numbers vary; PostgreSQL’s `EXPLAIN ANALYZE` shows the same idea (Seq Scan → Index Scan).',
      },
      {
        id: 'read-replica-routing',
        title: 'Routing writes to the primary and reads to a replica',
        language: 'python',
        filename: 'replicas.py',
        code: `from typing import Annotated

from fastapi import Depends, FastAPI
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

# In production these would be two different PostgreSQL hosts, e.g.
#   PRIMARY_URL = "postgresql+psycopg://app@db-primary:5432/app"
#   REPLICA_URL = "postgresql+psycopg://app@db-replica:5432/app"
primary = create_engine("sqlite:///./primary.db", pool_size=10, max_overflow=20)
replica = create_engine("sqlite:///./replica.db", pool_size=10, max_overflow=20)

WriteSession = sessionmaker(bind=primary)
ReadSession = sessionmaker(bind=replica)


def get_write_db():
    with WriteSession() as session:
        yield session


def get_read_db():
    with ReadSession() as session:
        yield session


app = FastAPI()


@app.post("/notes")
def create_note(db: Annotated[Session, Depends(get_write_db)]):
    return {"handled_by": db.get_bind().url.database}  # writes -> primary


@app.get("/notes")
def list_notes(db: Annotated[Session, Depends(get_read_db)]):
    return {"handled_by": db.get_bind().url.database}  # reads -> replica`,
        lineByLine: [
          { lines: '10-11', text: 'Two engines, each with its own connection pool (`pool_size` + `max_overflow` bound the connections per process).' },
          { lines: '13-14', text: 'One session factory per role.' },
          { lines: '17-24', text: 'Two dependencies: endpoints declare whether they need write or read access.' },
          { lines: '30-37', text: 'The endpoints report which database served them, to prove the routing.' },
        ],
        run: 'python replicas_test.py',
        output: `POST /notes -> {'handled_by': './primary.db'}
GET  /notes -> {'handled_by': './replica.db'}`,
        outputNote: 'Real TestClient output (SQLite files stand in for two PostgreSQL servers; SQLite has no replication, which the database server handles in reality).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Reading from a replica immediately after writing to the primary.',
        why: 'Replication lag means the new row may not be there yet ("my order disappeared").',
        fix: 'Read-your-writes from the primary, or tolerate lag in the UI.',
      },
      {
        mistake: 'Sharding before trying indexes, caching and a bigger server.',
        why: 'Huge permanent complexity for a problem with cheaper fixes.',
        fix: 'Follow the scaling order and measure at each step.',
      },
      {
        mistake: 'Indexing every column.',
        why: 'Each index slows writes and uses storage; unused ones are pure cost.',
        fix: 'Index based on real query patterns; remove unused indexes.',
      },
    ],
    bestPractices: [
      'Measure slow queries continuously (pg_stat_statements, traces).',
      'Keep per-process pools small; add PgBouncer when scaling out.',
      'Partition big time-series tables; archive old data.',
      'Pick shard keys that keep related data together and spread load evenly.',
    ],
    realWorld:
      'An analytics SaaS hit 90 % CPU on its primary. Adding three composite indexes cut CPU to 40 %; moving dashboard queries to a read replica gave further headroom; monthly partitioning of the events table made deleting old data instant. Two years later they still have not needed sharding.',
    quiz: [
      {
        question: 'What should usually be tried first for a slow query?',
        options: ['Sharding', 'Analysing it with EXPLAIN and adding an appropriate index', 'A new database engine', 'More API instances'],
        answer: 1,
        explanation: 'Cheapest and often most effective.',
      },
      {
        question: 'Read replicas help with…',
        options: ['Write-heavy workloads', 'Read-heavy workloads', 'Schema migrations', 'Backups only'],
        answer: 1,
        explanation: 'All writes still go to the primary.',
      },
      {
        question: 'Partitioning vs sharding?',
        options: ['Same thing', 'Partitioning splits a table within one database; sharding splits data across servers', 'Sharding is within one server', 'Partitioning needs multiple servers'],
        answer: 1,
        explanation: 'Sharding distributes across machines.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'api-gateway',
    moduleId: 'm17',
    groupId: 'm17-scale',
    title: 'API Gateways',
    summary: 'One front door for many services: routing, authentication, rate limits and request enrichment at the edge.',
    kind: 'concept',
    difficulty: 'industry',
    estimatedMinutes: 20,
    prerequisites: ['microservices', 'reverse-proxy', 'api-keys'],
    related: ['load-balancing', 'rate-limiting', 'logging-architecture', 'deploy-aws'],
    keywords: ['api gateway', 'edge', 'Kong', 'Tyk', 'AWS API Gateway', 'Apigee', 'Envoy', 'BFF', 'backend for frontend', 'routing'],
    learningObjectives: [
      'Explain what an API gateway does beyond a reverse proxy',
      'Build a tiny gateway in FastAPI to see the mechanics',
      'Know common products and the BFF pattern',
    ],
    what:
      'An **API gateway** is a server that sits between clients and your backend services and acts as the **single entry point** for the API. On top of reverse-proxy routing it handles cross-cutting concerns: **authentication** (API keys, JWT validation), **rate limiting and quotas**, request/response transformation, request IDs, logging/metrics, caching, and sometimes API versioning and developer portals.',
    why:
      'With many services, clients should not know every service address, and each service should not re-implement API-key checks and rate limits. The gateway centralises these concerns, hides internal topology (you can split or merge services without changing clients) and provides one place for policies.',
    how:
      '1. A client calls `https://api.example.com/orders` with an API key.\n2. The gateway authenticates the key/JWT and applies rate limits.\n3. It matches a route (`/orders/*` → orders-service) and forwards the request, adding headers like `X-Request-ID` and `X-User`.\n4. The internal service trusts these headers (it is only reachable from the gateway) and responds.\n5. The gateway returns the response, recording metrics and logs.',
    when:
      'Several backend services behind one public API; public APIs with keys/quotas for third parties; mobile/web clients needing a stable entry point.',
    whenNot:
      'A single FastAPI monolith does not need a separate gateway product; its own middleware and dependencies (auth, rate limiting) plus a load balancer are enough. Avoid putting business logic in the gateway; it becomes a hidden monolith.',
    where:
      'Managed: AWS API Gateway, Google API Gateway/Apigee, Azure API Management. Self-hosted: Kong, Tyk, KrakenD, Envoy-based gateways, Traefik, NGINX. The **Backend-for-Frontend (BFF)** pattern adds one gateway per client type (web BFF, mobile BFF) that aggregates data for that client.',
    analogy:
      'The reception of a large office building: visitors show ID once (authentication), get a badge (headers), are directed to the right floor (routing), and reception limits how many visitors per company come in at once (rate limiting).',
    explanation: [
      {
        heading: 'Gateway vs load balancer vs service mesh',
        body: '- **Load balancer**: spreads traffic across instances of one service.\n- **API gateway**: north-south traffic (clients → system), API-level policies.\n- **Service mesh** (Istio, Linkerd): east-west traffic (service → service), mTLS, retries, telemetry via sidecars/proxies.',
      },
    ],
    examples: [
      {
        id: 'mini-gateway',
        title: 'A tiny gateway in FastAPI (for understanding, not production)',
        language: 'python',
        filename: 'gateway.py',
        code: `import uuid

import httpx
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import Response

# --- two internal services (normally separate deployments) ---
users_svc = FastAPI()
orders_svc = FastAPI()


@users_svc.get("/users/{uid}")
def user(uid: int, request: Request):
    return {"service": "users", "uid": uid, "request_id": request.headers.get("x-request-id")}


@orders_svc.get("/orders")
def orders(request: Request):
    return {"service": "orders", "caller": request.headers.get("x-user")}


# --- the gateway: one public entry point ---
ROUTES = {  # path prefix -> upstream (URLs like http://users:8000 in real life)
    "/users": httpx.ASGITransport(app=users_svc),
    "/orders": httpx.ASGITransport(app=orders_svc),
}
API_KEYS = {"key-123": "ada"}

gateway = FastAPI()


@gateway.api_route("/{path:path}", methods=["GET", "POST", "PUT", "PATCH", "DELETE"])
async def proxy(path: str, request: Request):
    user = API_KEYS.get(request.headers.get("x-api-key", ""))
    if user is None:  # 1) authenticate once, at the edge
        raise HTTPException(status_code=401, detail="Invalid API key")
    prefix = "/" + path.split("/")[0]
    transport = ROUTES.get(prefix)  # 2) route by path prefix
    if transport is None:
        raise HTTPException(status_code=404, detail="No such service")
    headers = {"x-request-id": uuid.uuid4().hex[:8], "x-user": user}  # 3) enrich
    async with httpx.AsyncClient(transport=transport, base_url="http://upstream", timeout=5) as client:
        upstream = await client.request(
            request.method, "/" + path, params=request.query_params,
            content=await request.body(), headers=headers,
        )
    return Response(upstream.content, status_code=upstream.status_code,
                    media_type=upstream.headers.get("content-type"))`,
        lineByLine: [
          { lines: '8-19', text: 'Two internal services. They trust `x-request-id` and `x-user` headers because only the gateway can reach them.' },
          { lines: '23-27', text: 'Routing table and API keys (in reality: service discovery/config and a key store).' },
          { lines: '32', text: 'A catch-all route that accepts any path and method.' },
          { lines: '34-36', text: 'Authenticate once at the edge.' },
          { lines: '37-40', text: 'Pick the upstream by the first path segment.' },
          { lines: '41', text: 'Enrich the request with a request ID and the authenticated user.' },
          { lines: '42-48', text: 'Forward the request with a timeout and relay the upstream response unchanged. ASGITransport keeps the demo in-process; real gateways use network URLs.' },
        ],
        run: 'python gateway_test.py',
        output: `200 {'service': 'users', 'uid': 7, 'request_id': '527a6a1c'}
200 {'service': 'orders', 'caller': 'ada'}
401 {'detail': 'Invalid API key'}
404 {'detail': 'No such service'}`,
        outputNote: 'Real TestClient output; the request ID is random. Use a real gateway product in production; this only shows the mechanics.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Internal services also reachable directly from the internet.',
        why: 'Attackers bypass gateway auth and forge `X-User` headers.',
        fix: 'Network-isolate services; accept traffic only from the gateway (or verify a signed token).',
      },
      {
        mistake: 'Business logic creeping into gateway configuration.',
        why: 'Hard to test and version; the gateway becomes a bottleneck team.',
        fix: 'Keep gateways to cross-cutting policies.',
      },
    ],
    bestPractices: [
      'Authenticate and rate-limit at the edge; authorise in services.',
      'Generate request IDs at the gateway.',
      'Keep gateway config in Git (declarative).',
    ],
    realWorld:
      'A fintech exposes a partner API through Kong: partners get API keys with quotas, Kong validates keys and JWTs, adds a request ID and routes `/accounts` and `/payments` to separate FastAPI services in a private Kubernetes network.',
    quiz: [
      {
        question: 'Which concern typically belongs in an API gateway?',
        options: ['Calculating discounts', 'API key validation and rate limiting', 'Database migrations', 'Rendering HTML templates'],
        answer: 1,
        explanation: 'Cross-cutting edge concerns.',
      },
      {
        question: 'Does a single FastAPI monolith need a separate gateway product?',
        options: ['Always', 'Usually not; middleware plus a load balancer suffice', 'Only with SQLite', 'Only on Fridays'],
        answer: 1,
        explanation: 'Gateways shine with many services.',
      },
      {
        question: 'Why must internal services not be publicly reachable?',
        options: ['It is slower', 'Clients could bypass gateway authentication and spoof trusted headers', 'Docker forbids it', 'DNS limits'],
        answer: 1,
        explanation: 'The trust model depends on isolation.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'system-design-fundamentals',
    moduleId: 'm17',
    groupId: 'm17-scale',
    title: 'System Design Fundamentals: a URL Shortener',
    summary: 'A worked mini design: requirements, estimates, API, data model, a working FastAPI core, and a scaling plan.',
    kind: 'practice',
    difficulty: 'industry',
    estimatedMinutes: 40,
    prerequisites: ['database-scaling', 'redis-patterns', 'load-balancing'],
    related: ['horizontal-scaling', 'message-queues', 'idempotency-keys', 'monolithic-architecture'],
    keywords: ['system design', 'url shortener', 'requirements', 'capacity estimation', 'base62', 'data model', 'cache', 'interview', 'back-of-the-envelope'],
    learningObjectives: [
      'Follow a repeatable system-design process',
      'Do a back-of-the-envelope capacity estimate',
      'Design an API and data model for a URL shortener',
      'Plan scaling steps without over-engineering',
    ],
    what:
      '**System design** is planning how a system will meet its requirements: what components exist, how data flows, how it scales and fails. A repeatable process:\n\n1. **Requirements**: functional (what it does) and non-functional (scale, latency, availability).\n2. **Estimates**: traffic, storage, read/write ratio.\n3. **API design**.\n4. **Data model**.\n5. **High-level architecture**.\n6. **Deep dives and scaling**: bottlenecks, caching, failure modes, trade-offs.\n\nWe apply it to a classic: a **URL shortener** (like bit.ly): turn a long URL into `https://sho.rt/8sud3` and redirect visitors.',
    why:
      'Backend engineers make design decisions constantly, and system-design interviews test exactly this process. Practising on a small, concrete system teaches you to reason about trade-offs instead of copying buzzwords.',
    how:
      '**1. Requirements**\n- Functional: create short link for a URL; redirect `GET /{code}` to the long URL; basic click stats; optional expiry.\n- Non-functional: redirects fast (p99 < 50 ms server-side), highly available (redirect failures break links everywhere), codes not trivially guessable for private links.\n\n**2. Estimates** (assumptions: 1M new links/day, 100:1 read:write)\n- Writes: 1,000,000 / 86,400 ≈ 12 links/s (peak ~5× ≈ 60/s).\n- Reads: ≈ 1,200 redirects/s average, peaks of several thousand.\n- Storage: ~500 bytes/row × 1M/day × 365 × 5 years ≈ 0.9 TB, manageable for one PostgreSQL with good hardware, partitioning later.\n- Code space: base62 with 7 characters = 62^7 ≈ 3.5 trillion codes, plenty.\n\n**3. API**\n- `POST /api/urls {"url": "..."}` → `201 {"code", "short_url"}`\n- `GET /{code}` → `307` redirect with `Location`\n- `GET /api/urls/{code}/stats` → clicks.\n\n**4. Data model**: `urls(id BIGSERIAL PK, code VARCHAR(11) UNIQUE, long_url TEXT, created_at, expires_at, owner_id)` + click events table (or counters).\n\n**5. Architecture**: load balancer → stateless FastAPI instances → Redis cache (code → URL) → PostgreSQL. Click events go to a queue and are aggregated asynchronously so redirects stay fast.\n\n**6. Scaling**: reads dominate, so cache aggressively (hot links fit in Redis), add instances, add read replicas; CDN/edge caching of redirects for extreme scale; partition the clicks table by month.',
    when:
      'Before building anything non-trivial, in design reviews, and in interviews. Scale the depth to the project: a one-page design doc is often enough.',
    whenNot:
      'Do not design for Google scale when the requirement is a campus project. Estimates exist precisely to show that a single server is often sufficient.',
    where:
      'Design documents/RFCs at companies, architecture decision records (ADRs), system-design interviews.',
    explanation: [
      {
        heading: 'Generating codes: options and trade-offs',
        body: '- **Base62 of an auto-increment ID** (used below): simple, no collisions, short; but sequential codes are guessable (enumeration). Mitigate by starting at a large offset and/or shuffling IDs (e.g. a reversible permutation like Hashids/Sqids), or use random codes for private links.\n- **Random code + uniqueness check**: unguessable; must retry on the rare collision (UNIQUE constraint).\n- **Hash of the URL** (truncated): same URL → same code (deduplication), collisions need handling.',
      },
      {
        heading: '301 vs 302/307',
        body: 'A **301 (permanent)** redirect is cached by browsers, which reduces load but makes click counting and changing targets impossible. **302/307 (temporary)** go through your server each time. Most shorteners that track analytics use 302/307.',
      },
      {
        heading: 'Failure thinking',
        body: '- Redis down → fall back to the database (slower but working).\n- Database primary down → redirects still work from cache/replicas; creation fails temporarily (CAP choice: availability for reads).\n- Abuse: rate-limit creation per user/IP, scan URLs for malware/phishing.',
      },
    ],
    visual: {
      type: 'sequence',
      title: 'Redirect path of the URL shortener',
      actors: [
        { id: 'browser', label: 'Browser', icon: 'Globe', color: 'sky' },
        { id: 'lb', label: 'Load balancer', icon: 'Shuffle', color: 'violet' },
        { id: 'api', label: 'FastAPI', icon: 'Server', color: 'emerald' },
        { id: 'cache', label: 'Redis', icon: 'Zap', color: 'rose' },
        { id: 'db', label: 'PostgreSQL', icon: 'Database', color: 'orange' },
        { id: 'queue', label: 'Click queue', icon: 'Inbox', color: 'amber' },
      ],
      steps: [
        { from: 'browser', to: 'lb', label: 'GET /8sud3', detail: 'Someone clicks a short link.' },
        { from: 'lb', to: 'api', label: 'forward', detail: 'Any stateless instance can serve it.' },
        { from: 'api', to: 'cache', label: 'GET url:8sud3', detail: 'Hot links are served from memory.' },
        { from: 'api', to: 'db', label: 'SELECT long_url (on miss)', detail: 'Cache miss: read from DB (or a replica), then store in Redis with a TTL.' },
        { from: 'api', to: 'queue', label: 'publish click', detail: 'Counting is asynchronous so the redirect is not slowed down.' },
        { from: 'api', to: 'browser', label: '307 Location: long URL', detail: 'The browser follows the redirect.' },
      ],
    },
    examples: [
      {
        id: 'url-shortener-core',
        title: 'Working core of the design',
        language: 'python',
        filename: 'shortener.py',
        code: `import string
from typing import Annotated

from fastapi import FastAPI, HTTPException, Path
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, HttpUrl

ALPHABET = string.digits + string.ascii_letters  # 62 characters


def base62(n: int) -> str:
    if n == 0:
        return ALPHABET[0]
    out = []
    while n:
        n, rem = divmod(n, 62)
        out.append(ALPHABET[rem])
    return "".join(reversed(out))


# Stand-ins: a DB table (id, code, long_url, clicks) and a Redis cache
URLS: dict[str, dict] = {}
CACHE: dict[str, str] = {}
next_id = 125_000_000  # in a real DB: an auto-increment / sequence


class ShortenIn(BaseModel):
    url: HttpUrl


app = FastAPI()


@app.post("/api/urls", status_code=201)
def shorten(data: ShortenIn):
    global next_id
    next_id += 1
    code = base62(next_id)
    URLS[code] = {"long_url": str(data.url), "clicks": 0}
    return {"code": code, "short_url": f"https://sho.rt/{code}"}


@app.get("/{code}")
def redirect(code: Annotated[str, Path(pattern="^[0-9A-Za-z]{1,11}$")]):
    long_url = CACHE.get(code)  # 1) try cache first (hot links)
    if long_url is None:
        row = URLS.get(code)  # 2) fall back to the database
        if row is None:
            raise HTTPException(status_code=404, detail="Short link not found")
        long_url = CACHE[code] = row["long_url"]
    URLS[code]["clicks"] += 1  # real systems count clicks asynchronously
    return RedirectResponse(long_url, status_code=307)


@app.get("/api/urls/{code}/stats")
def stats(code: str):
    if code not in URLS:
        raise HTTPException(status_code=404, detail="Short link not found")
    return {"code": code, **URLS[code]}`,
        lineByLine: [
          { lines: '8-18', text: 'Base62 encoding: repeatedly divide by 62 and map remainders to characters.' },
          { lines: '21-24', text: 'Dicts stand in for PostgreSQL and Redis so the example is self-contained. Starting at a large ID gives 5-character codes and hides the count of links.' },
          { lines: '27-28', text: '`HttpUrl` validates that the input is a real http(s) URL.' },
          { lines: '34-40', text: 'Create: take the next ID, encode it, store it. With a database, the ID comes from the INSERT.' },
          { lines: '43-52', text: 'Redirect: validated code → cache → DB → cache fill → 307 redirect. Pattern validation rejects odd input before any lookup.' },
          { lines: '55-59', text: 'Stats endpoint for the owner.' },
        ],
        executionSteps: [
          'POST /api/urls validates the URL and returns code "8sud3".',
          'GET /8sud3: cache miss → "DB" lookup → cache filled → 307 with Location.',
          'Second GET hits the cache.',
          'GET /api/urls/8sud3/stats returns 2 clicks.',
        ],
        run: 'python shortener_test.py',
        output: `base62(125000001) = 8sud3 | 62**7 = 3,521,614,606,208
201 {'code': '8sud3', 'short_url': 'https://sho.rt/8sud3'}
307 Location: https://fastapi.tiangolo.com/deployment/docker/
{'code': '8sud3', 'long_url': 'https://fastapi.tiangolo.com/deployment/docker/', 'clicks': 2}
404 422`,
        outputNote: 'Real TestClient output (redirects not followed). Last line: unknown code → 404; invalid URL on create → 422.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Jumping straight to microservices, Kafka and sharding.',
        why: 'Estimates show ~1,200 reads/s, which one cached service and one database handle easily.',
        fix: 'Let numbers drive the design; scale later along a clear plan.',
      },
      {
        mistake: 'Updating a click counter row synchronously on every redirect.',
        why: 'A hot link turns one row into a write hotspot and slows redirects.',
        fix: 'Queue click events and aggregate in batches (or Redis INCR flushed periodically).',
      },
      {
        mistake: 'Skipping non-functional requirements.',
        why: 'Latency, availability and abuse prevention shape the architecture more than features do.',
        fix: 'Write them down first, with numbers.',
      },
    ],
    bestPractices: [
      'Requirements → estimates → API → data → architecture → scaling, every time.',
      'State assumptions explicitly and check them with arithmetic.',
      'Design for the next 10×, not 1000×; note what would change beyond that.',
      'Write a short design doc and get feedback before coding.',
    ],
    realWorld:
      'A company built its internal link shortener exactly like this: one FastAPI service with Redis and PostgreSQL behind a load balancer, clicks via a queue. Three years and millions of links later it still runs on two small instances.',
    quiz: [
      {
        question: 'With 1M new links/day and 100:1 read/write, average redirects per second are about…',
        options: ['12', '120', '1,200', '1,200,000'],
        answer: 2,
        explanation: '1M/86,400 ≈ 11.6 writes/s × 100 ≈ 1,160 reads/s.',
      },
      {
        question: 'Why is a 307/302 often chosen over 301 for shorteners?',
        options: ['301 is invalid', 'Browsers cache 301 permanently, preventing click tracking and target changes', '307 is faster', 'SEO requires it'],
        answer: 1,
        explanation: 'Temporary redirects keep requests coming through your server.',
      },
      {
        question: 'Main downside of base62-encoding sequential IDs?',
        options: ['Codes are too long', 'Codes are guessable/enumerable', 'Collisions are frequent', 'It needs a GPU'],
        answer: 1,
        explanation: 'Mitigate with offsets/permutations or random codes.',
      },
      {
        question: 'Best first scaling step for this read-heavy system?',
        options: ['Shard the database', 'Cache code → URL in Redis', 'Rewrite in another language', 'Add a message queue for redirects'],
        answer: 1,
        explanation: 'Reads dominate; caching removes most database load.',
      },
    ],
    challenge: {
      title: 'Add expiry and custom aliases',
      description: 'Extend the shortener: `POST /api/urls` accepts an optional `alias` (3–30 chars, letters/digits/hyphens) and optional `expires_in_days`. Reject taken aliases with 409. Expired links return 410 Gone.',
      hints: ['Add `alias: str | None = Field(default=None, pattern=...)` and `expires_in_days: int | None = Field(default=None, gt=0)`.', 'Store `expires_at` as a datetime and compare with `datetime.now(timezone.utc)` in the redirect.', 'Remember to widen the Path pattern to allow hyphens.'],
      solution: `from datetime import datetime, timedelta, timezone
from typing import Annotated

from fastapi import FastAPI, HTTPException, Path
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, Field, HttpUrl

URLS: dict[str, dict] = {}
app = FastAPI()


class ShortenIn(BaseModel):
    url: HttpUrl
    alias: str | None = Field(default=None, pattern="^[A-Za-z0-9-]{3,30}$")
    expires_in_days: int | None = Field(default=None, gt=0)


@app.post("/api/urls", status_code=201)
def shorten(data: ShortenIn):
    code = data.alias or f"x{len(URLS) + 1000}"
    if code in URLS:
        raise HTTPException(status_code=409, detail="Alias already taken")
    expires_at = (
        datetime.now(timezone.utc) + timedelta(days=data.expires_in_days)
        if data.expires_in_days else None
    )
    URLS[code] = {"long_url": str(data.url), "expires_at": expires_at}
    return {"code": code}


@app.get("/{code}")
def redirect(code: Annotated[str, Path(pattern="^[A-Za-z0-9-]{1,30}$")]):
    row = URLS.get(code)
    if row is None:
        raise HTTPException(status_code=404, detail="Short link not found")
    if row["expires_at"] and row["expires_at"] < datetime.now(timezone.utc):
        raise HTTPException(status_code=410, detail="Link expired")
    return RedirectResponse(row["long_url"], status_code=307)`,
      solutionExplanation: 'Aliases are validated by a regex and checked for uniqueness (a UNIQUE constraint in a real DB). Expiry is stored as an aware UTC datetime and checked on redirect; 410 Gone tells clients the link existed but is no longer valid.',
    },
  },
];
