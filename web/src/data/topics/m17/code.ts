import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'layered-architecture',
    moduleId: 'm17',
    groupId: 'm17-code',
    title: 'Layered Architecture',
    summary: 'Split the code into presentation (routes), business (services) and data access (repositories) layers that only call downwards.',
    kind: 'pattern',
    difficulty: 'industry',
    estimatedMinutes: 20,
    prerequisites: ['project-structure', 'dependency-injection'],
    related: ['service-layer', 'repository-pattern', 'clean-architecture', 'dtos-and-schemas'],
    keywords: ['layers', 'n-tier', 'presentation layer', 'business layer', 'data access layer', 'separation of concerns', 'routers services repositories'],
    learningObjectives: [
      'Name the three classic layers and the job of each',
      'Explain the dependency rule: upper layers call lower layers, never the reverse',
      'Organise a FastAPI project into routers, services and repositories',
    ],
    what:
      '**Layered architecture** organises code into horizontal layers, each with one responsibility:\n\n1. **Presentation / API layer**: FastAPI routers. Parse HTTP input (via Pydantic schemas), call a service, turn results or errors into HTTP responses.\n2. **Business / service layer**: the rules of your domain ("a task cannot be completed twice", "orders over 10 items get a discount"). No HTTP, no SQL.\n3. **Data access layer**: repositories that read/write the database (SQLAlchemy). No business rules.\n\nThe rule: each layer only **calls the layer below it**.',
    why:
      'When everything lives inside the route function (validation, rules, SQL, HTTP errors), code gets duplicated (a CLI or background job needs the same rule), is hard to test (you need HTTP and a database to test a discount rule) and hard to change (switching the database touches every endpoint). Layers give each concern one home.',
    how:
      '1. A request hits a **router** function; Pydantic has already validated the body.\n2. The router calls a **service** method with plain Python values.\n3. The service applies rules and uses a **repository** to load/save data.\n4. The repository runs SQL through SQLAlchemy and returns model objects.\n5. The service returns a result or raises a *domain* exception (e.g. `AlreadyDone`).\n6. The router maps the result to a response schema, or the exception to an HTTP status (404, 409).\n7. FastAPI’s `Depends` wires the layers together (session → repository → service).',
    when:
      'Medium-sized and larger apps, apps with real business rules, and anything maintained by more than one person for more than a few months.',
    whenNot:
      'A tiny CRUD API with no business rules (a thin wrapper over tables) may not need three layers; a router + SQLAlchemy is fine. Do not create "pass-through" services that only forward calls everywhere just for ceremony.',
    where:
      'Most professional FastAPI codebases: `app/api/routes/`, `app/services/`, `app/repositories/` (or per-feature folders containing `router.py`, `service.py`, `repository.py`).',
    analogy:
      'A restaurant: the waiter (router) takes orders and brings food, the chef (service) decides how dishes are made, and the storeroom keeper (repository) fetches ingredients. The waiter never cooks and the chef never takes payments.',
    explanation: [
      {
        heading: 'Folder layout (by feature, layered inside)',
        body: '```text\napp/\n  main.py\n  core/config.py, db.py\n  tasks/\n    router.py       # presentation: HTTP <-> schemas\n    schemas.py      # DTOs (Pydantic)\n    service.py      # business rules\n    repository.py   # SQLAlchemy queries\n    models.py       # ORM tables\n```\nGrouping by feature first and layering inside each feature scales better than three giant top-level folders.',
      },
      {
        heading: 'Domain exceptions, not HTTPException, in services',
        body: 'Services raise `TaskNotFound` / `AlreadyDone`, not `HTTPException(404)`. HTTP is the presentation layer’s concern; the same service might be used by a CLI or a queue worker where status codes mean nothing. Map them in the router or with a global exception handler (m12).',
      },
    ],
    visual: {
      type: 'sequence',
      title: 'A call flowing down the layers',
      actors: [
        { id: 'client', label: 'Client', icon: 'Globe', color: 'sky' },
        { id: 'router', label: 'Router (API)', icon: 'Route', color: 'emerald' },
        { id: 'service', label: 'Service', icon: 'Brain', color: 'violet' },
        { id: 'repo', label: 'Repository', icon: 'Database', color: 'orange' },
      ],
      steps: [
        { from: 'client', to: 'router', label: 'POST /tasks/1/complete', detail: 'HTTP request; path and body validated by FastAPI/Pydantic.' },
        { from: 'router', to: 'service', label: 'complete(task_id=1)', detail: 'Plain Python call, no HTTP objects passed down.' },
        { from: 'service', to: 'repo', label: 'get(1)', detail: 'The service asks for data; it does not know SQL.' },
        { from: 'repo', to: 'service', label: 'Task row', detail: 'Repository runs SELECT and returns an object.' },
        { from: 'service', to: 'repo', label: 'update(task)', detail: 'Rule passed (not done yet) → save.' },
        { from: 'service', to: 'router', label: 'task / AlreadyDone', detail: 'Returns the result or raises a domain exception.' },
        { from: 'router', to: 'client', label: '200 / 409', detail: 'The router translates the outcome into HTTP.' },
      ],
    },
    examples: [
      {
        id: 'layers-trace',
        title: 'Three layers, traced',
        language: 'python',
        filename: 'layers.py',
        description: 'Framework-free so the call path is visible. Each layer prints when it runs.',
        runnable: true,
        code: `# ----- Data access layer: knows SQL/storage, nothing about HTTP -----
class TaskRepository:
    def __init__(self):
        self._rows = {1: {"id": 1, "title": "Write report", "done": False}}

    def get(self, task_id: int) -> dict | None:
        print("  [repository] SELECT * FROM tasks WHERE id =", task_id)
        return self._rows.get(task_id)

    def update(self, task: dict) -> None:
        print("  [repository] UPDATE tasks SET done =", task["done"])
        self._rows[task["id"]] = task


# ----- Business (service) layer: rules, knows nothing about HTTP or SQL -----
class TaskNotFound(Exception): ...
class AlreadyDone(Exception): ...


class TaskService:
    def __init__(self, repo: TaskRepository):
        self.repo = repo

    def complete(self, task_id: int) -> dict:
        print("  [service] applying business rules")
        task = self.repo.get(task_id)
        if task is None:
            raise TaskNotFound
        if task["done"]:
            raise AlreadyDone  # rule: cannot complete twice
        task["done"] = True
        self.repo.update(task)
        return task


# ----- Presentation (API) layer: HTTP in, HTTP out -----
def post_complete(task_id: int) -> tuple[int, dict]:
    print(f"[router] POST /tasks/{task_id}/complete")
    try:
        return 200, TaskService(task_repo).complete(task_id)
    except TaskNotFound:
        return 404, {"detail": "Task not found"}
    except AlreadyDone:
        return 409, {"detail": "Task already completed"}


task_repo = TaskRepository()
print(post_complete(1))
print(post_complete(1))
print(post_complete(9))`,
        lineByLine: [
          { lines: '2-12', text: 'Repository: the only code that touches storage (a dict here, SQLAlchemy in real life).' },
          { lines: '16-17', text: 'Domain exceptions: business outcomes, not HTTP codes.' },
          { lines: '20-33', text: 'Service: enforces the rule "cannot complete twice" using the repository.' },
          { lines: '37-44', text: 'Presentation: in FastAPI this is the route function; it maps outcomes to status codes.' },
          { lines: '47-50', text: 'Complete task 1, try again (rule violation), then an unknown task.' },
        ],
        output: `[router] POST /tasks/1/complete
  [service] applying business rules
  [repository] SELECT * FROM tasks WHERE id = 1
  [repository] UPDATE tasks SET done = True
(200, {'id': 1, 'title': 'Write report', 'done': True})
[router] POST /tasks/1/complete
  [service] applying business rules
  [repository] SELECT * FROM tasks WHERE id = 1
(409, {'detail': 'Task already completed'})
[router] POST /tasks/9/complete
  [service] applying business rules
  [repository] SELECT * FROM tasks WHERE id = 9
(404, {'detail': 'Task not found'})`,
        outputNote: 'Real output (Python 3.13). The next two topics show the repository and service with real FastAPI + SQLAlchemy.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Raising HTTPException inside services.',
        why: 'Ties business logic to HTTP; unusable from workers/CLIs and harder to test.',
        fix: 'Raise domain exceptions; translate in the API layer.',
      },
      {
        mistake: 'Routers calling repositories directly for some features and services for others.',
        why: 'Rules get bypassed inconsistently.',
        fix: 'Pick one rule per project (e.g. writes always go through services) and stick to it.',
      },
      {
        mistake: 'Lower layers importing upper layers (repository importing a router).',
        why: 'Circular imports and tangled dependencies.',
        fix: 'Dependencies point downward only.',
      },
    ],
    bestPractices: [
      'Thin routers, rich services, dumb repositories.',
      'Wire layers with `Depends` so tests can override any layer.',
      'Group by feature, layer inside the feature.',
    ],
    realWorld:
      'A logistics company’s FastAPI app exposes shipment creation via REST and via a Kafka consumer. Both entry points call the same `ShipmentService.create()`, so validation and pricing rules exist exactly once.',
    quiz: [
      {
        question: 'Where does the rule "orders over 10 items get 10% off" belong?',
        options: ['Router', 'Service layer', 'Repository', 'Pydantic schema'],
        answer: 1,
        explanation: 'Business rules live in services.',
      },
      {
        question: 'Which direction may layers call?',
        options: ['Any direction', 'Downward only (API → service → repository)', 'Upward only', 'Only sideways'],
        answer: 1,
        explanation: 'The dependency rule keeps layers independent.',
      },
      {
        question: 'Why should services raise domain exceptions instead of HTTPException?',
        options: ['HTTPException is deprecated', 'So the same logic works outside HTTP (workers, CLIs) and stays testable', 'For speed', 'Pydantic requires it'],
        answer: 1,
        explanation: 'HTTP is a presentation detail.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'clean-architecture',
    moduleId: 'm17',
    groupId: 'm17-code',
    title: 'Clean Architecture (Ports and Adapters)',
    summary: 'Put business rules at the centre, depend on interfaces (ports), and plug frameworks and databases in from the outside (adapters).',
    kind: 'pattern',
    difficulty: 'industry',
    estimatedMinutes: 25,
    prerequisites: ['layered-architecture', 'python-classes-oop'],
    related: ['repository-pattern', 'service-layer', 'dependency-injection', 'modular-monolith'],
    keywords: ['clean architecture', 'hexagonal', 'ports and adapters', 'onion architecture', 'dependency inversion', 'Protocol', 'use case', 'domain'],
    learningObjectives: [
      'Explain the dependency rule: source code dependencies point inwards',
      'Separate domain entities, use cases, ports and adapters',
      'Use `typing.Protocol` to define ports in Python',
      'Judge when the extra abstraction pays off',
    ],
    what:
      '**Clean Architecture** (Robert C. Martin), **Hexagonal Architecture / Ports and Adapters** (Alistair Cockburn) and **Onion Architecture** are variations of one idea: arrange code in concentric circles.\n\n- **Domain (centre)**: entities and business rules in plain Python, with no FastAPI, SQLAlchemy or HTTP.\n- **Application / use cases**: orchestrate a business action (e.g. *WithdrawMoney*), depending on **ports**: interfaces describing what they need ("something that can load and save accounts", "something that can send notifications").\n- **Adapters (outside)**: concrete implementations of ports: a SQLAlchemy repository, an email sender, and on the input side the FastAPI routes that call use cases.\n\nThe **dependency rule**: code in inner circles never imports outer circles.',
    why:
      'The business rules (the valuable part) become independent of frameworks and infrastructure: you can unit-test them in milliseconds, swap PostgreSQL for another store, or call the same use case from HTTP, a CLI or a queue consumer. Framework upgrades touch only adapters.',
    how:
      '1. Write entities with behaviour (`Account.withdraw()` enforces "no overdraft").\n2. Define ports as `Protocol` classes (`AccountStore`, `Notifier`).\n3. Write use cases that receive ports in their constructor (dependency injection) and coordinate entities.\n4. Implement adapters: `SqlAlchemyAccountStore`, `EmailNotifier`, plus in-memory fakes for tests.\n5. In a **composition root** (FastAPI dependencies or app startup), create concrete adapters and pass them to use cases.\n\nThis is the *Dependency Inversion Principle*: high-level policy depends on abstractions; low-level details implement them.',
    when:
      'Complex, long-lived domains (finance, healthcare, logistics), systems with several entry points, or where infrastructure is likely to change.',
    whenNot:
      'For straightforward CRUD apps it adds files and indirection with little benefit; layered architecture with a repository is usually enough. Do not create a port for something you will never swap and do not need to fake.',
    where:
      'Enterprise backends and DDD-style codebases; many FastAPI project templates offer a "clean architecture" variant with `domain/`, `application/`, `infrastructure/` and `api/` packages.',
    analogy:
      'A laptop and its USB ports. The laptop (domain + use cases) defines a standard port; any keyboard, mouse or drive (adapters) that fits the port works. The laptop does not care which brand you plug in.',
    explanation: [
      {
        heading: 'Typical package layout',
        body: '```text\napp/\n  domain/          # entities, value objects, domain errors (pure Python)\n  application/     # use cases + ports (Protocols)\n  infrastructure/  # adapters: SQLAlchemy repos, email, payment gateways\n  api/             # FastAPI routers (input adapters) + DTO schemas\n  main.py          # composition root: wiring\n```',
      },
      {
        heading: 'Relation to layered architecture',
        body: 'Layered: API → service → repository (the service imports the concrete repository). Clean: the use case depends on a **port** it owns; the repository *implements* that port. The arrow from infrastructure points **inward**, so the core has zero infrastructure imports.',
      },
    ],
    examples: [
      {
        id: 'clean-arch-demo',
        title: 'Domain, use case, ports, adapters and wiring',
        language: 'python',
        filename: 'clean.py',
        runnable: true,
        code: `from dataclasses import dataclass
from typing import Protocol


# ===== Domain (innermost): pure Python, knows nothing about frameworks =====
@dataclass
class Account:
    id: int
    owner: str
    balance: float

    def withdraw(self, amount: float) -> None:
        if amount <= 0:
            raise ValueError("Amount must be positive")
        if amount > self.balance:
            raise ValueError("Insufficient funds")
        self.balance -= amount


# ===== Application (use cases) + ports (interfaces it needs) =====
class AccountStore(Protocol):
    def load(self, account_id: int) -> Account: ...
    def save(self, account: Account) -> None: ...


class Notifier(Protocol):
    def send(self, to: str, message: str) -> None: ...


class WithdrawMoney:
    def __init__(self, store: AccountStore, notifier: Notifier):
        self.store = store
        self.notifier = notifier

    def execute(self, account_id: int, amount: float) -> float:
        account = self.store.load(account_id)
        account.withdraw(amount)  # business rule lives in the domain
        self.store.save(account)
        self.notifier.send(account.owner, f"You withdrew {amount:.2f}")
        return account.balance


# ===== Infrastructure (outermost): adapters that implement the ports =====
class InMemoryAccountStore:
    def __init__(self):
        self.rows = {1: Account(1, "ada", 100.0)}

    def load(self, account_id: int) -> Account:
        return self.rows[account_id]

    def save(self, account: Account) -> None:
        self.rows[account.id] = account


class ConsoleNotifier:
    def send(self, to: str, message: str) -> None:
        print(f"[notify {to}] {message}")


# ===== Composition root: wire concrete adapters into the use case =====
use_case = WithdrawMoney(InMemoryAccountStore(), ConsoleNotifier())
print("new balance:", use_case.execute(1, 30))
try:
    use_case.execute(1, 500)
except ValueError as e:
    print("rejected:", e)`,
        lineByLine: [
          { lines: '6-17', text: 'Entity with behaviour. The overdraft rule lives here, testable without any framework.' },
          { lines: '21-27', text: 'Ports: `Protocol` classes describe what the use case needs. Any class with matching methods satisfies them (structural typing), with no inheritance required.' },
          { lines: '30-40', text: 'Use case: depends only on the ports and the entity. It never imports SQLAlchemy or FastAPI.' },
          { lines: '44-56', text: 'Adapters. In production: `SqlAlchemyAccountStore`, `SendGridNotifier`. In tests: these in-memory ones.' },
          { lines: '60-65', text: 'Composition root picks concrete adapters. In FastAPI this is your `Depends` providers; the route then calls `use_case.execute()`.' },
        ],
        output: `[notify ada] You withdrew 30.00
new balance: 70.0
rejected: Insufficient funds`,
        outputNote: 'Real output (Python 3.13).',
      },
      {
        id: 'clean-arch-fastapi-wiring',
        title: 'Plugging the use case into FastAPI (input adapter)',
        language: 'python',
        code: `from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException

app = FastAPI()
store = InMemoryAccountStore()  # swap for a SQLAlchemy adapter in production


def get_withdraw_use_case() -> WithdrawMoney:
    return WithdrawMoney(store, ConsoleNotifier())


@app.post("/accounts/{account_id}/withdraw")
def withdraw(account_id: int, amount: float,
             use_case: Annotated[WithdrawMoney, Depends(get_withdraw_use_case)]):
    try:
        return {"balance": use_case.execute(account_id, amount)}
    except ValueError as e:
        raise HTTPException(status_code=409, detail=str(e))`,
        description: 'Continuation of the file above (same classes). The route is just another adapter: it converts HTTP into a use-case call and domain errors into status codes.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Importing SQLAlchemy models or FastAPI into the domain package.',
        why: 'Breaks the dependency rule; the core is coupled to infrastructure again.',
        fix: 'Keep ORM models in infrastructure and map to/from domain entities.',
      },
      {
        mistake: 'Creating ports and adapters for everything in a small CRUD app.',
        why: 'Many files, little behaviour: slower to develop, harder for newcomers.',
        fix: 'Apply it where the domain is complex; keep simple parts simple.',
      },
    ],
    bestPractices: [
      'Put real business rules in entities/use cases, not in adapters.',
      'Use in-memory adapters for fast unit tests of use cases.',
      'Wire everything in one composition root (FastAPI dependencies).',
    ],
    realWorld:
      'A payments company keeps fee and compliance rules in a pure-Python domain package with thousands of fast unit tests. When they replaced their payment provider, only one adapter changed; the domain and use cases were untouched.',
    quiz: [
      {
        question: 'In clean architecture, which way do source-code dependencies point?',
        options: ['Outward, towards frameworks', 'Inward, towards the domain', 'Randomly', 'Only to the database'],
        answer: 1,
        explanation: 'The dependency rule.',
      },
      {
        question: 'What is a "port" in ports and adapters?',
        options: ['A TCP port', 'An interface the core defines for what it needs', 'A Docker image', 'A database table'],
        answer: 1,
        explanation: 'Adapters implement ports.',
      },
      {
        question: 'When is clean architecture probably overkill?',
        options: ['A complex banking domain', 'A simple CRUD API with almost no business rules', 'A system with HTTP and queue entry points', 'A long-lived enterprise product'],
        answer: 1,
        explanation: 'The indirection costs more than it returns.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'repository-pattern',
    moduleId: 'm17',
    groupId: 'm17-code',
    title: 'The Repository Pattern',
    summary: 'Hide all database queries for an entity behind one class, so the rest of the app asks for objects, not SQL.',
    kind: 'pattern',
    difficulty: 'industry',
    estimatedMinutes: 25,
    prerequisites: ['sqlalchemy-models', 'database-sessions', 'dependencies-with-yield'],
    related: ['service-layer', 'layered-architecture', 'dtos-and-schemas', 'testing-with-dependency-overrides'],
    keywords: ['repository', 'data access', 'SQLAlchemy', 'session', 'select', 'unit of work', 'DAO'],
    learningObjectives: [
      'Implement a SQLAlchemy 2.0 repository class',
      'Inject it into endpoints through `Depends`',
      'Know the trade-offs (extra layer vs testability and centralised queries)',
    ],
    what:
      'A **repository** is a class that acts like an in-memory collection of domain objects: `repo.get(id)`, `repo.get_by_email(email)`, `repo.list()`, `repo.add(user)`. Internally it uses the SQLAlchemy session to run queries. The rest of the application never writes SQL or `select()` itself.',
    why:
      '- **One place for queries**: if you add an index-friendly filter or change a table, you edit one class.\n- **Readable services**: `users.get_by_email(email)` explains intent better than a raw query.\n- **Testability**: services can be tested with a fake in-memory repository.\n- **Swappable storage**: moving one entity to another database or an external API touches only its repository.',
    how:
      '1. Create the repository with the current request’s `Session`.\n2. Methods use SQLAlchemy 2.0 style: `session.get()`, `session.scalar(select(...).where(...))`, `session.scalars(...)`.\n3. A dependency chain `get_session` → `get_user_repo` provides it per request.\n4. Endpoints (or services) receive `UserRepository` and call its methods.\n5. Transactions: here `add()` commits for simplicity; in larger apps a service or a **unit of work** controls the commit so several repository calls succeed or fail together.',
    when:
      'Apps with non-trivial queries, a service layer, or a need to unit-test business logic without a database.',
    whenNot:
      'For a tiny app, a repository that only wraps `session.get()` adds a layer with little value. SQLAlchemy’s `Session` is already a powerful abstraction (it implements unit of work); avoid re-implementing every ORM feature in a "generic repository".',
    where:
      'Common in medium/large FastAPI codebases (`app/repositories/user.py`), and a standard pattern from Domain-Driven Design.',
    analogy:
      'A library desk. You ask the librarian for "the book by this author"; you do not walk into the stacks and read the shelving system yourself. If the library reorganises its shelves, your request stays the same.',
    explanation: [
      {
        heading: 'Generic vs specific repositories',
        body: 'A generic `BaseRepository[T]` with `get/add/delete` saves typing, but the valuable methods are **specific** ones named after business questions (`list_overdue_invoices()`, `get_by_email()`). Prefer specific methods over exposing arbitrary query building to callers.',
      },
      {
        heading: 'Async version',
        body: 'With `AsyncSession` the methods become `async def` and use `await session.get(...)`, `await session.scalar(...)`. The pattern is identical (m09 *Async database*).',
      },
    ],
    examples: [
      {
        id: 'repository-sqlalchemy-fastapi',
        title: 'UserRepository with SQLAlchemy 2.0 and FastAPI',
        language: 'python',
        filename: 'repo_app.py',
        code: `from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException
from pydantic import BaseModel, ConfigDict
from sqlalchemy import String, create_engine, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, sessionmaker
from sqlalchemy.pool import StaticPool

# --- database setup (in-memory SQLite so the example is self-contained) ---
engine = create_engine(
    "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
)
SessionLocal = sessionmaker(bind=engine, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(100))


Base.metadata.create_all(engine)


# --- repository: the ONLY place that talks SQL for users ---
class UserRepository:
    def __init__(self, session: Session):
        self.session = session

    def get(self, user_id: int) -> User | None:
        return self.session.get(User, user_id)

    def get_by_email(self, email: str) -> User | None:
        return self.session.scalar(select(User).where(User.email == email))

    def list(self, limit: int = 100) -> list[User]:
        return list(self.session.scalars(select(User).order_by(User.id).limit(limit)))

    def add(self, user: User) -> User:
        self.session.add(user)
        self.session.commit()
        self.session.refresh(user)
        return user


# --- FastAPI wiring ---
def get_session():
    with SessionLocal() as session:
        yield session


def get_user_repo(session: Annotated[Session, Depends(get_session)]) -> UserRepository:
    return UserRepository(session)


UserRepo = Annotated[UserRepository, Depends(get_user_repo)]


class UserCreate(BaseModel):
    email: str
    name: str


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: str
    name: str


app = FastAPI()


@app.post("/users", status_code=201)
def create_user(data: UserCreate, repo: UserRepo) -> UserRead:
    if repo.get_by_email(data.email):
        raise HTTPException(status_code=409, detail="Email already registered")
    return repo.add(User(email=data.email, name=data.name))


@app.get("/users/{user_id}")
def read_user(user_id: int, repo: UserRepo) -> UserRead:
    user = repo.get(user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@app.get("/users")
def list_users(repo: UserRepo) -> list[UserRead]:
    return repo.list()`,
        lineByLine: [
          { lines: '10-13', text: 'In-memory SQLite shared across threads via StaticPool (demo only). In production: a PostgreSQL URL from settings.' },
          { lines: '16-24', text: 'SQLAlchemy 2.0 declarative model with typed `Mapped` columns and an index on email.' },
          { lines: '31-33', text: 'The repository receives the request-scoped session.' },
          { lines: '35-42', text: 'Query methods named after questions the app asks. `session.get` uses the primary key; `scalar(select(...))` returns one object or None.' },
          { lines: '44-48', text: 'Persist a new user and reload generated fields (the id).' },
          { lines: '52-58', text: 'Dependency chain: a session per request (closed afterwards by the `with` block) → a repository using it.' },
          { lines: '61', text: 'A reusable annotated type keeps endpoint signatures short.' },
          { lines: '69-73', text: 'Response DTO; `from_attributes=True` lets Pydantic read ORM objects.' },
          { lines: '79-83', text: 'The endpoint contains no SQL, only calls to the repository.' },
        ],
        executionSteps: [
          'POST /users: FastAPI validates the body into UserCreate.',
          'Dependencies run: get_session opens a Session, get_user_repo wraps it.',
          'create_user asks repo.get_by_email(); no match, so repo.add() inserts and commits.',
          'The returned User ORM object is converted to UserRead JSON (201).',
          'After the response, the session context manager closes the session.',
        ],
        run: 'python repo_test.py',
        output: `201 {'id': 1, 'email': 'ada@example.com', 'name': 'Ada'}
409 {'detail': 'Email already registered'}
200 {'id': 1, 'email': 'ada@example.com', 'name': 'Ada'}
404 {'detail': 'User not found'}
200 [{'id': 1, 'email': 'ada@example.com', 'name': 'Ada'}]`,
        outputNote: 'Real TestClient output (FastAPI 0.165, SQLAlchemy 2.1.10), run with DeprecationWarnings turned into errors: none were raised.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Returning query objects (`Select`) from the repository for callers to finish.',
        why: 'SQL details leak back into services and routers.',
        fix: 'Return entities or lists; add a specific method for each query need.',
      },
      {
        mistake: 'Each repository method committing when a use case touches several repositories.',
        why: 'If the second step fails, the first is already committed: inconsistent data.',
        fix: 'Let the service (or a unit of work) commit once at the end.',
      },
      {
        mistake: 'Creating a global session shared by all requests.',
        why: 'Sessions are not thread-safe; data leaks between requests.',
        fix: 'One session per request via a `yield` dependency.',
      },
    ],
    bestPractices: [
      'Specific, intention-revealing method names.',
      'Session per request; transaction boundaries owned by the service.',
      'Test repositories against a real database (e.g. Postgres in Docker); test services with fakes.',
    ],
    realWorld:
      'An HR platform’s `EmployeeRepository.list_active_in_department()` encapsulates a tricky query with soft-deletes and multi-tenant filtering. Because every caller uses it, a tenant-isolation bug was fixed in one place.',
    quiz: [
      {
        question: 'What should a repository NOT contain?',
        options: ['select() queries', 'Business rules like discounts', 'Session usage', 'Methods named after queries'],
        answer: 1,
        explanation: 'Rules belong in services; repositories handle persistence.',
      },
      {
        question: 'How does the endpoint get a repository in the example?',
        options: ['A global variable', 'Depends(get_user_repo), which depends on get_session', 'It creates an engine itself', 'Through a query parameter'],
        answer: 1,
        explanation: 'Dependency injection provides a per-request instance.',
      },
      {
        question: 'Why is `from_attributes=True` set on UserRead?',
        options: ['To allow ORM objects to be converted into the schema', 'To hide fields', 'To make it faster', 'For SQL injection protection'],
        answer: 0,
        explanation: 'Pydantic reads attributes of the SQLAlchemy object.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'service-layer',
    moduleId: 'm17',
    groupId: 'm17-code',
    title: 'The Service Layer',
    summary: 'Business rules in plain classes between routes and repositories, so they are reusable and testable without HTTP.',
    kind: 'pattern',
    difficulty: 'industry',
    estimatedMinutes: 25,
    prerequisites: ['repository-pattern', 'depends', 'pytest-basics'],
    related: ['layered-architecture', 'clean-architecture', 'custom-exception-handlers', 'dependency-overrides'],
    keywords: ['service layer', 'business logic', 'use case', 'domain exceptions', 'unit test', 'Protocol', 'fake repository'],
    learningObjectives: [
      'Move business rules from routes into a service class',
      'Raise domain exceptions and map them to HTTP in the route',
      'Unit-test a service with an in-memory fake repository',
    ],
    what:
      'The **service layer** is a set of classes (or functions) that implement your application’s operations, such as `OrderService.place_order(product_id, quantity)`. A service coordinates repositories and other services, enforces business rules and decides what is saved. It knows nothing about HTTP requests or SQL.',
    why:
      'Rules buried in route functions get copied into background jobs, admin scripts and other endpoints, then drift apart. Services give each rule one home and make it testable with a fast unit test instead of a full HTTP + database test.',
    how:
      '1. The service receives its dependencies (repositories) in the constructor, typed by an interface (`Protocol`).\n2. A method loads data, checks rules, changes state, saves, and returns a result.\n3. Rule violations raise **domain exceptions** (`OutOfStockError`).\n4. The route gets the service through `Depends`, calls it, and maps exceptions to HTTP status codes (404, 409).\n5. Tests construct the service with an in-memory repository and assert on results/exceptions directly.',
    when:
      'As soon as an endpoint does more than "validate and save": stock checks, pricing, permissions beyond simple ownership, multi-step workflows, sending events.',
    whenNot:
      'Do not wrap pure CRUD with no logic in a pass-through service just for symmetry, unless your team’s convention values consistency over fewer files.',
    where:
      'Most well-structured FastAPI codebases (`app/services/`), and the "use case" layer in clean architecture.',
    analogy:
      'A bank teller follows the bank’s rules (ID check, balance check, daily limit) regardless of whether you came to the counter, the phone line or the app. The channel changes; the rules do not.',
    explanation: [
      {
        heading: 'Mapping exceptions globally',
        body: 'Instead of `try/except` in each route, register handlers once:\n```python\n@app.exception_handler(OutOfStockError)\nasync def out_of_stock_handler(request, exc):\n    return JSONResponse(status_code=409, content={"detail": str(exc)})\n```\nSee m12 *Custom exception handlers*.',
      },
      {
        heading: 'Transactions belong here',
        body: 'Because a service orchestrates several repository calls, it is the natural owner of the transaction: do all the work, then `session.commit()` once (or use `with session.begin():`). If anything raises, nothing is committed.',
      },
    ],
    examples: [
      {
        id: 'order-service',
        title: 'OrderService with business rules and a thin route',
        language: 'python',
        filename: 'service_app.py',
        code: `from dataclasses import dataclass
from typing import Annotated, Protocol

from fastapi import Depends, FastAPI, HTTPException
from pydantic import BaseModel, Field


# ---------- domain errors (no HTTP here!) ----------
class OutOfStockError(Exception):
    pass


class ProductNotFoundError(Exception):
    pass


@dataclass
class Product:
    id: int
    name: str
    price: float
    stock: int


# ---------- repository interface + an in-memory implementation ----------
class ProductRepository(Protocol):
    def get(self, product_id: int) -> Product | None: ...
    def save(self, product: Product) -> None: ...


class InMemoryProductRepository:
    def __init__(self, products: list[Product]):
        self._items = {p.id: p for p in products}

    def get(self, product_id: int) -> Product | None:
        return self._items.get(product_id)

    def save(self, product: Product) -> None:
        self._items[product.id] = product


# ---------- service layer: business rules live here ----------
class OrderService:
    def __init__(self, products: ProductRepository):
        self.products = products

    def place_order(self, product_id: int, quantity: int) -> dict:
        product = self.products.get(product_id)
        if product is None:
            raise ProductNotFoundError(product_id)
        if product.stock < quantity:
            raise OutOfStockError(f"Only {product.stock} left of {product.name}")
        product.stock -= quantity
        self.products.save(product)
        total = round(product.price * quantity, 2)
        if quantity >= 10:  # business rule: 10% bulk discount
            total = round(total * 0.9, 2)
        return {"product": product.name, "quantity": quantity, "total": total}


# ---------- HTTP layer: thin route, translates errors to status codes ----------
repo = InMemoryProductRepository([Product(1, "Keyboard", 50.0, 20)])


def get_order_service() -> OrderService:
    return OrderService(repo)


class OrderIn(BaseModel):
    product_id: int
    quantity: int = Field(gt=0)


app = FastAPI()


@app.post("/orders", status_code=201)
def create_order(data: OrderIn, service: Annotated[OrderService, Depends(get_order_service)]):
    try:
        return service.place_order(data.product_id, data.quantity)
    except ProductNotFoundError:
        raise HTTPException(status_code=404, detail="Product not found")
    except OutOfStockError as e:
        raise HTTPException(status_code=409, detail=str(e))`,
        lineByLine: [
          { lines: '9-14', text: 'Domain exceptions describe business outcomes.' },
          { lines: '17-22', text: 'A simple domain object (in a real app possibly the SQLAlchemy model).' },
          { lines: '26-28', text: 'The service depends on this interface, not on a concrete database class.' },
          { lines: '31-39', text: 'An in-memory implementation, used here and in unit tests. A SQLAlchemy version would have the same methods.' },
          { lines: '43-58', text: 'All rules in one place: existence, stock check, stock decrement, pricing, bulk discount.' },
          { lines: '62-66', text: 'Dependency provider. Swap the repository here (or with `dependency_overrides` in tests).' },
          { lines: '69-71', text: 'Input DTO: quantity must be positive (validated before the service is called).' },
          { lines: '77-84', text: 'Thin route: call the service, translate domain errors into 404/409.' },
        ],
        executionSteps: [
          'POST /orders {"product_id":1,"quantity":2} is validated into OrderIn.',
          'get_order_service() provides an OrderService wired to the repository.',
          'place_order checks stock (20 ≥ 2), decrements it to 18, computes 100.0.',
          'The route returns the dict as JSON with 201.',
          'A later order for 50 raises OutOfStockError, which the route maps to 409.',
        ],
        run: 'python service_test.py',
        output: `201 {'product': 'Keyboard', 'quantity': 2, 'total': 100.0}
201 {'product': 'Keyboard', 'quantity': 10, 'total': 450.0}
409 {'detail': 'Only 8 left of Keyboard'}
404 {'detail': 'Product not found'}`,
        outputNote: 'Real TestClient output. Second order: 10 × 50 = 500 minus 10% = 450; stock went 20 → 18 → 8.',
      },
      {
        id: 'order-service-unit-test',
        title: 'Unit-testing the service without HTTP or a database',
        language: 'python',
        filename: 'test_order_service.py',
        code: `import pytest

from service_app import InMemoryProductRepository, OrderService, OutOfStockError, Product


def make_service(stock: int) -> OrderService:
    return OrderService(InMemoryProductRepository([Product(1, "Mouse", 20.0, stock)]))


def test_bulk_discount_applied():
    result = make_service(stock=100).place_order(1, 10)
    assert result["total"] == 180.0  # 200 - 10%


def test_out_of_stock():
    with pytest.raises(OutOfStockError):
        make_service(stock=1).place_order(1, 5)`,
        lineByLine: [
          { lines: '6-7', text: 'Build a service with a fresh fake repository per test: no shared state.' },
          { lines: '10-12', text: 'Test a business rule directly.' },
          { lines: '15-17', text: 'Assert that the domain exception is raised.' },
        ],
        run: 'pytest -q test_order_service.py',
        output: `..                                                                       [100%]
2 passed in 0.19s`,
        outputNote: 'Real pytest output.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Passing the FastAPI `Request` or Pydantic request models deep into services.',
        why: 'Couples business logic to the web layer.',
        fix: 'Pass plain values or dedicated input objects.',
      },
      {
        mistake: 'Services that are just `return repo.get(id)` everywhere.',
        why: 'Ceremony without value.',
        fix: 'Introduce services where there are rules or orchestration.',
      },
      {
        mistake: 'Hidden global state inside services.',
        why: 'Breaks with multiple workers and makes tests order-dependent.',
        fix: 'Inject dependencies; keep services stateless between calls.',
      },
    ],
    bestPractices: [
      'One service method per business operation, named with a verb.',
      'Services own transactions and raise domain exceptions.',
      'Cover services with fast unit tests; cover routes with a few integration tests.',
    ],
    realWorld:
      'A subscription platform’s `BillingService.change_plan()` handles proration, coupon rules and sending a "plan changed" event. It is called from the REST API, from a Stripe webhook handler and from an admin CLI, all with identical behaviour.',
    quiz: [
      {
        question: 'What does the route do in a service-layer design?',
        options: ['Implements pricing rules', 'Parses input, calls the service, maps results/errors to HTTP', 'Writes SQL', 'Nothing'],
        answer: 1,
        explanation: 'Routes are thin adapters.',
      },
      {
        question: 'Why use a fake repository in service tests?',
        options: ['To test the database', 'To test business rules quickly without infrastructure', 'Because pytest requires it', 'To increase coverage artificially'],
        answer: 1,
        explanation: 'Fast, isolated unit tests.',
      },
      {
        question: 'An order of 10 at 50.0 each with the bulk rule costs…',
        options: ['500.0', '450.0', '50.0', '490.0'],
        answer: 1,
        explanation: '500 minus 10% = 450 (as in the real output).',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'dtos-and-schemas',
    moduleId: 'm17',
    groupId: 'm17-code',
    title: 'DTOs and Schemas',
    summary: 'Separate Pydantic models for what clients send, what they receive and what the database stores.',
    kind: 'pattern',
    difficulty: 'industry',
    estimatedMinutes: 20,
    prerequisites: ['pydantic-basemodel', 'response-model', 'sqlalchemy-models'],
    related: ['repository-pattern', 'pydantic-serialization', 'layered-architecture'],
    keywords: ['DTO', 'data transfer object', 'schema', 'UserCreate', 'UserRead', 'UserUpdate', 'from_attributes', 'exclude_unset', 'response_model'],
    learningObjectives: [
      'Explain what a DTO is and why it differs from a database model',
      'Create Create/Update/Read schemas for one entity',
      'Use `from_attributes` and `exclude_unset` correctly',
    ],
    what:
      'A **DTO (Data Transfer Object)** is a simple object whose only job is to carry data across a boundary, here between your API and its clients. In FastAPI, DTOs are **Pydantic schemas**. A typical entity has several:\n\n- `UserCreate`: what a client sends to create (includes `password`).\n- `UserUpdate`: partial update; every field optional.\n- `UserRead` (or `UserPublic`): what the API returns (never includes `hashed_password`).\n\nThe **SQLAlchemy model** (`User` table) is a different thing: it describes storage.',
    why:
      'Using one model for everything leaks data (returning password hashes or internal flags like `is_admin`), lets clients set fields they should not (mass assignment: sending `"is_admin": true`), and ties your public API to your database schema, so renaming a column would break every client.',
    how:
      '1. Input DTOs validate incoming JSON (types, lengths, email format).\n2. The route/service converts them into ORM objects (hashing the password on the way).\n3. Output DTOs with `model_config = ConfigDict(from_attributes=True)` are built from ORM objects; only declared fields are included.\n4. `response_model` / return type annotations make FastAPI filter the response to the output DTO.\n5. For PATCH, `model_dump(exclude_unset=True)` returns only fields the client actually sent.',
    when:
      'Every API that stores data. Even small apps benefit from at least separate input and output schemas.',
    whenNot:
      'Do not create a dozen near-identical schemas without need; use inheritance (`UserBase`) for shared fields. (SQLModel can merge table and schema definitions for simple apps, but the input/output separation still applies.)',
    where:
      'The `schemas.py` file next to `models.py` in most FastAPI projects.',
    analogy:
      'Forms at a hospital. The registration form you fill in (Create DTO) differs from the summary you get handed (Read DTO), and both differ from the full internal patient record (database model).',
    explanation: [
      {
        heading: 'Naming conventions',
        body: '`XCreate`, `XUpdate`, `XRead`/`XPublic`, `XInDB`; or `XIn`/`XOut`. Pick one convention per project. FastAPI’s docs use `UserCreate`, `UserPublic`, `UserUpdate`.',
      },
      {
        heading: 'DTOs at other boundaries',
        body: 'The same idea applies to messages on a queue and calls to other services: define explicit schemas so producers and consumers agree on the contract and can validate it.',
      },
    ],
    examples: [
      {
        id: 'user-dtos',
        title: 'Create / Update / Read DTOs',
        language: 'python',
        filename: 'dto.py',
        code: `from dataclasses import dataclass

from pydantic import BaseModel, ConfigDict, EmailStr, Field


# Pretend this is the SQLAlchemy model (internal, has secret fields)
@dataclass
class UserRow:
    id: int
    email: str
    full_name: str
    hashed_password: str
    is_admin: bool


# DTOs = the shapes that cross the API boundary
class UserCreate(BaseModel):  # what the client SENDS to create
    email: EmailStr
    full_name: str = Field(min_length=1, max_length=100)
    password: str = Field(min_length=8)


class UserUpdate(BaseModel):  # partial update: every field optional
    full_name: str | None = None
    email: EmailStr | None = None


class UserRead(BaseModel):  # what the client RECEIVES
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: EmailStr
    full_name: str


row = UserRow(1, "ada@example.com", "Ada Lovelace", "$argon2id$v=19$...", True)

print(UserRead.model_validate(row).model_dump())

patch = UserUpdate.model_validate({"full_name": "Ada King"})
print(patch.model_dump(exclude_unset=True))

try:
    UserCreate(email="not-an-email", full_name="X", password="123")
except Exception as e:
    print(e.error_count(), "errors:", [err["loc"][0] for err in e.errors()])`,
        lineByLine: [
          { lines: '7-13', text: 'Stands in for the ORM model: it has `hashed_password` and `is_admin`, which must never be exposed or set by clients.' },
          { lines: '17-20', text: 'Create DTO: includes the plain password (to be hashed by the service) and validation rules; no `id`, no `is_admin`.' },
          { lines: '23-25', text: 'Update DTO: all optional so clients can send just one field.' },
          { lines: '28-32', text: 'Read DTO: only public fields. `from_attributes=True` allows building it from an object’s attributes.' },
          { lines: '37', text: 'Converting the row drops `hashed_password` and `is_admin` automatically.' },
          { lines: '39-40', text: '`exclude_unset=True` returns only what the client actually sent: perfect for PATCH.' },
          { lines: '42-45', text: 'Invalid input is rejected with field-level errors before any business code runs.' },
        ],
        run: 'python dto.py',
        output: `{'id': 1, 'email': 'ada@example.com', 'full_name': 'Ada Lovelace'}
{'full_name': 'Ada King'}
2 errors: ['email', 'password']`,
        outputNote: 'Real output (Pydantic 2.14; EmailStr requires `pip install "pydantic[email]"`).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Returning the SQLAlchemy object without a response model.',
        why: 'All columns, including secrets, may be serialized.',
        fix: 'Always declare a Read DTO as return type/response_model.',
      },
      {
        mistake: 'Accepting the full model on update (`PUT` with `is_admin`).',
        why: 'Mass assignment lets users escalate privileges.',
        fix: 'Update DTOs contain only fields users may change.',
      },
      {
        mistake: 'Using `model_dump()` (without exclude_unset) for PATCH.',
        why: 'Unsent fields become None and overwrite existing data.',
        fix: 'Use `model_dump(exclude_unset=True)`.',
      },
    ],
    bestPractices: [
      'Separate input and output schemas for every entity.',
      'Share common fields via a base class.',
      'Treat output DTOs as your public contract; change them carefully (versioning).',
    ],
    realWorld:
      'A social app renamed its `username` column to `handle`. Because clients only saw `UserPublic` (which kept the field name `username` mapped from the new column), no mobile app release was needed.',
    quiz: [
      {
        question: 'Which field should appear in UserCreate but never in UserRead?',
        options: ['email', 'password', 'id', 'full_name'],
        answer: 1,
        explanation: 'Passwords come in, never go out.',
      },
      {
        question: 'What does `model_dump(exclude_unset=True)` return?',
        options: ['All fields', 'Only fields explicitly provided', 'Only None fields', 'Only required fields'],
        answer: 1,
        explanation: 'Ideal for partial updates.',
      },
      {
        question: 'Why does UserRead need `from_attributes=True`?',
        options: ['To build it from ORM/objects with attributes', 'To hide attributes', 'For speed', 'To allow extra fields'],
        answer: 0,
        explanation: 'Otherwise Pydantic expects a dict.',
      },
    ],
  },
];
