import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'async-endpoints',
    moduleId: 'm13',
    groupId: 'm13-fastapi',
    title: 'Async Endpoints',
    summary: 'Write endpoints with async def so they run on the event loop and can await databases, HTTP calls and other I/O without blocking other requests.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['sync-vs-async', 'await-keyword', 'first-endpoint'],
    related: ['def-vs-async-def', 'async-database-queries', 'async-http-requests', 'common-async-mistakes'],
    keywords: ['async def endpoint', 'path operation', 'await in endpoint', 'async dependencies', 'TestClient async'],
    learningObjectives: [
      'Declare an async endpoint and await inside it',
      'Know that FastAPI runs async endpoints directly on the event loop',
      'Use async dependencies',
      'Test async endpoints with TestClient or httpx.AsyncClient',
    ],
    what:
      "An **async endpoint** is a path operation function written with `async def`. FastAPI awaits it directly on the event loop. Inside it you can `await` async libraries: databases (`await session.execute(...)`), HTTP clients (`await client.get(...)`), `await request.json()`, websockets, and so on.",
    why:
      'While an async endpoint awaits I/O, the same worker can serve other requests. This is the most efficient way to handle many concurrent I/O-heavy requests — no thread per request needed.',
    how:
      "1. FastAPI sees the function is a coroutine function (`async def`).\n2. Parameters are validated as usual.\n3. FastAPI does `await endpoint(**params)` on the event loop thread.\n4. Each `await` inside lets the loop serve others.\n5. The returned value is serialized to JSON.\n\nDependencies work the same way: `async def` dependencies are awaited on the loop; `def` ones run in the thread pool. You can mix them freely.",
    when:
      'When the endpoint awaits async I/O (async DB driver, httpx.AsyncClient, Redis asyncio client, LLM SDK async methods) or does only trivial work.',
    whenNot:
      'If the endpoint calls blocking libraries (sync SQLAlchemy Session, requests, boto3) or heavy CPU code, do not use async def — or move those calls to a thread/process.',
    where:
      'Gateways and BFFs (backend-for-frontend) that call several services, chat/LLM proxies, websocket endpoints, streaming responses.',
    analogy:
      'An async endpoint is a waiter who drops your order at the kitchen and immediately helps the next table, instead of standing by the stove.',
    explanation: [
      {
        heading: 'Testing async endpoints',
        body: '`TestClient` works for async endpoints too (it runs the app in its own event loop thread). For async test functions, use `httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test")` — see `async-tests` (m15).',
      },
      {
        heading: 'A trivial async endpoint is fine',
        body: 'An endpoint that just returns a dict or reads a dict in memory can be `async def` — it never blocks. FastAPI docs even note that async def without awaits is slightly cheaper than def (no thread hop), as long as nothing inside blocks.',
      },
    ],
    syntax: '@app.get("/items/{item_id}")\nasync def read_item(item_id: int):\n    item = await repo.get(item_id)\n    return item',
    examples: [
      {
        id: 'async-endpoint-gather',
        title: 'An async endpoint awaiting two services concurrently',
        language: 'python',
        filename: 'main.py',
        description: 'The endpoint awaits two simulated service calls with asyncio.gather.',
        code: `import asyncio

from fastapi import FastAPI

app = FastAPI()


async def fetch_user_from_service(user_id: int) -> dict:
    await asyncio.sleep(0.2)          # stands in for a network/database call
    return {"id": user_id, "name": f"user{user_id}"}


async def fetch_orders_from_service(user_id: int) -> list[dict]:
    await asyncio.sleep(0.2)
    return [{"order_id": 100 + user_id, "total": 25.0}]


@app.get("/users/{user_id}/dashboard")
async def dashboard(user_id: int):
    user, orders = await asyncio.gather(
        fetch_user_from_service(user_id),
        fetch_orders_from_service(user_id),
    )
    return {"user": user, "orders": orders}


if __name__ == "__main__":
    import time
    from fastapi.testclient import TestClient

    client = TestClient(app)
    start = time.perf_counter()
    r = client.get("/users/7/dashboard")
    print(r.status_code, r.text, f"({time.perf_counter() - start:.2f} s)")`,
        lineByLine: [
          { lines: '8-15', text: 'Async helpers; in real code these would call a DB or an HTTP API.' },
          { lines: '18-19', text: 'An async endpoint: FastAPI awaits it on the event loop.' },
          { lines: '20-23', text: 'Both helpers run concurrently.' },
          { lines: '27-33', text: 'TestClient can call async endpoints; we time the request.' },
        ],
        executionSteps: [
          'TestClient sends GET /users/7/dashboard.',
          'FastAPI validates user_id = 7 and awaits `dashboard(7)` on the loop.',
          'gather runs both helpers; both await 0.2 s concurrently.',
          'The combined dict is returned as JSON after ~0.2 s.',
        ],
        run: 'python main.py',
        output: `200 {"user":{"id":7,"name":"user7"},"orders":[{"order_id":107,"total":25.0}]} (0.22 s)`,
        outputNote: 'Real output, FastAPI 0.165.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using sync SQLAlchemy `Session.query(...)` inside `async def`.',
        why: 'The query blocks the loop for its whole duration.',
        fix: 'Use `AsyncSession` with `await`, or make the endpoint `def`.',
      },
      {
        mistake: 'Calling `asyncio.run()` inside an endpoint.',
        why: 'The loop is already running → RuntimeError.',
        fix: 'Just `await` the coroutine.',
      },
    ],
    bestPractices: [
      'Use async def when the whole call chain is non-blocking.',
      'Combine independent awaits with gather/TaskGroup.',
      'Share long-lived async clients via lifespan instead of creating them per request.',
    ],
    realWorld:
      'A "backend for frontend" service builds a mobile home screen from 5 microservices. As async endpoints with a shared httpx.AsyncClient, each request takes as long as the slowest service, and one pod handles thousands of concurrent users.',
    quiz: [
      {
        question: 'Where does FastAPI run an `async def` endpoint?',
        options: ['In the thread pool', 'Directly on the event loop', 'In a new process', 'In the database'],
        answer: 1,
        explanation: 'async endpoints are awaited on the event loop thread.',
      },
      {
        question: 'Can a route use an `async def` endpoint with a `def` dependency?',
        options: ['No, they must match', 'Yes — the def dependency runs in the thread pool, the endpoint on the loop', 'Only for GET', 'Only with Depends(async=True)'],
        answer: 1,
        explanation: 'FastAPI handles each function according to its own type.',
      },
      {
        question: 'Which library call is appropriate inside an async endpoint?',
        options: ['requests.get(url)', 'await client.get(url) with httpx.AsyncClient', 'time.sleep(1)', 'session.query(User).all() with a sync Session'],
        answer: 1,
        explanation: 'Only awaitable, non-blocking calls belong inside async def.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'def-vs-async-def',
    moduleId: 'm13',
    groupId: 'm13-fastapi',
    title: 'When to Use async def and When to Use Normal def',
    summary: 'A decision guide: async def for non-blocking awaits, def for blocking libraries — and never blocking calls inside async def.',
    kind: 'decision',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['async-endpoints', 'thread-pools'],
    related: ['common-async-mistakes', 'blocking-vs-non-blocking', 'async-performance', 'cpu-bound-inference'],
    keywords: ['def vs async def', 'when to use async', 'sync endpoint', 'async endpoint', 'decision', 'blocking library'],
    learningObjectives: [
      'Choose def or async def for any endpoint or dependency',
      'Explain the consequences of each choice with real measurements',
      'Handle mixed cases (async endpoint needing one blocking call)',
    ],
    what:
      "FastAPI accepts both kinds of functions for endpoints and dependencies:\n\n- `async def` → awaited **on the event loop**. Fast and lightweight, but must never block.\n- `def` → run **in the thread pool** (40 threads). Safe for blocking code, with a small thread-switching overhead and a concurrency cap.",
    why:
      'The wrong choice can make an API 5× slower under load (real experiment: 5.04 s vs 1.01 s) or cause timeouts. The right choice is simple once you ask one question about the code inside.',
    how:
      "Ask: **\"What does this function wait on?\"**\n\n```text\nInside the function you...                         -> use\n-------------------------------------------------- ------------\nawait async libraries (httpx.AsyncClient, asyncpg,  async def\n  AsyncSession, aioredis, async LLM SDKs)\ncall blocking libraries (requests, sync SQLAlchemy, def\n  boto3, open() on big files, most ML SDKs)\ndo nothing slow (return a dict, read app.state)     async def (or def)\nneed BOTH async calls and one blocking call         async def + await run_in_threadpool(...)\ndo heavy CPU work (seconds of computation)          neither alone: process pool / task queue\nnot sure?                                           def (safe default)\n```",
    when:
      'Every endpoint and dependency you write.',
    whenNot:
      'Do not mark functions async just because "async is faster". If you are unsure whether a library blocks, `def` is the safe choice — FastAPI\'s docs give the same advice.',
    where:
      'A typical project mixes both: async endpoints that call external APIs, def endpoints using a sync ORM, def dependencies for sync sessions.',
    analogy:
      'async def is a waiter who must never stand still; def is a helper cook in the back who can wait at the stove. Give stove-watching jobs to helpers, not to the waiter.',
    explanation: [
      {
        heading: 'When to use async def',
        body: "- Every slow operation inside is awaited and non-blocking.\n- Endpoints that fan out to several services concurrently (`gather`).\n- Websockets and streaming responses.\n- Trivial endpoints (no I/O) — no thread hop needed.",
      },
      {
        heading: 'When to use normal def',
        body: "- You use blocking libraries: `requests`, sync SQLAlchemy `Session`, `psycopg2`, `boto3`, file I/O, many SDKs.\n- You are not sure whether something blocks.\n- Moderate CPU work in C-extension libraries that release the GIL (NumPy, scikit-learn predict) — the thread keeps the loop free.",
      },
      {
        heading: 'Measured consequences (5 concurrent requests, 1 s wait each)',
        body: "```text\nasync def + await asyncio.sleep(1)  -> 1.01 s   correct async\ndef       + time.sleep(1)           -> 1.05 s   correct sync (thread pool)\nasync def + time.sleep(1)           -> 5.04 s   WRONG: blocks the loop\n```",
      },
    ],
    examples: [
      {
        id: 'def-vs-async-choices',
        title: 'Three correct choices side by side',
        language: 'python',
        filename: 'main.py',
        description: 'A sync library → def. An async library → async def. Mostly async with one blocking call → async def + run_in_threadpool.',
        code: `import asyncio
import time

from fastapi import FastAPI
from fastapi.concurrency import run_in_threadpool

app = FastAPI()


def blocking_sdk_call(x: int) -> int:      # e.g. boto3, requests, sync DB driver
    time.sleep(0.3)
    return x * 2


async def async_service_call(x: int) -> int:  # e.g. httpx.AsyncClient, asyncpg
    await asyncio.sleep(0.3)
    return x + 1


@app.get("/sync-lib/{x}")
def uses_blocking_library(x: int):            # def -> runs in the thread pool
    return {"result": blocking_sdk_call(x)}


@app.get("/async-lib/{x}")
async def uses_async_library(x: int):         # async def -> runs on the event loop
    return {"result": await async_service_call(x)}


@app.get("/mixed/{x}")
async def uses_both(x: int):
    a = await async_service_call(x)
    b = await run_in_threadpool(blocking_sdk_call, x)   # keep the loop free
    return {"a": a, "b": b}


if __name__ == "__main__":
    import httpx

    async def main():
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://t") as c:
            for path in ("/sync-lib/5", "/async-lib/5", "/mixed/5"):
                start = time.perf_counter()
                rs = await asyncio.gather(*(c.get(path) for _ in range(5)))
                print(f"5 x {path:13} -> {rs[0].json()}  {time.perf_counter() - start:.2f} s")

    asyncio.run(main())`,
        lineByLine: [
          { lines: '10-12', text: 'A blocking function standing in for a sync SDK.' },
          { lines: '15-17', text: 'A non-blocking coroutine standing in for an async client.' },
          { lines: '20-22', text: 'Blocking library → plain def; FastAPI uses the thread pool.' },
          { lines: '25-27', text: 'Async library → async def with await.' },
          { lines: '30-34', text: 'Mixed: await the async call, push the blocking call into the pool.' },
          { lines: '41-46', text: 'Fire 5 concurrent requests at each endpoint and time them.' },
        ],
        run: 'python main.py',
        output: `5 x /sync-lib/5   -> {'result': 10}  0.32 s
5 x /async-lib/5  -> {'result': 6}  0.30 s
5 x /mixed/5      -> {'a': 6, 'b': 10}  0.60 s`,
        outputNote: 'Real output, FastAPI 0.165 (httpx ASGITransport, no network). /mixed does two 0.3 s steps one after another, so ~0.6 s — but the 5 requests still overlap.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Writing `async def` everywhere by default.',
        why: 'Any blocking call inside then freezes the whole worker.',
        fix: 'Default to def unless you know every slow call is awaitable.',
      },
      {
        mistake: 'Making a def endpoint call `asyncio.run(async_fn())` to use an async library.',
        why: 'It creates a new event loop per request in a worker thread — slow and fragile.',
        fix: 'Make the endpoint async def and await the library.',
      },
    ],
    bestPractices: [
      'Ask "what does it wait on?" for every endpoint and dependency.',
      'Unsure → def.',
      'Async def + run_in_threadpool for the occasional blocking call.',
      'CPU-heavy → process pool or task queue, regardless of def/async def.',
    ],
    realWorld:
      'A team migrating from Flask kept their sync SQLAlchemy code and simply wrote def endpoints — performance was fine. Later, for one endpoint calling three external APIs, they switched just that endpoint to async def with httpx.AsyncClient, cutting its latency by two-thirds.',
    quiz: [
      {
        question: 'Your endpoint uses `requests.get` to call another API. Best choice?',
        options: ['async def', 'def', 'Either, no difference', 'async def with time.sleep'],
        answer: 1,
        explanation: 'requests blocks, so use def (thread pool) — or switch to httpx.AsyncClient with async def.',
      },
      {
        question: 'You are not sure whether a library blocks. FastAPI\'s safe default?',
        options: ['async def', 'def', 'Use both', 'Run it in a subprocess'],
        answer: 1,
        explanation: 'def is always safe: blocking code runs in the thread pool.',
      },
      {
        question: 'An async endpoint needs one call to a blocking SDK. What do you do?',
        options: ['Call it directly', 'await run_in_threadpool(sdk_call, ...)', 'asyncio.run(sdk_call())', 'Add time.sleep'],
        answer: 1,
        explanation: 'run_in_threadpool keeps the loop free while the blocking call runs in a worker thread.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'async-database-queries',
    moduleId: 'm13',
    groupId: 'm13-fastapi',
    title: 'Async Database Queries (Brief)',
    summary: 'Use an async driver with SQLAlchemy\'s AsyncSession so database queries are awaited instead of blocking the event loop.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 12,
    prerequisites: ['async-endpoints', 'sqlalchemy-orm'],
    related: ['async-database', 'database-sessions', 'def-vs-async-def', 'dependencies-with-yield'],
    keywords: ['AsyncSession', 'create_async_engine', 'async_sessionmaker', 'aiosqlite', 'asyncpg', 'await session.execute', 'async ORM'],
    learningObjectives: [
      'Know which pieces make database access async',
      'Write an async endpoint that awaits a SQLAlchemy query',
      'Know when the sync approach is perfectly fine',
    ],
    what:
      "**Async database access** means using a driver that does not block while waiting for the database (`asyncpg` for PostgreSQL, `aiosqlite` for SQLite, `aiomysql`/`asyncmy` for MySQL) together with SQLAlchemy's async layer: `create_async_engine`, `async_sessionmaker` and `AsyncSession`. Queries become `await session.execute(select(...))`.\n\nThe full treatment lives in m09 — see **async-database**. This topic shows how it fits into async programming.",
    why:
      'Database calls are the most common wait in a web API. If they are awaited, an `async def` endpoint can serve other requests while the database works.',
    how:
      "1. URL with an async driver: `sqlite+aiosqlite:///./shop.db` or `postgresql+asyncpg://...`.\n2. `engine = create_async_engine(url)`; `SessionLocal = async_sessionmaker(engine, expire_on_commit=False)`.\n3. A dependency `async def get_session()` that `yield`s an `AsyncSession`.\n4. In async endpoints: `result = await session.execute(select(Product))`; `await session.commit()`.",
    when:
      'New projects that are async end-to-end, especially with many concurrent requests or other async I/O in the same endpoints.',
    whenNot:
      'Sync SQLAlchemy with `def` endpoints is completely valid and simpler (FastAPI runs them in threads). Async adds pitfalls: lazy loading of relationships raises errors (use `selectinload`), and every call must be awaited.',
    where:
      'High-concurrency APIs on PostgreSQL with asyncpg; SQLModel and FastAPI templates offer async variants.',
    analogy:
      'Ordering at a counter with a buzzer: you place the query, sit down (await), and other customers order while the kitchen (database) works.',
    explanation: [
      {
        heading: 'Lazy loading does not work implicitly',
        body: 'With AsyncSession, accessing an unloaded relationship (`order.items`) cannot run a hidden blocking query, so it raises an error. Load relationships eagerly: `select(Order).options(selectinload(Order.items))`.',
      },
    ],
    examples: [
      {
        id: 'async-db-products',
        title: 'Async SQLAlchemy + aiosqlite',
        language: 'python',
        filename: 'main.py',
        description: 'Creates a table and two products at startup (lifespan), then an async endpoint awaits a SELECT.',
        code: `from contextlib import asynccontextmanager
from typing import Annotated, AsyncIterator

from fastapi import Depends, FastAPI
from sqlalchemy import String, select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

engine = create_async_engine("sqlite+aiosqlite:///./shop.db")
SessionLocal = async_sessionmaker(engine, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


class Product(Base):
    __tablename__ = "products"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(50))


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
    async with SessionLocal() as s:
        s.add_all([Product(name="Mug"), Product(name="Pen")])
        await s.commit()
    yield
    await engine.dispose()


app = FastAPI(lifespan=lifespan)


async def get_session() -> AsyncIterator[AsyncSession]:
    async with SessionLocal() as session:
        yield session


@app.get("/products")
async def list_products(session: Annotated[AsyncSession, Depends(get_session)]):
    result = await session.execute(select(Product).order_by(Product.id))  # await the I/O
    return [{"id": p.id, "name": p.name} for p in result.scalars()]


if __name__ == "__main__":
    from fastapi.testclient import TestClient

    with TestClient(app) as client:
        print(client.get("/products").text)`,
        lineByLine: [
          { lines: '9', text: 'The `+aiosqlite` part selects the async SQLite driver.' },
          { lines: '10', text: 'A factory for AsyncSession objects; `expire_on_commit=False` keeps objects usable after commit.' },
          { lines: '13-20', text: 'A normal SQLAlchemy 2.0 model.' },
          { lines: '23-32', text: 'Lifespan: create tables (run_sync bridges the sync metadata API) and seed two rows; dispose the engine on shutdown.' },
          { lines: '38-40', text: 'An async dependency with yield: one session per request, closed afterwards.' },
          { lines: '43-46', text: 'The query is awaited, so the loop can serve others meanwhile.' },
          { lines: '52', text: '`with TestClient(app)` runs the lifespan.' },
        ],
        run: 'python main.py',
        output: `[{"id":1,"name":"Mug"},{"id":2,"name":"Pen"}]`,
        outputNote: 'Real output, FastAPI 0.165 / SQLAlchemy 2.1 / aiosqlite 0.22.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using an async engine URL without the async driver installed (or a sync URL with create_async_engine).',
        why: 'SQLAlchemy raises an error that the driver is not async/available.',
        fix: 'Install `aiosqlite`/`asyncpg` and use `sqlite+aiosqlite://` / `postgresql+asyncpg://`.',
      },
      {
        mistake: 'Forgetting `await` on `session.execute` / `session.commit`.',
        why: 'Nothing is executed; you get coroutine objects and "never awaited" warnings.',
        fix: 'Await every AsyncSession call that does I/O.',
      },
    ],
    bestPractices: [
      'Go fully async or fully sync per code path; do not mix sync sessions into async endpoints.',
      'Eager-load relationships with selectinload.',
      'See m09 async-database for migrations, pooling and testing.',
    ],
    realWorld:
      'A ticketing API with flash sales uses asyncpg + AsyncSession. During peaks, thousands of concurrent requests wait on PostgreSQL without exhausting threads.',
    quiz: [
      {
        question: 'Which URL uses an async SQLite driver?',
        options: ['sqlite:///./shop.db', 'sqlite+aiosqlite:///./shop.db', 'sqlite+psycopg2://', 'async://shop.db'],
        answer: 1,
        explanation: 'The `+aiosqlite` suffix selects the async driver.',
      },
      {
        question: 'Is sync SQLAlchemy with def endpoints a valid choice?',
        options: ['No, FastAPI requires async DB', 'Yes — def endpoints run in the thread pool', 'Only for SQLite', 'Only in tests'],
        answer: 1,
        explanation: 'It is simpler and perfectly fine for many apps.',
      },
      {
        question: 'Accessing an unloaded relationship with AsyncSession…',
        options: ['Silently runs a query', 'Raises an error; use selectinload', 'Returns None', 'Blocks the loop forever'],
        answer: 1,
        explanation: 'Implicit lazy loading would need blocking I/O, so it is not allowed.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'async-http-requests',
    moduleId: 'm13',
    groupId: 'm13-fastapi',
    title: 'Async HTTP Requests with httpx.AsyncClient',
    summary: 'Call other APIs from async endpoints with a shared httpx.AsyncClient — and run several calls concurrently.',
    kind: 'tool',
    difficulty: 'intermediate',
    estimatedMinutes: 18,
    prerequisites: ['async-endpoints', 'lifespan-events'],
    related: ['blocking-vs-non-blocking', 'def-vs-async-def', 'custom-exception-handlers'],
    keywords: ['httpx', 'AsyncClient', 'requests', 'external API', 'asyncio.gather', 'timeout', 'raise_for_status', 'ASGITransport'],
    learningObjectives: [
      'Use httpx.AsyncClient inside async endpoints',
      'Create one shared client in lifespan and close it on shutdown',
      'Run several outgoing calls concurrently',
      'Set timeouts and handle errors',
    ],
    what:
      "**httpx** is a modern HTTP client with both sync (`httpx.Client`) and async (`httpx.AsyncClient`) APIs and a `requests`-like interface. `await client.get(url)` sends the request without blocking the event loop.",
    why:
      'Calling other services (payment providers, weather APIs, LLM providers, internal microservices) is the second most common wait in APIs. `requests` would block the loop; `httpx.AsyncClient` keeps your async endpoints concurrent.',
    how:
      "1. In `lifespan`, create one `httpx.AsyncClient(base_url=..., timeout=...)` and store it on `app.state`.\n2. In endpoints, `await request.app.state.http.get(...)`.\n3. For independent calls, `await asyncio.gather(...)`.\n4. Call `r.raise_for_status()` to turn 4xx/5xx from the upstream into exceptions.\n5. On shutdown, `await client.aclose()`.\n\nA shared client reuses TCP/TLS connections (connection pooling) — much faster than creating a client per request.",
    when:
      'Any outgoing HTTP call from an async endpoint.',
    whenNot:
      'In def endpoints use the sync `httpx.Client` (or requests). Do not create a new AsyncClient for every request in high-traffic code.',
    where:
      'API gateways, aggregation endpoints, webhooks, calling OpenAI/Anthropic-style APIs, internal microservice calls.',
    analogy:
      'Sending several letters at once and waiting for all replies, instead of sending one, waiting for its reply, then sending the next.',
    explanation: [
      {
        heading: 'Always set timeouts',
        body: 'httpx has a default 5-second timeout, but set it explicitly (`timeout=httpx.Timeout(5.0, connect=2.0)`). A slow upstream without a timeout can hold your request (and its resources) for a very long time.',
      },
      {
        heading: 'Handling upstream errors',
        body: "```python\ntry:\n    r = await http.get(\"/rates\")\n    r.raise_for_status()\nexcept httpx.TimeoutException:\n    raise HTTPException(504, \"Rates service timed out\")\nexcept httpx.HTTPStatusError:\n    raise HTTPException(502, \"Rates service error\")\n```\n502/504 tell clients the problem is upstream.",
      },
      {
        heading: 'ASGITransport for tests',
        body: '`httpx.ASGITransport(app=some_app)` sends requests straight into an ASGI app in-process. The example uses it to stand in for a real external API; in production you would only pass `base_url="https://..."`.',
      },
    ],
    examples: [
      {
        id: 'httpx-async-client',
        title: 'Sequential vs concurrent calls to a "weather API"',
        language: 'python',
        filename: 'main.py',
        description: 'A fake external weather service answers in 500 ms. Our app calls it for three cities sequentially (1.5 s) and concurrently (0.5 s), using one shared AsyncClient created in lifespan.',
        code: `import asyncio
import time
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI, Request

# ---- a fake "weather service" standing in for a real external API --------
weather_api = FastAPI()


@weather_api.get("/weather/{city}")
async def weather(city: str):
    await asyncio.sleep(0.5)  # the external API takes 500 ms to answer
    return {"city": city, "temp_c": {"paris": 18, "tokyo": 22, "lima": 16}[city]}


# ---- OUR app: calls the external API with httpx.AsyncClient ---------------
@asynccontextmanager
async def lifespan(app: FastAPI):
    # one shared client for the whole app (reuses connections)
    app.state.http = httpx.AsyncClient(
        transport=httpx.ASGITransport(app=weather_api),  # real code: no transport,
        base_url="http://weather.example",               # just base_url="https://api..."
        timeout=5.0,
    )
    yield
    await app.state.http.aclose()


app = FastAPI(lifespan=lifespan)


@app.get("/compare-sequential")
async def compare_sequential(request: Request):
    http: httpx.AsyncClient = request.app.state.http
    start = time.perf_counter()
    results = []
    for city in ("paris", "tokyo", "lima"):
        r = await http.get(f"/weather/{city}")      # one after another
        results.append(r.json())
    return {"took_s": round(time.perf_counter() - start, 2), "results": results}


@app.get("/compare-concurrent")
async def compare_concurrent(request: Request):
    http: httpx.AsyncClient = request.app.state.http
    start = time.perf_counter()
    responses = await asyncio.gather(                # all three at once
        *(http.get(f"/weather/{c}") for c in ("paris", "tokyo", "lima"))
    )
    for r in responses:
        r.raise_for_status()
    return {"took_s": round(time.perf_counter() - start, 2), "results": [r.json() for r in responses]}


if __name__ == "__main__":
    from fastapi.testclient import TestClient

    with TestClient(app) as client:  # "with" runs the lifespan
        print(client.get("/compare-sequential").text)
        print(client.get("/compare-concurrent").text)`,
        lineByLine: [
          { lines: '9-15', text: 'A separate FastAPI app simulating a slow external API (500 ms per call).' },
          { lines: '19-28', text: 'Lifespan creates ONE AsyncClient for the whole app and closes it at shutdown.' },
          { lines: '23-24', text: 'ASGITransport routes calls to the fake API in-process; in production, just set base_url.' },
          { lines: '34-42', text: 'Three awaits in a loop: each waits for the previous one → ~1.5 s.' },
          { lines: '45-53', text: 'gather sends all three at once → ~0.5 s. raise_for_status turns upstream errors into exceptions.' },
          { lines: '59', text: '`with TestClient(app)` triggers the lifespan so app.state.http exists.' },
        ],
        executionSteps: [
          'Startup: lifespan creates the shared AsyncClient.',
          '/compare-sequential: paris (0.5 s) → tokyo (0.5 s) → lima (0.5 s) = 1.51 s.',
          '/compare-concurrent: all three requests are in flight together = 0.5 s.',
          'Shutdown: the client is closed with aclose().',
        ],
        run: 'python main.py',
        output: `{"took_s":1.51,"results":[{"city":"paris","temp_c":18},{"city":"tokyo","temp_c":22},{"city":"lima","temp_c":16}]}
{"took_s":0.5,"results":[{"city":"paris","temp_c":18},{"city":"tokyo","temp_c":22},{"city":"lima","temp_c":16}]}`,
        outputNote: 'Real output, FastAPI 0.165 / httpx 0.29.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using `requests` inside async def.',
        why: 'It blocks the event loop for the whole network round trip.',
        fix: 'Use `httpx.AsyncClient` and await it.',
      },
      {
        mistake: '`async with httpx.AsyncClient() as c:` inside every request.',
        why: 'No connection reuse — a new TCP/TLS handshake each time, slower and heavier.',
        fix: 'Create one client in lifespan and share it.',
      },
      {
        mistake: 'Forgetting `raise_for_status()`.',
        why: 'A 500 from the upstream is treated as success and its error body becomes your data.',
        fix: 'Check status and map upstream failures to 502/504.',
      },
    ],
    bestPractices: [
      'One shared AsyncClient per app (lifespan), closed on shutdown.',
      'Explicit timeouts; map timeouts to 504 and upstream errors to 502.',
      'gather independent calls; consider limiting concurrency with asyncio.Semaphore for large fan-outs.',
    ],
    realWorld:
      'A currency service fetches rates from three providers concurrently, takes the median, and falls back gracefully if one provider times out — all with a single shared httpx.AsyncClient.',
    quiz: [
      {
        question: 'Why create one shared AsyncClient instead of one per request?',
        options: ['It is required by httpx', 'Connection pooling: reusing TCP/TLS connections is faster', 'To avoid timeouts', 'To make requests sequential'],
        answer: 1,
        explanation: 'A shared client keeps connections open and reuses them.',
      },
      {
        question: 'Three independent 0.5 s upstream calls with gather take about…',
        options: ['1.5 s', '0.5 s', '0.1 s', '3 s'],
        answer: 1,
        explanation: 'Real output: 0.5 s concurrently vs 1.51 s sequentially.',
      },
      {
        question: 'Which status best describes "the upstream API timed out"?',
        options: ['400', '404', '504', '422'],
        answer: 2,
        explanation: '504 Gateway Timeout signals an upstream timeout.',
      },
    ],
  },
];
