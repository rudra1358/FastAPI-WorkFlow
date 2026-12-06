import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: 'database-transactions',
    moduleId: 'm09',
    groupId: 'm09-advanced',
    title: 'Database Transactions',
    summary: 'A transaction groups several changes so they all succeed or all fail — session.begin() commits on success and rolls back on any error.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 22,
    prerequisites: ['session-management', 'sql-vs-nosql'],
    related: ['database-sessions', 'connection-pooling', 'crud-operations'],
    keywords: ['transaction', 'ACID', 'atomicity', 'commit', 'rollback', 'session.begin', 'begin_nested', 'savepoint', 'isolation level', 'with_for_update'],
    learningObjectives: [
      'Explain atomicity with a money-transfer example',
      'Use `with session.begin():` for automatic commit/rollback',
      'Know about savepoints, isolation levels and row locks',
    ],
    what:
      'A **transaction** is a group of database operations treated as **one unit**: either every operation is saved (**commit**) or none is (**rollback**). This is the **A** (atomicity) in ACID. SQLAlchemy sessions always work inside a transaction; `with session.begin():` makes the start and end explicit.',
    why:
      'Real operations have several steps. Transferring money = subtract from A **and** add to B. If the server crashes or a rule fails between the two steps without a transaction, money disappears or is created out of thin air. Transactions make such half-done states impossible.',
    how:
      '1. `BEGIN` — the database starts tracking your changes.\n2. Your statements run; other connections do not yet see the changes (isolation).\n3. If everything succeeds → `COMMIT`: all changes become permanent and visible at once.\n4. If anything fails (constraint violation, exception in your code, crash) → `ROLLBACK`: the database discards all of them.\n5. In SQLAlchemy: `with session.begin():` → commit at the end of the block, rollback if an exception escapes it.',
    when:
      'Any request that changes more than one row or table that must stay consistent: orders + stock, transfers, user + profile creation, "move item between lists".',
    whenNot:
      'Do not keep a transaction open while doing slow external work (calling a payment API, sending email, running an ML model). Long transactions hold locks and block other users. Do the slow work outside, then open a short transaction to save the result.',
    where:
      'Banking/payments, inventory, booking systems (no double-booking of seats), and every multi-step write in a FastAPI service layer.',
    analogy:
      'A transaction is like a vending machine purchase: the coin is only kept if the snack is delivered. If the snack gets stuck, you get your coin back — never "coin taken, no snack".',
    explanation: [
      {
        heading: 'Three ways to manage the transaction',
        body: '```python\n# 1) manual\nwith Session(engine) as s:\n    ...\n    s.commit()          # or s.rollback() on error\n\n# 2) session.begin() block\nwith Session(engine) as s, s.begin():\n    ...                 # commit/rollback automatic\n\n# 3) sessionmaker shortcut\nwith SessionLocal.begin() as s:\n    ...\n```',
      },
      {
        heading: 'Savepoints (nested transactions)',
        body: '`with session.begin_nested():` creates a **SAVEPOINT** — a checkpoint inside the outer transaction. If the inner block fails, only its changes are undone and the outer transaction can continue. Useful for "try to insert, and if it is a duplicate, skip it" inside a bigger batch.',
      },
      {
        heading: 'Isolation and locking (in short)',
        body: '- **Isolation level** controls what concurrent transactions can see (PostgreSQL default: READ COMMITTED). Set per engine: `create_engine(url, isolation_level="REPEATABLE READ")`.\n- **Row locks**: `select(Account).where(...).with_for_update()` locks the selected rows until commit, so two concurrent transfers cannot both read the old balance (prevents "lost updates"). SQLite locks the whole database for writes instead.',
      },
      {
        heading: 'Constraints are your safety net',
        body: 'A `CHECK (balance >= 0)` or `UNIQUE` constraint makes the database itself reject invalid states; combined with a transaction, a failed rule rolls back the whole operation, as the example shows.',
      },
    ],
    examples: [
      {
        id: 'transaction-transfer',
        title: 'An atomic money transfer — and what happens when it fails',
        language: 'python',
        filename: 'txn.py',
        code: `from sqlalchemy import CheckConstraint, String, create_engine, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column


class Base(DeclarativeBase):
    pass


class Account(Base):
    __tablename__ = "accounts"
    __table_args__ = (CheckConstraint("balance >= 0", name="no_negative_balance"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    owner: Mapped[str] = mapped_column(String(50))
    balance: Mapped[int]


engine = create_engine("sqlite://")
Base.metadata.create_all(engine)

with Session(engine) as s, s.begin():
    s.add_all([Account(owner="Asha", balance=100), Account(owner="Ben", balance=50)])


def transfer(amount: int) -> None:
    with Session(engine) as s:
        try:
            with s.begin():  # BEGIN ... COMMIT, or ROLLBACK on any exception
                asha = s.scalars(select(Account).where(Account.owner == "Asha")).one()
                ben = s.scalars(select(Account).where(Account.owner == "Ben")).one()
                ben.balance += amount  # step 1: credit Ben
                asha.balance -= amount  # step 2: debit Asha (may break the CHECK)
            print(f"transfer {amount}: committed")
        except IntegrityError:
            print(f"transfer {amount}: FAILED -> rolled back, nothing changed")


def balances():
    with Session(engine) as s:
        return {a.owner: a.balance for a in s.scalars(select(Account))}


transfer(30)
print(balances())
transfer(500)  # Asha only has 70
print(balances())`,
        lineByLine: [
          { lines: '12', text: 'A database rule: no account may go below zero.' },
          { lines: '21-22', text: 'Seed two accounts in a transaction (`s.begin()` commits automatically).' },
          { lines: '28', text: 'Everything inside this block is one transaction.' },
          { lines: '31-32', text: 'Two steps. Ben is credited first, so a failure in step 2 would leave money "created" — unless the whole thing is rolled back.' },
          { lines: '34-35', text: 'When the CHECK fails at commit time, `begin()` rolls back both steps and re-raises; we report it.' },
          { lines: '42-45', text: 'The first transfer succeeds; the second fails and leaves balances exactly as before — Ben was NOT credited.' },
        ],
        run: 'python txn.py',
        output: `transfer 30: committed
{'Asha': 70, 'Ben': 80}
transfer 500: FAILED -> rolled back, nothing changed
{'Asha': 70, 'Ben': 80}`,
        outputNote: 'Real output (SQLAlchemy 2.1, SQLite).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Calling `commit()` after each step of a multi-step operation.',
        why: 'If a later step fails, earlier steps are already permanent → inconsistent data.',
        fix: 'Commit once at the end (or use one `session.begin()` block).',
      },
      {
        mistake: 'Calling an external API inside an open transaction.',
        why: 'Locks are held for seconds; other requests wait or time out.',
        fix: 'Do slow I/O before/after; keep transactions short.',
      },
      {
        mistake: 'Reading a balance, computing in Python, writing it back without locking.',
        why: 'Two concurrent requests read the same old value; one update is lost.',
        fix: 'Use `with_for_update()` row locks, or atomic SQL updates (`balance = balance - :amount`).',
      },
    ],
    bestPractices: [
      'One transaction per unit of business work.',
      'Let constraints enforce invariants; let transactions make failures all-or-nothing.',
      'Keep transactions short; never wait on users or external services inside them.',
      'Map database errors to clear HTTP responses (409 Conflict, 400 Bad Request).',
    ],
    realWorld:
      'A cinema booking API locks the seat rows with `SELECT ... FOR UPDATE`, inserts the booking and marks seats taken in one transaction. Two users clicking the same seat at the same moment: one commits, the other gets a clean "seat already taken" error.',
    quiz: [
      {
        question: 'What does atomicity guarantee?',
        options: ['Data is encrypted', 'All operations in a transaction happen, or none do', 'Queries are fast', 'Only one user can connect'],
        answer: 1,
        explanation: 'Atomic = indivisible: commit everything or roll back everything.',
      },
      {
        question: 'What does `with session.begin():` do if an exception is raised inside?',
        options: ['Commits partial changes', 'Rolls back and re-raises', 'Retries automatically', 'Ignores the exception'],
        answer: 1,
        explanation: 'It rolls back the whole transaction and lets the exception propagate.',
      },
      {
        question: 'Which feature lets you undo only part of a transaction?',
        options: ['Savepoint (begin_nested)', 'refresh()', 'expire_on_commit', 'pool_pre_ping'],
        answer: 0,
        explanation: 'A SAVEPOINT can be rolled back without ending the outer transaction.',
      },
    ],
  },
  {
    id: 'connection-pooling',
    moduleId: 'm09',
    groupId: 'm09-advanced',
    title: 'Connection Pooling',
    summary: 'Reuse a small set of open database connections instead of opening a new one per request — and tune pool_size, max_overflow and pool_pre_ping.',
    kind: 'concept',
    difficulty: 'advanced',
    estimatedMinutes: 18,
    prerequisites: ['database-engines'],
    related: ['postgresql', 'async-database', 'horizontal-scaling', 'production-servers'],
    keywords: ['connection pool', 'QueuePool', 'pool_size', 'max_overflow', 'pool_timeout', 'pool_recycle', 'pool_pre_ping', 'PgBouncer', 'NullPool'],
    learningObjectives: [
      'Explain why connection pools exist',
      'Configure pool_size, max_overflow, pool_timeout, pool_recycle, pool_pre_ping',
      'Calculate total connections across workers and replicas',
    ],
    what:
      'A **connection pool** is a set of already-open database connections that the engine keeps and hands out on demand. When a session needs a connection it **checks one out** of the pool; when the session closes, the connection is **returned** (not closed) and reused by the next request. SQLAlchemy\'s default pool for server databases is `QueuePool`.',
    why:
      'Opening a PostgreSQL connection costs a TCP handshake, TLS negotiation, authentication and a new server process — often 5–50 ms. Doing that for every request wastes time and can overload the database. Databases also have a hard connection limit (Postgres default `max_connections = 100`). Pools make connections cheap to reuse and cap how many one app can open.',
    how:
      '1. The engine starts with an empty pool.\n2. A request needs a connection: if one is idle in the pool → use it; else if fewer than `pool_size` exist → open a new one.\n3. Under bursts, up to `max_overflow` extra connections may be opened temporarily (closed again when returned).\n4. If all `pool_size + max_overflow` are busy, the request **waits** up to `pool_timeout` seconds, then raises `TimeoutError`.\n5. `pool_pre_ping=True` tests a connection with a tiny query before handing it out (detects connections killed by the server/network).\n6. `pool_recycle=N` replaces connections older than N seconds.',
    when:
      'Always, implicitly — every engine has a pool. Tune it when you deploy to production, when you see "QueuePool limit ... reached" errors, or when the database reports too many connections.',
    whenNot:
      'Serverless functions (AWS Lambda) or setups with an external pooler like **PgBouncer** often use `poolclass=NullPool` (no app-side pool) to avoid holding idle connections per instance.',
    where:
      'Production configuration of every FastAPI + database deployment; DBAs will ask how many connections your service opens.',
    analogy:
      'A bike-sharing station: there are a fixed number of bikes (pool_size). You take one, ride, and return it for the next person. On a busy day the operator brings a few extra bikes (max_overflow). If none are left you wait at the station (pool_timeout).',
    explanation: [
      {
        heading: 'Do the math',
        body: 'Max connections per process = `pool_size + max_overflow` (defaults: 5 + 10 = 15).\n\nTotal = that × workers per container × containers. Example: 15 × 4 Uvicorn workers × 5 replicas = **300** — more than Postgres\' default limit of 100! Lower the pool, raise `max_connections`, or put PgBouncer in front.',
      },
      {
        heading: 'Typical production settings',
        body: '```python\nengine = create_engine(\n    settings.database_url,\n    pool_size=10,\n    max_overflow=5,\n    pool_timeout=30,\n    pool_recycle=1800,\n    pool_pre_ping=True,\n)\n```\nStart small and measure. More connections is not automatically faster: the database has limited CPU cores.',
      },
      {
        heading: 'Pools and async',
        body: '`create_async_engine` uses `AsyncAdaptedQueuePool` with the same parameters. Async apps can serve many requests with few connections — but each in-flight query still needs one, so the same math applies.',
      },
    ],
    examples: [
      {
        id: 'pool-status-demo',
        title: 'Watching the pool hand out and take back connections',
        language: 'python',
        filename: 'pool.py',
        code: `from sqlalchemy import create_engine, text

engine = create_engine(
    "sqlite:///./pool_demo.db",
    pool_size=5,         # connections kept open and reused
    max_overflow=10,     # extra temporary connections under burst load
    pool_timeout=30,     # seconds to wait for a free connection
    pool_recycle=1800,   # replace connections older than 30 min
    pool_pre_ping=True,  # test a connection before handing it out
)

print(type(engine.pool).__name__)
print(engine.pool.status())

for _ in range(3):
    with engine.connect() as conn:  # borrow...
        conn.execute(text("SELECT 1"))
    # ...and return to the pool when the block ends

print(engine.pool.status())
c1, c2 = engine.connect(), engine.connect()
print(engine.pool.status())
c1.close(); c2.close()
print(engine.pool.status())`,
        lineByLine: [
          { lines: '3-10', text: 'An engine with every common pool option spelled out (the same options apply to PostgreSQL/MySQL).' },
          { lines: '12-13', text: 'The pool class and its initial state: nothing opened yet.' },
          { lines: '15-18', text: 'Three sequential "requests" — they all reuse the **same single** connection.' },
          { lines: '20', text: 'One connection is now idle in the pool, ready for reuse.' },
          { lines: '21-22', text: 'Two at the same time: the idle one is reused and one more is opened → 2 checked out.' },
          { lines: '23-24', text: '`close()` returns them to the pool (they stay open for reuse).' },
        ],
        run: 'python pool.py',
        output: `QueuePool
Pool size: 5  Connections in pool: 0 Current Overflow: -5 Current Checked out connections: 0
Pool size: 5  Connections in pool: 1 Current Overflow: -4 Current Checked out connections: 0
Pool size: 5  Connections in pool: 0 Current Overflow: -3 Current Checked out connections: 2
Pool size: 5  Connections in pool: 2 Current Overflow: -3 Current Checked out connections: 0`,
        outputNote: 'Real output (SQLAlchemy 2.1). "Current Overflow" counts opened connections minus pool_size, so -5 means none opened yet, -3 means 2 exist.',
      },
    ],
    commonMistakes: [
      {
        mistake: '`TimeoutError: QueuePool limit of size 5 overflow 10 reached`.',
        why: 'Sessions are not being closed (leaked), or traffic needs more connections than allowed.',
        fix: 'First check that every session is closed (get_db with yield); then tune pool settings.',
      },
      {
        mistake: '`server closed the connection unexpectedly` after idle periods.',
        why: 'A firewall, proxy or the database dropped idle connections that the pool still thought were alive.',
        fix: 'Enable `pool_pre_ping=True` and set `pool_recycle`.',
      },
      {
        mistake: 'Scaling to many replicas without counting connections.',
        why: 'The database hits `max_connections` and refuses new ones.',
        fix: 'Compute the total, reduce per-process pools, or add PgBouncer.',
      },
    ],
    bestPractices: [
      'Enable `pool_pre_ping=True` in production.',
      'Keep total connections below the database limit with headroom for admin tools and migrations.',
      'Close sessions promptly — leaked sessions look like an undersized pool.',
      'Use PgBouncer (transaction pooling) when you have many app instances.',
    ],
    realWorld:
      'A startup scaled from 2 to 12 API pods and Postgres began rejecting connections. They reduced `pool_size` to 5 / `max_overflow` to 2 per worker and added PgBouncer; the database now sees a steady 40 connections.',
    quiz: [
      {
        question: 'What is the maximum number of connections one engine opens with default settings?',
        options: ['5', '10', '15', '100'],
        answer: 2,
        explanation: 'pool_size 5 + max_overflow 10 = 15.',
      },
      {
        question: 'What does pool_pre_ping do?',
        options: ['Pings the API', 'Tests a pooled connection before use and replaces it if dead', 'Speeds up queries', 'Logs SQL'],
        answer: 1,
        explanation: 'It issues a lightweight check so you never get a stale, closed connection.',
      },
      {
        question: 'What happens when all pooled + overflow connections are busy?',
        options: ['A new unlimited connection is opened', 'The request waits up to pool_timeout, then errors', 'The request is dropped silently', 'SQLite is used instead'],
        answer: 1,
        explanation: 'Checkout blocks until a connection is free or pool_timeout expires.',
      },
    ],
  },
  {
    id: 'async-database',
    moduleId: 'm09',
    groupId: 'm09-advanced',
    title: 'Async Database Operations (AsyncSession)',
    summary: 'Use create_async_engine, async_sessionmaker and AsyncSession with an async driver (aiosqlite, asyncpg) so database waits do not block the event loop.',
    kind: 'practice',
    difficulty: 'advanced',
    estimatedMinutes: 28,
    prerequisites: ['python-async-await', 'database-dependency', 'session-management'],
    related: ['async-endpoints', 'def-vs-async-def', 'database-relationships', 'sqlmodel-overview', 'lifespan-events'],
    keywords: ['async', 'AsyncSession', 'create_async_engine', 'async_sessionmaker', 'aiosqlite', 'asyncpg', 'await', 'greenlet', 'run_sync', 'expire_on_commit'],
    learningObjectives: [
      'Set up an async engine and session factory with an async driver',
      'Write async CRUD endpoints with await db.get / db.scalars / db.commit',
      'Create tables with run_sync in lifespan and dispose the engine on shutdown',
      'Avoid the classic async pitfalls (lazy loading, expire_on_commit, blocking drivers)',
    ],
    what:
      'SQLAlchemy has a full **asyncio** layer: `create_async_engine(...)` + `async_sessionmaker(...)` give you an `AsyncSession` whose I/O methods are awaited: `await session.execute(...)`, `await session.scalars(...)`, `await session.get(...)`, `await session.commit()`. It needs an **async driver**: `aiosqlite` for SQLite, `asyncpg` (or psycopg 3) for PostgreSQL, `aiomysql`/`asyncmy` for MySQL.',
    why:
      'In an `async def` endpoint, a normal (blocking) database call freezes the whole event loop — no other request can progress while waiting for the database. With an async driver, the endpoint `await`s the query and the event loop serves other requests meanwhile. This matters for apps that do lots of concurrent I/O (databases, HTTP calls, websockets).',
    how:
      '1. Install: `pip install "sqlalchemy[asyncio]" aiosqlite` (the extra installs `greenlet`, which SQLAlchemy uses internally).\n2. `engine = create_async_engine("sqlite+aiosqlite:///./app.db")`.\n3. `SessionLocal = async_sessionmaker(engine, expire_on_commit=False)`.\n4. Dependency: `async def get_db(): async with SessionLocal() as s: yield s`.\n5. Endpoints are `async def` and `await` every I/O call. `session.add()` is **not** awaited (it does no I/O).\n6. Create tables in lifespan with `async with engine.begin() as conn: await conn.run_sync(Base.metadata.create_all)` and call `await engine.dispose()` on shutdown.',
    when:
      'When your app is async-first (many concurrent requests, websockets, streaming, calls to other services) and you use `async def` endpoints that touch the database.',
    whenNot:
      'If your endpoints are plain `def` and the app is a typical CRUD API, sync SQLAlchemy is perfectly fine — FastAPI runs `def` endpoints in a thread pool so they do not block the loop. Async adds complexity (no lazy loading, more awaits). Never use a **sync** session inside an `async def` endpoint.',
    where:
      'High-concurrency APIs, real-time apps, and ML gateways that combine database lookups with calls to model servers. The full-stack FastAPI template and SQLModel both support async sessions.',
    analogy:
      'A waiter (event loop) taking orders at many tables. A sync database call is the waiter standing in the kitchen until the dish is ready; an async call is the waiter handing the order to the kitchen and serving other tables until the dish rings the bell.',
    explanation: [
      {
        heading: 'Sync vs async: what changes',
        body: '- `create_engine` → `create_async_engine`\n- `sessionmaker` → `async_sessionmaker`\n- `Session` → `AsyncSession`\n- `db.get(...)` → `await db.get(...)`\n- `db.scalars(stmt).all()` → `(await db.scalars(stmt)).all()`\n- `db.commit()` → `await db.commit()`; `db.refresh(x)` → `await db.refresh(x)`; `db.delete(x)` → `await db.delete(x)`\n- `db.add(x)` → unchanged (no I/O)\n- `select()` statements → **identical**',
      },
      {
        heading: 'Why expire_on_commit=False',
        body: 'With the default, attributes expire after commit and would be reloaded *implicitly* on next access. Implicit I/O is impossible in async code, so you would get a `MissingGreenlet` error when FastAPI serialises the object. `expire_on_commit=False` keeps the loaded values.',
      },
      {
        heading: 'No lazy loading',
        body: 'Accessing a relationship that was not loaded raises `MissingGreenlet` in async code. Eager-load with `select(...).options(selectinload(Parent.children))`, or configure `relationship(lazy="selectin")`.',
      },
      {
        heading: 'Driver URLs',
        body: '- SQLite: `sqlite+aiosqlite:///./app.db`\n- PostgreSQL: `postgresql+asyncpg://user:pass@host/db` (or `postgresql+psycopg://...` — psycopg 3 supports both modes)\n- MySQL: `mysql+aiomysql://user:pass@host/db`',
      },
    ],
    examples: [
      {
        id: 'async-sqlalchemy-api',
        title: 'An async CRUD API with aiosqlite',
        language: 'python',
        filename: 'async_db.py',
        code: `from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException
from pydantic import BaseModel, ConfigDict
from sqlalchemy import String, select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

engine = create_async_engine("sqlite+aiosqlite:///./async_app.db")
SessionLocal = async_sessionmaker(engine, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


class Item(Base):
    __tablename__ = "items"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100))


class ItemIn(BaseModel):
    name: str


class ItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str


async def get_db():
    async with SessionLocal() as session:
        yield session


DB = Annotated[AsyncSession, Depends(get_db)]


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    await engine.dispose()


app = FastAPI(lifespan=lifespan)


@app.post("/items", response_model=ItemOut, status_code=201)
async def create_item(data: ItemIn, db: DB):
    item = Item(name=data.name)
    db.add(item)  # add() is not awaited (no I/O yet)
    await db.commit()  # commit() talks to the DB -> await
    return item


@app.get("/items", response_model=list[ItemOut])
async def list_items(db: DB):
    result = await db.scalars(select(Item).order_by(Item.id))
    return result.all()


@app.get("/items/{item_id}", response_model=ItemOut)
async def read_item(item_id: int, db: DB):
    item = await db.get(Item, item_id)
    if item is None:
        raise HTTPException(404, "Item not found")
    return item`,
        lineByLine: [
          { lines: '7', text: 'The async API lives in `sqlalchemy.ext.asyncio`.' },
          { lines: '10', text: 'Async engine with the aiosqlite driver (note `+aiosqlite` in the URL).' },
          { lines: '11', text: 'Async session factory; `expire_on_commit=False` avoids implicit reloads after commit.' },
          { lines: '14-21', text: 'Models are written exactly the same as in sync code.' },
          { lines: '34-36', text: 'Async dependency: `async with` opens and closes the AsyncSession.' },
          { lines: '42-47', text: 'Lifespan: `run_sync` runs the (sync) `create_all` on the async connection; `dispose()` closes the pool on shutdown.' },
          { lines: '53-58', text: '`add()` is sync; `commit()` is awaited. The id is available after commit because of RETURNING/flush.' },
          { lines: '61-64', text: '`await db.scalars(...)` returns a ScalarResult; `.all()` itself is not awaited.' },
          { lines: '67-72', text: '`await db.get(...)` — same 404 pattern as before.' },
        ],
        executionSteps: [
          'With `TestClient(app)` (or Uvicorn) the lifespan runs: tables are created through the async engine.',
          'POST /items arrives; FastAPI awaits `get_db()` up to `yield` → an AsyncSession is injected.',
          '`create_item` adds the object, then awaits `commit()` — while aiosqlite waits on the file, the event loop is free for other requests.',
          'The returned object (values kept thanks to expire_on_commit=False) is serialised with ItemOut → 201.',
          'After the response, `get_db` resumes and the `async with` closes the session.',
        ],
        run: 'pip install fastapi "sqlalchemy[asyncio]" aiosqlite\nfastapi dev async_db.py',
        request: `POST /items {"name": "GPU"}
POST /items {"name": "SSD"}
GET  /items
GET  /items/2
GET  /items/9`,
        output: `POST /items -> 201 {"id":1,"name":"GPU"}
POST /items -> 201 {"id":2,"name":"SSD"}
GET /items -> 200 [{"id":1,"name":"GPU"},{"id":2,"name":"SSD"}]
GET /items/2 -> 200 {"id":2,"name":"SSD"}
GET /items/9 -> 404 {"detail":"Item not found"}`,
        outputNote: 'Real responses captured with FastAPI 0.165 TestClient, SQLAlchemy 2.1 and aiosqlite 0.22 on a fresh database file.',
      },
      {
        id: 'async-postgres-url',
        title: 'Switching the same code to PostgreSQL',
        language: 'python',
        code: `# pip install asyncpg
engine = create_async_engine(
    "postgresql+asyncpg://app_user:s3cret@localhost:5432/shop",
    pool_size=10,
    max_overflow=5,
    pool_pre_ping=True,
)`,
        description: 'Only the URL (and pool options) change; models, sessions and endpoints stay identical.',
        outputNote: 'Not executed here (requires a running PostgreSQL server).',
      },
    ],
    commonMistakes: [
      {
        mistake: '`ImportError: The SQLAlchemy asyncio module requires that the Python \'greenlet\' library is installed`.',
        why: 'The async layer depends on greenlet, which plain `pip install sqlalchemy` may not install.',
        fix: '`pip install "sqlalchemy[asyncio]"` (we hit exactly this error while writing this lesson).',
      },
      {
        mistake: 'Forgetting `await` (`db.commit()` without await).',
        why: 'You create a coroutine that never runs — nothing is saved; Python warns "coroutine was never awaited".',
        fix: 'Await every I/O method: execute, scalars, get, commit, refresh, delete, flush.',
      },
      {
        mistake: '`MissingGreenlet: greenlet_spawn has not been called` when returning an object.',
        why: 'Something triggered implicit I/O: an expired attribute after commit or a lazy relationship.',
        fix: 'Use `expire_on_commit=False` and eager-load relationships with selectinload.',
      },
      {
        mistake: 'Using a sync session (or `psycopg2`) inside `async def` endpoints.',
        why: 'Every query blocks the event loop, so the whole server stalls under load.',
        fix: 'Either async engine + AsyncSession, or make the endpoint a plain `def`.',
      },
    ],
    bestPractices: [
      'Pick one style per app: sync sessions with `def` endpoints, or async sessions with `async def` endpoints.',
      'Always `expire_on_commit=False` for AsyncSession.',
      'Eager-load relationships explicitly in async code.',
      'Dispose the engine in lifespan shutdown.',
    ],
    realWorld:
      'A chat backend handles thousands of websocket connections. Each incoming message is saved with `await session.commit()` via asyncpg; while Postgres writes, the same worker keeps relaying other users\' messages.',
    quiz: [
      {
        question: 'Which call is NOT awaited with AsyncSession?',
        options: ['session.commit()', 'session.add(obj)', 'session.get(Item, 1)', 'session.execute(stmt)'],
        answer: 1,
        explanation: '`add()` only registers the object in memory; it performs no I/O.',
      },
      {
        question: 'Which URL uses an async SQLite driver?',
        options: ['sqlite:///./app.db', 'sqlite+aiosqlite:///./app.db', 'async+sqlite://app.db', 'sqlite+asyncpg:///app.db'],
        answer: 1,
        explanation: 'The `+aiosqlite` driver part selects the async driver.',
      },
      {
        question: 'Why is `expire_on_commit=False` recommended for AsyncSession?',
        options: ['It makes commits faster', 'It prevents implicit reloads (I/O) after commit, which async cannot do', 'It enables lazy loading', 'It is required by aiosqlite'],
        answer: 1,
        explanation: 'Expired attributes would need a hidden reload; in async that raises MissingGreenlet.',
      },
      {
        question: 'How do you run `Base.metadata.create_all` with an async engine?',
        options: ['await Base.metadata.create_all(engine)', 'async with engine.begin() as conn: await conn.run_sync(Base.metadata.create_all)', 'It is impossible', 'engine.sync_create_all()'],
        answer: 1,
        explanation: '`run_sync` runs a sync function on the async connection.',
      },
    ],
  },
  {
    id: 'sqlmodel-overview',
    moduleId: 'm09',
    groupId: 'm09-advanced',
    title: 'SQLModel: SQLAlchemy + Pydantic in One Class',
    summary: 'SQLModel (by FastAPI\'s author) lets one class be both a Pydantic model and a SQLAlchemy table, reducing duplication for simple CRUD apps.',
    kind: 'tool',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['sqlalchemy-models', 'pydantic-basemodel', 'fastapi-crud-api'],
    related: ['sqlalchemy-orm', 'async-database', 'response-model'],
    keywords: ['sqlmodel', 'table=True', 'Field', 'session.exec', 'HeroCreate', 'HeroPublic', 'model_validate'],
    learningObjectives: [
      'Define SQLModel table models and data models with inheritance',
      'Build a small CRUD API with SQLModel',
      'Compare SQLModel with "plain SQLAlchemy + Pydantic" and choose',
    ],
    what:
      '**SQLModel** is a library by Sebastián Ramírez (the creator of FastAPI) built **on top of SQLAlchemy and Pydantic**. A class that inherits from `SQLModel` *is* a Pydantic model; add `table=True` and it is *also* a SQLAlchemy table model. Data-only classes (without `table=True`) act as API schemas, and inheritance lets them share fields.',
    why:
      'With plain SQLAlchemy you write a model **and** several similar Pydantic schemas — the same fields typed twice. SQLModel lets you declare the shared fields once (`HeroBase`) and derive the table (`Hero`) and the API schemas (`HeroCreate`, `HeroPublic`) from it. It is what the official FastAPI SQL tutorial uses today.',
    how:
      '1. `pip install sqlmodel`.\n2. `class HeroBase(SQLModel)` — shared fields.\n3. `class Hero(HeroBase, table=True)` — adds `id` with `Field(primary_key=True)`; this is the table.\n4. `class HeroCreate(HeroBase)` / `class HeroPublic(HeroBase)` — input/output schemas.\n5. Use `SQLModel.metadata.create_all(engine)`, `Session`, `select`, and `session.exec(select(Hero))` (a typed convenience over `execute`/`scalars`).\n6. `Hero.model_validate(hero_create)` converts the input schema into a table object.',
    when:
      'New FastAPI CRUD projects where models and schemas are very similar, teams who want fewer classes, and learners following the official FastAPI docs.',
    whenNot:
      'Very complex domains where the database shape and API shape differ a lot, heavy use of advanced SQLAlchemy features (it still works — SQLModel exposes SQLAlchemy — but you mix two styles), or teams that prefer strict separation between persistence and API layers.',
    where:
      'The official FastAPI tutorial (SQL Databases section) and the full-stack FastAPI template.',
    analogy:
      'Plain SQLAlchemy + Pydantic is having separate forms for the archive and for the reception desk. SQLModel is one master form with tear-off sections: the archive keeps the full form, the reception gets just the parts it needs.',
    explanation: [
      {
        heading: 'SQLModel vs SQLAlchemy + Pydantic',
        body: '- **Classes** — SQLModel: one base + small subclasses. SQLAlchemy+Pydantic: an ORM model plus separate schemas.\n- **Duplication** — SQLModel: less. SQLAlchemy+Pydantic: fields repeated.\n- **Power** — both have full SQLAlchemy underneath; complex relationships/queries are better documented in plain SQLAlchemy.\n- **Separation** — SQLAlchemy+Pydantic keeps DB and API layers strictly apart; SQLModel blurs them (you must still be careful not to return table models with secret fields).\n- **Maturity** — SQLAlchemy is ~20 years old; SQLModel is younger (still 0.0.x versions) but widely used.',
      },
      {
        heading: 'Validation note',
        body: 'Table models (`table=True`) **do not validate** on `Hero(...)` construction, for performance and SQLAlchemy compatibility. That is why you validate input with a data model (`HeroCreate`) and convert it with `Hero.model_validate(...)`.',
      },
    ],
    examples: [
      {
        id: 'sqlmodel-heroes-api',
        title: 'A small SQLModel CRUD API, verified with TestClient',
        language: 'python',
        filename: 'sqlm.py',
        code: `from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException
from fastapi.testclient import TestClient
from sqlmodel import Field, Session, SQLModel, create_engine, select


class HeroBase(SQLModel):
    name: str = Field(index=True)
    age: int | None = None


class Hero(HeroBase, table=True):  # table=True -> this is a DB table
    id: int | None = Field(default=None, primary_key=True)


class HeroCreate(HeroBase):  # plain Pydantic-style model for input
    pass


class HeroPublic(HeroBase):  # output schema
    id: int


engine = create_engine("sqlite:///./heroes.db", connect_args={"check_same_thread": False})
SQLModel.metadata.create_all(engine)


def get_session():
    with Session(engine) as session:
        yield session


SessionDep = Annotated[Session, Depends(get_session)]
app = FastAPI()


@app.post("/heroes", response_model=HeroPublic)
def create_hero(hero: HeroCreate, session: SessionDep):
    db_hero = Hero.model_validate(hero)
    session.add(db_hero)
    session.commit()
    session.refresh(db_hero)
    return db_hero


@app.get("/heroes", response_model=list[HeroPublic])
def list_heroes(session: SessionDep):
    return session.exec(select(Hero)).all()


@app.get("/heroes/{hero_id}", response_model=HeroPublic)
def read_hero(hero_id: int, session: SessionDep):
    hero = session.get(Hero, hero_id)
    if not hero:
        raise HTTPException(status_code=404, detail="Hero not found")
    return hero


client = TestClient(app)
print(client.post("/heroes", json={"name": "Deadpond", "age": 30}).json())
print(client.post("/heroes", json={"name": "Spider-Boy"}).json())
print(client.get("/heroes").json())
print(client.get("/heroes/5").status_code, client.get("/heroes/5").json())
print(client.post("/heroes", json={"age": "old"}).status_code)`,
        lineByLine: [
          { lines: '5', text: 'SQLModel re-exports `Session`, `select`, `create_engine` and its own `Field`.' },
          { lines: '8-10', text: 'Shared fields written once. `Field(index=True)` adds a database index.' },
          { lines: '13-14', text: '`table=True` turns this subclass into a real table with an auto-generated id.' },
          { lines: '17-22', text: 'Data models: what clients send (no id) and what they receive (id required).' },
          { lines: '25-26', text: 'Same engine idea as SQLAlchemy; `SQLModel.metadata` holds all `table=True` classes.' },
          { lines: '29-34', text: 'The familiar per-request session dependency.' },
          { lines: '40', text: '`model_validate` turns the validated input into a table object.' },
          { lines: '49', text: '`session.exec(select(Hero))` returns Hero objects directly.' },
        ],
        run: 'pip install sqlmodel\npython sqlm.py',
        output: `{'name': 'Deadpond', 'age': 30, 'id': 1}
{'name': 'Spider-Boy', 'age': None, 'id': 2}
[{'name': 'Deadpond', 'age': 30, 'id': 1}, {'name': 'Spider-Boy', 'age': None, 'id': 2}]
404 {'detail': 'Hero not found'}
422`,
        outputNote: 'Real output (SQLModel 0.0.50, FastAPI 0.165) on a fresh heroes.db.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using the table model (`Hero`) as the request body.',
        why: 'Clients could set `id`, and table models skip validation on construction.',
        fix: 'Accept `HeroCreate`, convert with `Hero.model_validate()`.',
      },
      {
        mistake: 'Returning a table model with secret fields (`hashed_password`) without a response model.',
        why: 'All columns are serialised to the client.',
        fix: 'Always set `response_model` to a public data model.',
      },
    ],
    bestPractices: [
      'Follow the Base / Table / Create / Public / Update pattern.',
      'Drop down to SQLAlchemy APIs when you need advanced features — they are fully available.',
      'Use Alembic for migrations exactly as with SQLAlchemy (target `SQLModel.metadata`).',
    ],
    realWorld:
      'A small team building an internal inventory API chose SQLModel: 6 resources, each with one base class and 3–4 tiny subclasses, half the code of their previous SQLAlchemy + Pydantic project.',
    quiz: [
      {
        question: 'What does `table=True` do on a SQLModel class?',
        options: ['Validates input', 'Makes it a database table model', 'Creates an API endpoint', 'Enables async'],
        answer: 1,
        explanation: 'Only classes with table=True are mapped to tables; others are data/schema models.',
      },
      {
        question: 'SQLModel is built on top of…',
        options: ['Django ORM and Marshmallow', 'SQLAlchemy and Pydantic', 'Peewee and attrs', 'Tortoise ORM'],
        answer: 1,
        explanation: 'It combines SQLAlchemy (database) and Pydantic (validation/serialisation).',
      },
      {
        question: 'How do you turn a validated HeroCreate into a table object?',
        options: ['Hero(hero)', 'Hero.model_validate(hero)', 'hero.to_table()', 'session.convert(hero)'],
        answer: 1,
        explanation: '`model_validate` builds a Hero from the HeroCreate data.',
      },
    ],
  },
];
