import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'monolithic-architecture',
    moduleId: 'm17',
    groupId: 'm17-styles',
    title: 'Monolithic Architecture',
    summary: 'One codebase, one deployable app, one database: the simplest architecture, and usually the right place to start.',
    kind: 'decision',
    difficulty: 'industry',
    estimatedMinutes: 15,
    prerequisites: ['project-structure', 'apirouter'],
    related: ['modular-monolith', 'microservices', 'layered-architecture', 'horizontal-scaling'],
    keywords: ['monolith', 'single deployable', 'majestic monolith', 'big ball of mud', 'architecture style'],
    learningObjectives: [
      'Define a monolith and its real advantages',
      'Recognise the problems of an unstructured monolith ("big ball of mud")',
      'Know when a monolith is the right choice (most of the time at first)',
    ],
    what:
      'A **monolith** is an application built and deployed as **one unit**: one codebase, one process type (possibly many copies), usually one database. All features (users, products, orders, payments) live in the same FastAPI app and call each other as normal Python functions.\n\n"Monolith" describes how the system is *deployed*, not how good the code is. A monolith can be beautifully organised or a tangled mess.',
    why:
      'Monoliths are the **simplest** thing that works: one repo to clone, one test suite, one deploy, one place to debug, function calls instead of network calls, and real database transactions across features. Many very large products (Shopify, GitHub, Stack Overflow, Basecamp) have run on monoliths for years.',
    how:
      '1. One FastAPI app includes routers for every feature (`app.include_router(users.router)`, …).\n2. All code shares one database through SQLAlchemy models.\n3. You scale by running more identical copies behind a load balancer (stateless processes).\n4. A change anywhere means rebuilding and redeploying the whole app (usually fine with CI/CD).',
    when:
      '- Student projects, MVPs, startups, small/medium teams (roughly up to a few dozen developers).\n- When the domain is still changing quickly: refactoring inside one codebase is far cheaper than changing service boundaries.\n- When you need strong consistency (transactions) across features.',
    whenNot:
      'Pain appears when **many teams** step on each other in one codebase and deploy pipeline, when parts need very different scaling or technology (e.g. a GPU-heavy ML component), or when the code has no internal boundaries. The usual fix is first a **modular monolith**, not immediately microservices.',
    where:
      'The default architecture of nearly every new FastAPI project, including the official full-stack FastAPI template.',
    analogy:
      'A single restaurant with one kitchen. Everyone works in the same room, which is efficient and easy to coordinate, until the restaurant grows so large that cooks keep bumping into each other.',
    explanation: [
      {
        heading: 'A typical FastAPI monolith layout',
        body: '```text\napp/\n  main.py            # creates FastAPI(), includes routers\n  core/config.py     # Settings\n  db.py              # engine, SessionLocal, Base\n  users/   router.py, models.py, schemas.py, service.py\n  orders/  router.py, models.py, schemas.py, service.py\n  payments/ ...\ntests/\nDockerfile\n```\nOne image, one deployment, one database.',
      },
      {
        heading: 'Big ball of mud',
        body: 'Without boundaries, any module imports any other module’s internals and queries any table. Changes ripple unpredictably and tests become slow and fragile. This is a *code organisation* problem; the remedy is layering and modules (next topics), not necessarily splitting the deployment.',
      },
    ],
    visual: {
      type: 'sequence',
      title: 'A request inside a monolith',
      caption: 'Every hop is an in-process function call, not a network call.',
      actors: [
        { id: 'client', label: 'Client', icon: 'Globe', color: 'sky' },
        { id: 'orders', label: 'orders router', icon: 'Route', color: 'emerald' },
        { id: 'users', label: 'users module', icon: 'User', color: 'violet' },
        { id: 'db', label: 'One database', icon: 'Database', color: 'orange' },
      ],
      steps: [
        { from: 'client', to: 'orders', label: 'POST /orders', detail: 'One app receives the request.' },
        { from: 'orders', to: 'users', label: 'get_user(id)', detail: 'Plain Python call: nanoseconds, cannot "time out", no serialization.' },
        { from: 'users', to: 'db', label: 'SELECT user', detail: 'Same database for every module.' },
        { from: 'orders', to: 'db', label: 'INSERT order (same transaction)', detail: 'Order and stock update can share one transaction: all or nothing.' },
        { from: 'orders', to: 'client', label: '201 Created', detail: 'Simple to trace, test and debug.' },
      ],
    },
    examples: [
      {
        id: 'monolith-main',
        title: 'The whole system is one app',
        language: 'python',
        filename: 'app/main.py',
        code: `from fastapi import FastAPI

from app.orders.router import router as orders_router
from app.payments.router import router as payments_router
from app.users.router import router as users_router

app = FastAPI(title="Shop API")
app.include_router(users_router)
app.include_router(orders_router)
app.include_router(payments_router)`,
        description: 'Structural sketch (the imported packages are your feature folders). A complete runnable multi-module example follows in *The Modular Monolith*.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Starting a student project with microservices "because big companies do".',
        why: 'You pay all the distributed-systems costs (network failures, deployments, data consistency) with none of the benefits a large organisation gets.',
        fix: 'Start with a well-structured monolith.',
      },
      {
        mistake: 'Calling a monolith "legacy" by definition.',
        why: 'Deployment style is not code quality; many fast-moving companies run monoliths.',
        fix: 'Judge by modularity, test coverage and deploy speed.',
      },
    ],
    bestPractices: [
      'Organise by feature/domain folders with clear boundaries.',
      'Keep processes stateless so you can scale horizontally.',
      'Invest in tests and CI so deploying the whole app is cheap.',
    ],
    realWorld:
      'Shopify publicly describes running one of the largest Ruby on Rails monoliths, organised into components with enforced boundaries, rather than splitting into hundreds of services.',
    quiz: [
      {
        question: 'What defines a monolith?',
        options: ['Bad code', 'A single deployable unit containing all features', 'No database', 'Written in one file'],
        answer: 1,
        explanation: 'It is a deployment characteristic.',
      },
      {
        question: 'A major advantage of a monolith is…',
        options: ['Independent deploys per team', 'Simple in-process calls and real transactions across features', 'Different languages per feature', 'No need for tests'],
        answer: 1,
        explanation: 'No network between features.',
      },
      {
        question: 'Best architecture for a 3-person student team’s capstone API?',
        options: ['20 microservices on Kubernetes', 'A well-structured (modular) monolith', 'Serverless functions per endpoint with separate DBs', 'Event sourcing everywhere'],
        answer: 1,
        explanation: 'Keep it simple; structure it well.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'modular-monolith',
    moduleId: 'm17',
    groupId: 'm17-styles',
    title: 'The Modular Monolith',
    summary: 'One deployable app split into modules with explicit public interfaces: most of microservices’ structure, little of their cost.',
    kind: 'pattern',
    difficulty: 'industry',
    estimatedMinutes: 20,
    prerequisites: ['monolithic-architecture', 'apirouter'],
    related: ['microservices', 'layered-architecture', 'service-layer', 'clean-architecture'],
    keywords: ['modular monolith', 'bounded context', 'module boundaries', 'public interface', 'import-linter', 'domain'],
    learningObjectives: [
      'Explain how a modular monolith differs from a plain monolith',
      'Design modules that talk only through public interfaces',
      'Know how modules can later be extracted into services if needed',
    ],
    what:
      'A **modular monolith** is still one deployable application, but its code is divided into **modules** (e.g. `catalog`, `orders`, `billing`) that each **own their data and logic** and expose a small **public interface**. Other modules may only call that interface, never reach into another module’s tables or internal functions.\n\nIn domain-driven design terms, each module roughly matches a **bounded context**: an area of the business with its own language and rules.',
    why:
      'It keeps the simplicity of a monolith (one deploy, one process, in-process calls, transactions when needed) while preventing the big-ball-of-mud problem. Teams can work on separate modules, and if one module truly needs to become a service later, its boundary already exists, so extraction is much easier.',
    how:
      '1. Group code by business capability, not by technical type: `modules/orders/{router,service,repository,models,schemas}.py`.\n2. Each module exposes a public API (a service class or a few functions) in e.g. `modules/orders/api.py`; everything else is private.\n3. Modules do not query each other’s tables. Orders asks Catalog for a price via `CatalogAPI.get_price()`.\n4. Enforce boundaries with code review and tools such as `import-linter` (forbidden imports fail CI).\n5. Optionally, modules communicate through in-process events (e.g. "OrderPlaced") to reduce coupling.',
    when:
      'The recommended default for most growing products and teams; the natural "next step" when a monolith starts to hurt.',
    whenNot:
      'For tiny projects, strict module interfaces can be ceremony; a simple feature-folder monolith is fine. If modules genuinely need independent scaling, release cycles or tech stacks across many teams, microservices may be justified.',
    where:
      'Shopify (components with enforced boundaries), many SaaS backends, and as the starting point recommended by numerous architecture authors ("monolith first").',
    analogy:
      'An office building with separate departments. Everyone shares one building (deployment), but departments have their own rooms and you go through the front desk of each department (public interface) instead of rummaging through their filing cabinets (tables).',
    explanation: [
      {
        heading: 'Rules of thumb for boundaries',
        body: '- A module owns its tables; only it writes to them.\n- Cross-module reads go through the owner’s public API (or a read model).\n- No circular dependencies between modules.\n- Shared code is limited to truly generic utilities (logging, config), not business logic.',
      },
      {
        heading: 'Path to services',
        body: 'Because `orders` only calls `CatalogAPI.get_price()`, replacing that function with an HTTP client to a separate catalog service changes **one** place. That is why "modular monolith first, extract services when proven necessary" is safer than guessing boundaries up front.',
      },
    ],
    examples: [
      {
        id: 'modular-monolith-demo',
        title: 'Two modules, one app, one public interface',
        language: 'python',
        filename: 'modmono.py',
        code: `from fastapi import APIRouter, FastAPI, HTTPException

# ---------------- app/modules/catalog (owns products) ----------------
_PRODUCTS = {1: {"id": 1, "name": "Laptop", "price": 999.0}}  # private to catalog


class CatalogAPI:
    """The ONLY thing other modules may import from catalog."""

    @staticmethod
    def get_price(product_id: int) -> float | None:
        product = _PRODUCTS.get(product_id)
        return product["price"] if product else None


catalog_router = APIRouter(prefix="/catalog", tags=["catalog"])


@catalog_router.get("/products/{product_id}")
def read_product(product_id: int):
    return _PRODUCTS[product_id]


# ---------------- app/modules/orders (owns orders) ----------------
_ORDERS: list[dict] = []
orders_router = APIRouter(prefix="/orders", tags=["orders"])


@orders_router.post("", status_code=201)
def place_order(product_id: int, quantity: int = 1):
    price = CatalogAPI.get_price(product_id)  # in-process call, no HTTP
    if price is None:
        raise HTTPException(status_code=404, detail="Unknown product")
    order = {"id": len(_ORDERS) + 1, "product_id": product_id, "total": price * quantity}
    _ORDERS.append(order)
    return order


# ---------------- app/main.py: ONE deployable app ----------------
app = FastAPI()
app.include_router(catalog_router)
app.include_router(orders_router)`,
        lineByLine: [
          { lines: '3-4', text: 'Catalog’s data. The leading underscore signals "private": other modules must not touch it. (In a real app: catalog’s own tables.)' },
          { lines: '7-13', text: 'Catalog’s public interface: a narrow function returning just what others need.' },
          { lines: '16-21', text: 'Catalog’s HTTP routes, grouped under /catalog.' },
          { lines: '24-36', text: 'Orders module. It needs a price, so it calls `CatalogAPI.get_price()`, never `_PRODUCTS` directly.' },
          { lines: '40-42', text: 'Both modules are mounted in one FastAPI app: one deploy.' },
        ],
        executionSteps: [
          'POST /orders?product_id=1&quantity=2 reaches the orders router.',
          'place_order calls CatalogAPI.get_price(1) as a normal function call → 999.0.',
          'The order is stored and returned with status 201.',
          'For an unknown product the public API returns None → 404.',
        ],
        run: 'python modmono_test.py',
        output: `{'id': 1, 'name': 'Laptop', 'price': 999.0}
201 {'id': 1, 'product_id': 1, 'total': 1998.0}
404 {'detail': 'Unknown product'}`,
        outputNote: 'Real TestClient output. In a real project each module is its own package; it is one file here for a runnable demo.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Modules joining across each other’s tables "for performance".',
        why: 'Hidden coupling: a schema change in one module silently breaks another.',
        fix: 'Go through the owner’s interface; add a dedicated read model if needed.',
      },
      {
        mistake: 'A huge `common/` or `utils/` package with business logic.',
        why: 'It becomes a shared dependency everything changes, which recreates the mud.',
        fix: 'Keep shared code generic; business rules belong to a module.',
      },
    ],
    bestPractices: [
      'Organise by business capability.',
      'Enforce import rules in CI (import-linter).',
      'Keep module public interfaces small and stable.',
    ],
    realWorld:
      'A SaaS company with 25 engineers runs one FastAPI deployment with modules for accounts, billing, projects and notifications. When notifications needed to send millions of emails, only that module was extracted into a separate worker service, which was easy because it already had a clean interface.',
    quiz: [
      {
        question: 'How many deployable units does a modular monolith have?',
        options: ['One', 'One per module', 'One per endpoint', 'Zero'],
        answer: 0,
        explanation: 'Modules are a code boundary, not a deployment boundary.',
      },
      {
        question: 'How should the orders module get a product price?',
        options: ['Query the products table directly', 'Call the catalog module’s public interface', 'Copy the catalog code', 'Ask the frontend'],
        answer: 1,
        explanation: 'Respect ownership and boundaries.',
      },
      {
        question: 'A key benefit over microservices is…',
        options: ['Independent scaling per module', 'No network calls between modules and simpler operations', 'Different languages per module', 'More deployments'],
        answer: 1,
        explanation: 'Simplicity of one process with good structure.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'microservices',
    moduleId: 'm17',
    groupId: 'm17-styles',
    title: 'Microservices',
    summary: 'Many small, independently deployed services with their own data: powerful for large organisations, costly for everyone else.',
    kind: 'decision',
    difficulty: 'industry',
    estimatedMinutes: 30,
    prerequisites: ['modular-monolith', 'rest-api', 'docker-compose'],
    related: ['api-gateway', 'message-queues', 'distributed-systems-fundamentals', 'resilience-retries', 'observability-opentelemetry'],
    keywords: ['microservices', 'service-oriented', 'independent deployment', 'database per service', 'service mesh', 'distributed monolith', 'conway’s law'],
    learningObjectives: [
      'Define microservices and their defining property: independent deployability',
      'List the benefits and the real costs (network failures, data consistency, operations)',
      'Apply honest guidance on when to adopt them',
      'Handle a failing downstream service in FastAPI',
    ],
    what:
      '**Microservices** is an architecture where a system is split into many **small services**, each:\n- focused on one business capability (users, orders, payments),\n- **deployed independently** (its own pipeline and container image),\n- **owning its own database** (no other service reads its tables),\n- talking to others over the network (HTTP/gRPC calls or messages on a queue).',
    why:
      'In large organisations (hundreds of engineers) one codebase becomes a bottleneck: everyone waits on the same release, a bug anywhere blocks everyone. Microservices let **teams own and ship their service independently**, scale hot parts separately (e.g. search), use different technologies where justified, and isolate failures (if recommendations are down, checkout still works).',
    how:
      '1. Each service is its own FastAPI app (or another stack) with its own repo or folder, Dockerfile, database and CI/CD.\n2. Synchronous communication: service A calls `http://users-service/users/7` with httpx (with timeouts and retries).\n3. Asynchronous communication: services publish events ("OrderPlaced") to a message broker; others react.\n4. An **API gateway** gives clients one entry point.\n5. Supporting infrastructure becomes essential: service discovery, centralized logging, **distributed tracing**, per-service monitoring, often Kubernetes.',
    when:
      'Honest guidance:\n- **Yes** when you have several teams that block each other, clear and stable domain boundaries (often proven inside a modular monolith first), parts with very different scaling or tech needs, and the operational maturity (CI/CD, observability, on-call) to run many services.\n- **No** for a student project, a hackathon, an MVP, or a team smaller than about 10–20 developers. A well-structured monolith will be faster to build, cheaper to run and easier to debug.',
    whenNot:
      'Avoid the **distributed monolith**: services that must be deployed together, share a database or call each other in long synchronous chains. You get all the costs and none of the benefits. Also avoid splitting before you understand the domain; wrong boundaries are very expensive to move across services.',
    where:
      'Large tech companies (Netflix, Uber, Amazon) famously use microservices; they also employ large platform teams to support them. Some companies (e.g. Amazon Prime Video’s monitoring team, as publicly described) have moved specific components *back* to a monolith to reduce cost and complexity.',
    analogy:
      'A food court instead of one restaurant. Each stall (service) has its own kitchen, staff and menu and can change opening hours independently. Great for variety and scale, but you need shared seating, cleaning and security (infrastructure), and a meal from three stalls requires coordination.',
    explanation: [
      {
        heading: 'The costs, plainly',
        body: '- **Network calls fail** (timeouts, partial failures); every call needs timeouts, retries and fallbacks.\n- **No cross-service transactions**: consistency becomes eventual and needs patterns like sagas and outbox.\n- **Debugging** a request across 8 services requires request IDs and distributed tracing.\n- **Operations** multiply: N pipelines, N dashboards, N on-call rotations, version compatibility between services.\n- **Latency** adds up across hops.',
      },
      {
        heading: 'Decision checklist',
        body: '1. Are teams actually blocked by sharing one codebase/deploy? If not, stay monolithic.\n2. Have you tried a modular monolith with enforced boundaries?\n3. Do you have CI/CD, centralized logs, tracing and alerting already?\n4. Is the candidate service’s boundary stable and does it own its data?\n5. Can you extract one service (the strangler-fig pattern), learn, then continue?',
      },
      {
        heading: 'Conway’s law',
        body: '"Organisations design systems that mirror their communication structure." Microservices work best when each service maps to one team. If one team owns ten services, you mostly gained overhead.',
      },
    ],
    visual: {
      type: 'sequence',
      title: 'An order request across microservices',
      caption: 'Each arrow between services is a network call that can fail.',
      actors: [
        { id: 'client', label: 'Client', icon: 'Globe', color: 'sky' },
        { id: 'gw', label: 'API gateway', icon: 'Shield', color: 'violet' },
        { id: 'orders', label: 'orders-service', icon: 'Server', color: 'emerald' },
        { id: 'users', label: 'users-service', icon: 'Server', color: 'amber' },
        { id: 'broker', label: 'Message broker', icon: 'Inbox', color: 'rose' },
      ],
      steps: [
        { from: 'client', to: 'gw', label: 'POST /orders', detail: 'One public entry point authenticates and routes.' },
        { from: 'gw', to: 'orders', label: 'forward', detail: 'Routed to orders-service.' },
        { from: 'orders', to: 'users', label: 'GET /users/1 (timeout 2s)', detail: 'Synchronous HTTP call. Needs a timeout; the user data lives in users-service’s own database.' },
        { from: 'users', to: 'orders', label: 'timeout / 503', detail: 'If users-service is down, orders must decide: fail with 503, retry, or use cached data.', error: true },
        { from: 'orders', to: 'broker', label: 'publish OrderPlaced', detail: 'After saving, an event lets email, analytics and stock services react asynchronously.' },
        { from: 'orders', to: 'client', label: '201 Created', detail: 'Client gets a response without waiting for the email.' },
      ],
    },
    examples: [
      {
        id: 'microservice-call',
        title: 'One service calling another, with failure handling',
        language: 'python',
        filename: 'micro.py',
        code: `import httpx
from fastapi import FastAPI, HTTPException

# ================= users-service (its own app, own database) =================
users_app = FastAPI(title="users-service")
USERS = {1: {"id": 1, "name": "Ada", "active": True}}


@users_app.get("/users/{user_id}")
def get_user(user_id: int):
    if user_id not in USERS:
        raise HTTPException(status_code=404, detail="User not found")
    return USERS[user_id]


# ================= orders-service (calls users-service over HTTP) =================
orders_app = FastAPI(title="orders-service")
USERS_SERVICE_URL = "http://users-service:8000"  # from config in real life
transport: httpx.AsyncBaseTransport | None = None  # injected in this demo


@orders_app.post("/orders")
async def create_order(user_id: int, item: str):
    try:
        async with httpx.AsyncClient(
            base_url=USERS_SERVICE_URL, transport=transport, timeout=2.0
        ) as client:
            resp = await client.get(f"/users/{user_id}")
    except httpx.RequestError:
        # The network call failed: the other service is down or unreachable
        raise HTTPException(status_code=503, detail="users-service unavailable")
    if resp.status_code == 404:
        raise HTTPException(status_code=422, detail="Unknown user")
    user = resp.json()
    return {"order": item, "for": user["name"]}`,
        lineByLine: [
          { lines: '4-13', text: 'users-service: a separate FastAPI app that owns user data. In production it is its own container with its own database.' },
          { lines: '16-19', text: 'orders-service knows only the users-service URL (from configuration), not its database.' },
          { lines: '19', text: '`transport` lets the demo route HTTP calls in-process (or simulate failures). In production leave it `None` and real network calls are made.' },
          { lines: '24-28', text: 'An HTTP call with a 2-second timeout. Without a timeout, a hung users-service would hang orders-service too.' },
          { lines: '29-31', text: 'Connection refused, DNS failure or timeout → respond 503 instead of crashing with 500.' },
          { lines: '32-33', text: 'Translate the other service’s 404 into a meaningful error for our client.' },
        ],
        executionSteps: [
          'Client calls orders-service POST /orders?user_id=1&item=book.',
          'orders-service makes GET /users/1 to users-service (timeout 2 s).',
          'users-service answers with the user JSON; orders-service builds the order response.',
          'If users-service is unreachable, httpx raises RequestError → orders-service returns 503.',
        ],
        run: 'python micro_test.py   # 1) both up (ASGITransport)  2) users-service down (MockTransport raising ConnectError)',
        output: `{'order': 'book', 'for': 'Ada'}
{'detail': 'Unknown user'}
503 {'detail': 'users-service unavailable'}`,
        outputNote: 'Real output (httpx 0.29). The test routes orders-service’s HTTP calls into users_app in-process, then simulates the service being down.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Sharing one database between services.',
        why: 'Services cannot change their schema independently, so you have a distributed monolith.',
        fix: 'Database per service; share data via APIs or events.',
      },
      {
        mistake: 'HTTP calls without timeouts.',
        why: 'One slow service exhausts the callers’ connections and threads: cascading failure.',
        fix: 'Always set timeouts; add retries with backoff and circuit breakers (*Resilience* topic).',
      },
      {
        mistake: 'Splitting by technical layer (an "auth service", a "database service", a "validation service").',
        why: 'Every feature then needs changes in many services.',
        fix: 'Split by business capability.',
      },
    ],
    bestPractices: [
      'Monolith (modular) first; extract services when a concrete pain justifies it.',
      'Each service: own data, own pipeline, own on-call owner.',
      'Prefer asynchronous events for side effects; keep synchronous chains short.',
      'Invest in tracing, request IDs and contract tests before splitting.',
    ],
    realWorld:
      'A marketplace with 150 engineers runs about 30 FastAPI and Go services, each owned by one team, behind an API gateway, communicating via Kafka events, with OpenTelemetry traces linking calls. Their internal rule: a new service needs a written justification and an owning team.',
    quiz: [
      {
        question: 'The defining property of microservices is…',
        options: ['Small file size', 'Independent deployability with separate data ownership', 'Using Docker', 'Using Python'],
        answer: 1,
        explanation: 'Small codebases without independent deploys are just a distributed monolith.',
      },
      {
        question: 'Which team should most likely NOT use microservices?',
        options: ['300 engineers in 40 teams', 'A 3-student capstone team', 'A company with mature platform tooling and clear domains', 'A firm with independently scaling search and checkout'],
        answer: 1,
        explanation: 'The overhead far outweighs benefits for small teams.',
      },
      {
        question: 'In the demo, why return 503 when users-service is unreachable?',
        options: ['It is a validation error', 'It signals a temporary dependency failure instead of crashing with an opaque 500', 'Because 503 means "created"', 'FastAPI requires it'],
        answer: 1,
        explanation: '503 = service unavailable (temporarily).',
      },
      {
        question: 'What is a "distributed monolith"?',
        options: ['A monolith on many servers', 'Services that are tightly coupled (shared DB, deployed together)', 'A modular monolith', 'A CDN'],
        answer: 1,
        explanation: 'All the costs of distribution, none of the independence.',
      },
    ],
  },
];
