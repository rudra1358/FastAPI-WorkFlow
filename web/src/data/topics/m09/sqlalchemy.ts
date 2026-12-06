import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: 'sqlalchemy-orm',
    moduleId: 'm09',
    groupId: 'm09-sqlalchemy',
    title: 'SQLAlchemy and the ORM',
    summary: 'SQLAlchemy is Python\'s standard database toolkit; its ORM lets you work with database rows as Python objects.',
    kind: 'tool',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['relational-databases', 'python-classes-oop', 'tables-rows-columns'],
    related: ['sqlalchemy-models', 'database-engines', 'database-sessions', 'sqlmodel-overview'],
    keywords: ['sqlalchemy', 'ORM', 'object relational mapper', 'Core', 'select', 'echo', 'SQLAlchemy 2.0'],
    learningObjectives: [
      'Explain what an ORM is and the problem it solves',
      'Name SQLAlchemy\'s two layers: Core and ORM',
      'Write a first model, insert a row and query it with select()',
      'Recognise legacy 1.x style (session.query) vs modern 2.0 style',
    ],
    what:
      '**SQLAlchemy** is the most widely used Python library for working with SQL databases. It has two layers:\n\n- **Core** — builds SQL from Python expressions (`select(users).where(...)`) and runs it on any supported database.\n- **ORM** (*Object Relational Mapper*) — maps **classes to tables** and **objects to rows**. You create a `Book(...)` object, add it to a session, and SQLAlchemy writes the `INSERT` for you; you query and get `Book` objects back.',
    why:
      'Writing raw SQL strings by hand means: repetitive code to turn rows into objects, SQL that differs between SQLite/Postgres/MySQL, and the constant risk of SQL injection. An ORM gives you Python classes with type hints, safe parameterised queries, one codebase for many databases, relationships you can navigate (`book.author.name`), and a clear unit of work (the session) that tracks your changes.',
    how:
      '1. You define a **model** class (`class Book(Base)`) with typed attributes; SQLAlchemy knows the matching table.\n2. You create an **engine** — the connection factory for one database URL.\n3. You open a **session** — a workspace that tracks objects you add or change.\n4. `session.add(obj)` + `session.commit()` → SQLAlchemy generates and sends `INSERT`/`UPDATE` statements in a transaction.\n5. `session.scalars(select(Book).where(...))` → SQLAlchemy generates `SELECT`, runs it, and turns each row into a `Book` object.',
    when:
      'Most FastAPI projects with a relational database use SQLAlchemy (directly or through SQLModel). It shines for CRUD, relationships and business logic.',
    whenNot:
      'For heavy analytics or very complex reporting queries, writing SQL (or using SQLAlchemy Core / `text()`) can be clearer and faster. ORMs also add a learning curve — avoid "magic" you do not understand; turn on `echo=True` and read the generated SQL.',
    where:
      'The official FastAPI SQL tutorial (via SQLModel, which is built on SQLAlchemy), the full-stack FastAPI template, Flask-SQLAlchemy apps, Airflow, Superset, MLflow\'s tracking server and countless company backends.',
    analogy:
      'An ORM is a translator. You speak Python ("add this book, find books over 300 pages"); it speaks SQL to the database and translates the answers back into Python objects.',
    explanation: [
      {
        heading: 'ORM vocabulary',
        body: '- **Model / mapped class** — a Python class linked to a table.\n- **Engine** — knows the database URL and manages connections.\n- **Session** — your unit of work: tracks new/changed/deleted objects and commits them in one transaction.\n- **Statement** — a query object built with `select()`, `update()`, `delete()`.\n- **Metadata** — the collection of all table definitions (`Base.metadata`).',
      },
      {
        heading: 'Modern 2.0 style vs legacy 1.x style',
        body: 'SQLAlchemy 2.0 (2023) modernised the API, and 2.1 continues it. You will still see old tutorials:\n\n```python\n# legacy 1.x style (avoid in new code)\nBase = declarative_base()\nclass Book(Base):\n    id = Column(Integer, primary_key=True)\nsession.query(Book).filter(Book.pages > 300).all()\n\n# modern 2.0 style (use this)\nclass Base(DeclarativeBase): pass\nclass Book(Base):\n    id: Mapped[int] = mapped_column(primary_key=True)\nsession.scalars(select(Book).where(Book.pages > 300)).all()\n```\n\nThe 2.0 style is fully type-hinted (your editor autocompletes and type-checks) and uses the same `select()` for both sync and async code.',
      },
      {
        heading: 'Seeing the SQL',
        body: '`create_engine(url, echo=True)` logs every SQL statement. Use it while learning and debugging — you will understand the ORM much faster when you see what it sends.',
      },
    ],
    examples: [
      {
        id: 'sqlalchemy-first-orm',
        title: 'Your first ORM round-trip (with the SQL printed)',
        language: 'python',
        filename: 'orm_intro.py',
        code: `from sqlalchemy import String, create_engine, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column


class Base(DeclarativeBase):
    pass


class Book(Base):
    __tablename__ = "books"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(200))
    pages: Mapped[int]


engine = create_engine("sqlite://", echo=True)  # echo=True prints the SQL
Base.metadata.create_all(engine)

with Session(engine) as session:
    session.add(Book(title="Dune", pages=412))
    session.commit()

    book = session.scalars(select(Book).where(Book.pages > 300)).first()
    print("Python object:", book.title, book.pages)`,
        lineByLine: [
          { lines: '5-6', text: 'Every model inherits from one shared `Base` class. It collects all table definitions in `Base.metadata`.' },
          { lines: '9-10', text: 'A model class and the name of its table.' },
          { lines: '12-14', text: 'Columns as type-hinted attributes. `pages: Mapped[int]` alone is enough for a required integer column.' },
          { lines: '17', text: 'An in-memory SQLite engine; `echo=True` logs each SQL statement.' },
          { lines: '18', text: '`create_all` emits `CREATE TABLE` for every model that does not exist yet (fine for demos; use Alembic for real projects).' },
          { lines: '20-22', text: 'Open a session, add an object, commit → SQLAlchemy sends INSERT inside a transaction.' },
          { lines: '24', text: 'Build a SELECT with `select()` + `where()`; `session.scalars(...)` returns Book objects; `.first()` takes one.' },
        ],
        run: 'pip install sqlalchemy\npython orm_intro.py',
        output: `2026-12-05 19:52:27,896 INFO sqlalchemy.engine.Engine BEGIN (implicit)
2026-12-05 19:52:27,896 INFO sqlalchemy.engine.Engine PRAGMA main.table_info("books")
2026-12-05 19:52:27,896 INFO sqlalchemy.engine.Engine [raw sql] ()
2026-12-05 19:52:27,897 INFO sqlalchemy.engine.Engine PRAGMA temp.table_info("books")
2026-12-05 19:52:27,897 INFO sqlalchemy.engine.Engine [raw sql] ()
2026-12-05 19:52:27,898 INFO sqlalchemy.engine.Engine
CREATE TABLE books (
	id INTEGER NOT NULL,
	title VARCHAR(200) NOT NULL,
	pages INTEGER NOT NULL,
	PRIMARY KEY (id)
)


2026-12-05 19:52:27,898 INFO sqlalchemy.engine.Engine [no key 0.00007s] ()
2026-12-05 19:52:27,898 INFO sqlalchemy.engine.Engine COMMIT
2026-12-05 19:52:27,899 INFO sqlalchemy.engine.Engine BEGIN (implicit)
2026-12-05 19:52:27,900 INFO sqlalchemy.engine.Engine INSERT INTO books (title, pages) VALUES (?, ?)
2026-12-05 19:52:27,900 INFO sqlalchemy.engine.Engine [generated in 0.00012s] ('Dune', 412)
2026-12-05 19:52:27,900 INFO sqlalchemy.engine.Engine COMMIT
2026-12-05 19:52:27,901 INFO sqlalchemy.engine.Engine BEGIN (implicit)
2026-12-05 19:52:27,902 INFO sqlalchemy.engine.Engine SELECT books.id, books.title, books.pages
FROM books
WHERE books.pages > ?
2026-12-05 19:52:27,902 INFO sqlalchemy.engine.Engine [generated in 0.00012s] (300,)
Python object: Dune 412
2026-12-05 19:52:27,902 INFO sqlalchemy.engine.Engine ROLLBACK`,
        outputNote: 'Real output (SQLAlchemy 2.1.10). Timestamps will differ. The final ROLLBACK just ends the read-only transaction when the session closes — nothing is lost, the INSERT was already committed.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Copying `session.query(Model).filter(...)` and `declarative_base()` from old tutorials.',
        why: 'It is legacy 1.x style: still works in places but is not type-friendly and differs from async usage.',
        fix: 'Use `DeclarativeBase`, `Mapped`, `mapped_column` and `select()` with `session.scalars()` / `session.execute()`.',
      },
      {
        mistake: 'Expecting `session.add()` alone to save data.',
        why: 'Changes are only made permanent by `commit()`.',
        fix: 'Call `session.commit()` (or use `with session.begin():`).',
      },
      {
        mistake: 'Treating the ORM as magic and never looking at the SQL.',
        why: 'Hidden inefficient queries (like N+1) go unnoticed.',
        fix: 'Use `echo=True` in development and read what is sent.',
      },
    ],
    bestPractices: [
      'Use SQLAlchemy 2.0 style everywhere (it is also what SQLModel uses internally).',
      'Keep ORM models (database shape) separate from Pydantic schemas (API shape), or use SQLModel deliberately.',
      'Learn enough SQL to read the generated statements.',
    ],
    realWorld:
      'A logistics company has 60 SQLAlchemy models. Developers write `select(Shipment).where(Shipment.status == "delayed")`; the same code runs on SQLite in unit tests and on PostgreSQL in production.',
    legacyNote:
      'SQLAlchemy 1.x code used `declarative_base()`, `Column(...)` and `session.query(...)`. In 2.0+ use `class Base(DeclarativeBase)`, `Mapped[...] = mapped_column(...)` and `select(...)`.',
    quiz: [
      {
        question: 'What does an ORM map?',
        options: ['URLs to functions', 'Classes to tables and objects to rows', 'JSON to HTML', 'Threads to processes'],
        answer: 1,
        explanation: 'Object Relational Mapping links Python classes/objects to database tables/rows.',
      },
      {
        question: 'Which is the modern SQLAlchemy 2.0 way to query?',
        options: ['session.query(Book).all()', 'session.scalars(select(Book)).all()', 'Book.objects.all()', 'db.find(Book)'],
        answer: 1,
        explanation: '`select()` + `session.scalars()` / `session.execute()` is the 2.0 style.',
      },
      {
        question: 'What does `echo=True` do?',
        options: ['Repeats every query twice', 'Logs the generated SQL', 'Enables async', 'Creates tables'],
        answer: 1,
        explanation: 'It logs each SQL statement and its parameters — great for learning and debugging.',
      },
    ],
  },
  {
    id: 'sqlalchemy-models',
    moduleId: 'm09',
    groupId: 'm09-sqlalchemy',
    title: 'SQLAlchemy Models (DeclarativeBase, Mapped, mapped_column)',
    summary: 'Describe a table as a typed Python class: Mapped[...] gives the type and nullability, mapped_column(...) adds keys, defaults and constraints.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 22,
    prerequisites: ['sqlalchemy-orm', 'python-type-hints', 'primary-keys'],
    related: ['pydantic-basemodel', 'alembic-migrations', 'database-relationships', 'crud-operations'],
    keywords: ['DeclarativeBase', 'Mapped', 'mapped_column', '__tablename__', 'nullable', 'index', 'unique', 'server_default', 'model'],
    learningObjectives: [
      'Create a DeclarativeBase and models with __tablename__',
      'Use Mapped[...] for type and nullability, mapped_column() for options',
      'Choose between default and server_default',
      'Separate ORM models from Pydantic schemas',
    ],
    what:
      'A **model** is a Python class that describes one table. In SQLAlchemy 2.0 style:\n\n- `class Base(DeclarativeBase)` — the shared base class all models inherit from.\n- `__tablename__ = "products"` — the table name.\n- `name: Mapped[str]` — a column; the type hint decides the SQL type and whether `NULL` is allowed (`Mapped[str | None]` → nullable).\n- `mapped_column(...)` — extra options: `primary_key`, `unique`, `index`, `default`, `server_default`, `ForeignKey`, an explicit SQL type like `String(100)`.',
    why:
      'One class becomes the single description of your table: SQLAlchemy uses it to generate `CREATE TABLE`, Alembic uses it to generate migrations, your editor uses the type hints for autocompletion, and your code gets real objects (`product.price`) instead of tuples.',
    how:
      '1. At import time, `DeclarativeBase` inspects each subclass.\n2. Each `Mapped[...]` annotation becomes a `Column`: `int` → `INTEGER`, `str` → `VARCHAR`, `bool` → `BOOLEAN`, `datetime` → `DATETIME`, `float` → `DOUBLE`/`FLOAT`…\n3. `Optional`/`| None` makes the column nullable; otherwise it is `NOT NULL`.\n4. All tables are registered in `Base.metadata`, which `create_all()` and Alembic read.',
    when:
      'Every time you add a new kind of persistent data. Put models in `app/models.py` (or `app/models/` package) and import them wherever needed.',
    whenNot:
      'Do not return ORM models straight from endpoints without a `response_model` — you may leak columns such as `hashed_password`. Use Pydantic schemas for the API shape.',
    where:
      'Every SQLAlchemy project. The `Base.metadata` object is exactly what you point Alembic\'s `target_metadata` at.',
    analogy:
      'A model is the blueprint of a form: it lists every field, which ones are mandatory, and which must be unique. Each filled-in form is a row.',
    explanation: [
      {
        heading: 'Type → column mapping',
        body: '- `Mapped[int]` → `INTEGER NOT NULL`\n- `Mapped[str]` → `VARCHAR NOT NULL` (add `String(100)` for a length — required on MySQL)\n- `Mapped[str | None]` → nullable column\n- `Mapped[bool]` → `BOOLEAN`\n- `Mapped[float]` → `DOUBLE` (use `Numeric(10, 2)` + `Decimal` for money)\n- `Mapped[datetime]` → `DATETIME` / `TIMESTAMP`\n- `Mapped[uuid.UUID]` → native UUID on Postgres, `CHAR(32)` elsewhere',
      },
      {
        heading: 'default vs server_default',
        body: '- `default=True` — Python fills the value when SQLAlchemy inserts the row. The database itself knows nothing about it.\n- `server_default=func.now()` — becomes part of the table definition (`DEFAULT CURRENT_TIMESTAMP`), so the database fills it even for rows inserted by other tools. After commit, call `session.refresh(obj)` to read server-generated values.',
      },
      {
        heading: 'ORM model vs Pydantic schema',
        body: 'They look similar but have different jobs:\n- **ORM model** (`Product`) — how data is *stored* (all columns, including secrets and internal flags).\n- **Pydantic schemas** (`ProductCreate`, `ProductRead`) — what the API *accepts* and *returns*.\n\nAdd `model_config = ConfigDict(from_attributes=True)` to a schema so FastAPI can build it from an ORM object. SQLModel merges the two ideas into one class (see sqlmodel-overview).',
      },
      {
        heading: 'Index vs unique',
        body: '`index=True` creates an index to make lookups by that column fast. `unique=True` creates a unique constraint (which is also backed by an index). Index columns you search by often: emails, slugs, foreign keys.',
      },
    ],
    examples: [
      {
        id: 'sqlalchemy-product-model',
        title: 'A realistic model and the table it generates',
        language: 'python',
        filename: 'models.py',
        code: `from datetime import datetime

from sqlalchemy import String, Text, create_engine, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
from sqlalchemy.schema import CreateTable


class Base(DeclarativeBase):
    pass


class Product(Base):
    __tablename__ = "products"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100), index=True)
    sku: Mapped[str] = mapped_column(String(20), unique=True)
    description: Mapped[str | None] = mapped_column(Text)
    price: Mapped[float]
    in_stock: Mapped[bool] = mapped_column(default=True)
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())

    def __repr__(self) -> str:
        return f"Product(id={self.id!r}, name={self.name!r}, price={self.price!r})"


engine = create_engine("sqlite://")
print(CreateTable(Product.__table__).compile(engine))
print("columns:", [c.name for c in Product.__table__.columns])`,
        lineByLine: [
          { lines: '8-9', text: 'The shared base class. Define it once per project (e.g. in `app/database.py`).' },
          { lines: '13', text: 'The table name in the database.' },
          { lines: '15', text: 'Integer primary key — SQLite/Postgres generate values automatically.' },
          { lines: '16', text: 'Required string of max 100 characters, with an index for fast search by name.' },
          { lines: '17', text: 'Unique constraint: no two products share a SKU.' },
          { lines: '18', text: '`str | None` → the column is nullable. `Text` = unlimited length.' },
          { lines: '19', text: 'Only a type hint: a required float column with no extra options.' },
          { lines: '20', text: 'Python-side default: SQLAlchemy sends `True` if you do not set it.' },
          { lines: '21', text: 'Database-side default: the table itself says `DEFAULT CURRENT_TIMESTAMP`.' },
          { lines: '23-24', text: 'A readable `repr` makes debugging and logging nicer.' },
          { lines: '28', text: 'Compile the `CREATE TABLE` statement for SQLite without running it — a great way to check your model.' },
        ],
        run: 'python models.py',
        output: `CREATE TABLE products (
	id INTEGER NOT NULL,
	name VARCHAR(100) NOT NULL,
	sku VARCHAR(20) NOT NULL,
	description TEXT,
	price DOUBLE NOT NULL,
	in_stock BOOLEAN NOT NULL,
	created_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
	PRIMARY KEY (id),
	UNIQUE (sku)
)


columns: ['id', 'name', 'sku', 'description', 'price', 'in_stock', 'created_at']`,
        outputNote: 'Real output (SQLAlchemy 2.1). Note that `in_stock` has no DEFAULT in SQL (it is a Python-side default) while `created_at` does. The index on `name` is a separate `CREATE INDEX` statement emitted by create_all.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Writing `name: str = mapped_column(...)` without `Mapped[...]`.',
        why: 'Declarative mapping needs the `Mapped[]` annotation; plain annotations raise an error or are not mapped.',
        fix: 'Always annotate columns as `Mapped[type]`.',
      },
      {
        mistake: 'Declaring `Mapped[str]` for a column that can be empty, then getting `NOT NULL constraint failed`.',
        why: 'Non-optional type hints create NOT NULL columns.',
        fix: 'Use `Mapped[str | None]` for optional columns.',
      },
      {
        mistake: 'Using `default=datetime.now()` (with parentheses).',
        why: 'The function runs once at import time, so every row gets the same timestamp.',
        fix: 'Pass the function (`default=datetime.now`) or better `server_default=func.now()`.',
      },
    ],
    bestPractices: [
      'One `Base` per project; import all models before `create_all` / Alembic autogenerate.',
      'Give `String` columns explicit lengths.',
      'Store timestamps in UTC; prefer `server_default=func.now()` for creation times.',
      'Never expose ORM objects directly — use response schemas.',
    ],
    realWorld:
      'In a typical FastAPI repo, `app/models/user.py`, `app/models/order.py` each define models on a common `Base` from `app/db/base.py`; `alembic/env.py` imports that Base so autogenerate sees every table.',
    legacyNote:
      'Old style: `Base = declarative_base()` and `name = Column(String(100), nullable=False)`. New style: `class Base(DeclarativeBase)` and `name: Mapped[str] = mapped_column(String(100))`.',
    quiz: [
      {
        question: 'How do you make a column nullable in 2.0 style?',
        options: ['nullable=False', 'Mapped[str | None]', 'Mapped[Nullable[str]]', 'Column(null=True) only'],
        answer: 1,
        explanation: 'An Optional type hint (`str | None`) creates a nullable column.',
      },
      {
        question: 'Which default is written into the CREATE TABLE statement?',
        options: ['default=True', 'server_default=func.now()', 'Both', 'Neither'],
        answer: 1,
        explanation: '`server_default` becomes part of the table DDL; `default` is applied by Python at insert time.',
      },
      {
        question: 'Why add `from_attributes=True` to a Pydantic response schema?',
        options: ['To enable validation', 'So it can be built from ORM object attributes', 'To hide fields', 'To make it a table'],
        answer: 1,
        explanation: 'It lets Pydantic read `obj.id`, `obj.name` from an ORM object instead of requiring a dict.',
      },
      {
        question: 'What object holds all table definitions for create_all and Alembic?',
        options: ['engine.tables', 'Base.metadata', 'Session.schema', 'app.state'],
        answer: 1,
        explanation: 'Every model registers its table in `Base.metadata`.',
      },
    ],
  },
  {
    id: 'database-engines',
    moduleId: 'm09',
    groupId: 'm09-sqlalchemy',
    title: 'Database Engines and Connection URLs',
    summary: 'create_engine(url) builds the object that knows your database, its driver and its pool of connections — create one per app.',
    kind: 'tool',
    difficulty: 'intermediate',
    estimatedMinutes: 15,
    prerequisites: ['sqlalchemy-orm', 'sqlite'],
    related: ['postgresql', 'mysql', 'connection-pooling', 'configuration-management', 'database-sessions'],
    keywords: ['create_engine', 'engine', 'database URL', 'DATABASE_URL', 'driver', 'dialect', 'check_same_thread', 'URL.create'],
    learningObjectives: [
      'Read and write SQLAlchemy connection URLs for SQLite, PostgreSQL and MySQL',
      'Create a single engine per application with the right options',
      'Build URLs safely when passwords contain special characters',
    ],
    what:
      'An **engine** (`create_engine(url)`) is SQLAlchemy\'s entry point to a database. It knows **which database** (the URL), **which dialect** (how to speak that database\'s flavour of SQL) and **which driver** (the Python package that talks the network protocol), and it owns a **connection pool**. Sessions borrow connections from it.',
    why:
      'Opening a database connection is slow (network handshake, authentication). The engine opens connections lazily, reuses them through its pool, and hides the differences between databases so the rest of your code stays the same.',
    how:
      '1. `create_engine(url, **options)` parses the URL: `dialect+driver://user:password@host:port/database`.\n2. Nothing connects yet — the first real query opens the first connection.\n3. `engine.connect()` / a Session checks a connection out of the pool, runs SQL, and returns it to the pool when done.\n4. At shutdown, `engine.dispose()` closes all pooled connections.',
    when:
      'Create exactly **one engine per database per application process**, at module level (`app/database.py`) or in the lifespan. Reuse it everywhere.',
    whenNot:
      'Never call `create_engine()` inside an endpoint or per request — you would lose pooling and leak connections.',
    where:
      'Usually in `app/database.py` (or `app/db/session.py`) next to `SessionLocal = sessionmaker(engine)`, with the URL from settings.',
    analogy:
      'The engine is the taxi company\'s dispatch office. It knows the address (URL) and keeps a fleet of cars (connections) ready. Each request borrows a car and brings it back, instead of buying a new car for every trip.',
    explanation: [
      {
        heading: 'URL cheat sheet',
        body: '- SQLite file: `sqlite:///./app.db`\n- SQLite memory: `sqlite://`\n- PostgreSQL (psycopg 3): `postgresql+psycopg://user:pass@localhost:5432/db`\n- PostgreSQL async: `postgresql+asyncpg://user:pass@localhost:5432/db`\n- MySQL: `mysql+pymysql://user:pass@localhost:3306/db?charset=utf8mb4`\n- SQLite async: `sqlite+aiosqlite:///./app.db`',
      },
      {
        heading: 'Common create_engine options',
        body: '- `echo=True` — log SQL (development only).\n- `connect_args={"check_same_thread": False}` — **SQLite only**, needed with FastAPI.\n- `pool_size`, `max_overflow`, `pool_pre_ping`, `pool_recycle` — pool tuning for server databases (see connection-pooling).\n- `future=True` — not needed anymore; 2.0 behaviour is the default.',
      },
      {
        heading: 'Load the URL from settings',
        body: '```python\nfrom pydantic_settings import BaseSettings\n\nclass Settings(BaseSettings):\n    database_url: str = "sqlite:///./app.db"\n\nsettings = Settings()  # reads DATABASE_URL from env / .env\nengine = create_engine(settings.database_url)\n```',
      },
    ],
    examples: [
      {
        id: 'engine-urls',
        title: 'Parsing URLs, building them safely, creating an engine',
        language: 'python',
        filename: 'engines.py',
        code: `from sqlalchemy import URL, create_engine, make_url, text

# 1) Reading connection URLs
for u in [
    "sqlite:///./app.db",
    "postgresql+psycopg://app_user:s3cret@localhost:5432/shop",
    "mysql+pymysql://app_user:s3cret@localhost:3306/shop",
]:
    url = make_url(u)
    print(f"{url.drivername:<20} host={url.host} port={url.port} db={url.database}")

# 2) Building a URL safely when the password has special characters
url = URL.create("postgresql+psycopg", username="app_user", password="p@ss/word",
                 host="localhost", port=5432, database="shop")
print(url)  # password hidden when printed
print(url.render_as_string(hide_password=False))  # properly URL-encoded

# 3) Creating an engine and using it
engine = create_engine("sqlite:///./app.db", connect_args={"check_same_thread": False}, echo=False)
with engine.connect() as conn:
    print("SELECT 1 ->", conn.execute(text("SELECT 1")).scalar())
print(engine.dialect.name, engine.driver)`,
        lineByLine: [
          { lines: '4-10', text: '`make_url` parses a URL string into its parts — useful to understand what each piece means. (Parsing does not need the driver installed.)' },
          { lines: '13-14', text: '`URL.create` builds a URL from parts and escapes special characters for you.' },
          { lines: '15', text: 'Printing a URL hides the password — safe for logs.' },
          { lines: '16', text: '`@` became `%40` and `/` became `%2F` — exactly what a hand-written URL would need.' },
          { lines: '19', text: 'The one engine for the app. `check_same_thread` only because this is SQLite.' },
          { lines: '20-21', text: 'Borrow a connection, run a query, give it back automatically.' },
          { lines: '22', text: 'The dialect (sqlite) and the driver (pysqlite = Python\'s built-in sqlite3).' },
        ],
        run: 'python engines.py',
        output: `sqlite               host=None port=None db=./app.db
postgresql+psycopg   host=localhost port=5432 db=shop
mysql+pymysql        host=localhost port=3306 db=shop
postgresql+psycopg://app_user:***@localhost:5432/shop
postgresql+psycopg://app_user:p%40ss%2Fword@localhost:5432/shop
SELECT 1 -> 1
sqlite pysqlite`,
        outputNote: 'Real output (SQLAlchemy 2.1).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Creating an engine inside each request handler.',
        why: 'Every request opens brand-new connections and never reuses them — slow, and it exhausts the database\'s connection limit.',
        fix: 'Create one engine at module level or in lifespan and share it.',
      },
      {
        mistake: 'Passing `check_same_thread` to a PostgreSQL engine.',
        why: 'It is a sqlite3-only argument; psycopg rejects unknown connection options.',
        fix: 'Use `connect_args={"check_same_thread": False}` only for SQLite URLs.',
      },
      {
        mistake: 'A password containing `@` breaks the URL.',
        why: 'The parser thinks the host starts after the first `@`.',
        fix: 'URL-encode the password or build the URL with `URL.create(...)`.',
      },
    ],
    bestPractices: [
      'One engine per process, configured from environment variables.',
      'Turn `echo` on only in development.',
      'Call `engine.dispose()` on shutdown (in lifespan) for clean exits.',
    ],
    realWorld:
      'In production the container receives `DATABASE_URL=postgresql+psycopg://...` from the orchestrator; in CI the same code receives `sqlite://` so tests run without a database server.',
    quiz: [
      {
        question: 'In `postgresql+psycopg://u:p@db:5432/shop`, what is `psycopg`?',
        options: ['The database name', 'The driver', 'The host', 'The user'],
        answer: 1,
        explanation: 'Format is dialect+driver://user:password@host:port/database.',
      },
      {
        question: 'How many engines should a typical FastAPI app create per database?',
        options: ['One per request', 'One per endpoint', 'One per process', 'One per user'],
        answer: 2,
        explanation: 'A single shared engine reuses connections via its pool.',
      },
      {
        question: 'When does `create_engine()` open the first connection?',
        options: ['Immediately', 'On the first actual use', 'At import of sqlalchemy', 'Never'],
        answer: 1,
        explanation: 'Engines are lazy; the pool opens connections when they are first needed.',
      },
    ],
  },
  {
    id: 'database-sessions',
    moduleId: 'm09',
    groupId: 'm09-sqlalchemy',
    title: 'Sessions: Your Unit of Work',
    summary: 'A Session tracks the objects you add, change or delete and sends them to the database in one transaction when you commit.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 18,
    prerequisites: ['database-engines', 'sqlalchemy-models'],
    related: ['session-management', 'database-transactions', 'database-dependency', 'crud-operations'],
    keywords: ['Session', 'unit of work', 'add', 'flush', 'commit', 'identity map', 'pending', 'persistent'],
    learningObjectives: [
      'Explain what a Session is and how it differs from an engine',
      'Describe the object states: transient, pending, persistent, detached',
      'Explain flush vs commit',
    ],
    what:
      'A **Session** is a short-lived workspace for talking to the database through the ORM. You `add()` new objects, change attributes of loaded objects, or `delete()` them; the session remembers all of it. `commit()` then writes everything in **one transaction**. A session also keeps an **identity map**: within one session, the row with id 5 is always the very same Python object.',
    why:
      'Real operations involve several changes that must succeed or fail together ("create order + reduce stock"). The session collects them and applies them atomically. It also avoids needless queries — loading the same row twice in one session returns the cached object.',
    how:
      '1. `Session(engine)` — creates the workspace (no connection yet).\n2. `session.add(obj)` — object becomes **pending** (not yet in the database).\n3. **flush** — SQLAlchemy sends the pending `INSERT/UPDATE/DELETE` statements inside an open transaction (happens automatically before queries, or by calling `flush()`). The object gets its id.\n4. `commit()` — flushes anything left and **commits** the transaction: the data is now permanent and visible to others.\n5. `close()` — returns the connection to the pool. The `with Session(...)` block calls it for you.',
    when:
      'Use **one session per request** (or per background job / script run). Open it at the start, close it at the end.',
    whenNot:
      'Never share one global session between requests or threads — sessions are not thread-safe and mix up different users\' changes.',
    where:
      'In FastAPI, the `get_db` dependency creates a session per request and closes it afterwards (see database-dependency).',
    analogy:
      'A session is a shopping cart. You add, swap and remove items (changes) as you like; nothing is bought until you check out (commit). If you abandon the cart (rollback/close without commit), nothing happens.',
    explanation: [
      {
        heading: 'Object states',
        body: '- **Transient** — a plain new object, unknown to any session (`Note(text=...)`).\n- **Pending** — added to a session, not yet flushed.\n- **Persistent** — has a row in the database and belongs to a session.\n- **Detached** — had a row, but its session is closed. Accessing unloaded attributes now raises `DetachedInstanceError`.',
      },
      {
        heading: 'flush vs commit',
        body: '- `flush()` sends SQL but keeps the transaction open — others cannot see the changes yet, and a rollback can still undo them. Use it when you need a generated id before committing.\n- `commit()` flushes and then ends the transaction for good.',
      },
      {
        heading: 'Expire on commit',
        body: 'By default, after `commit()` all loaded objects are *expired*: the next attribute access reloads them from the database (so you see fresh values). With `expire_on_commit=False` the objects keep their values after commit — handy in APIs and required for async code, where an implicit reload is not allowed.',
      },
    ],
    examples: [
      {
        id: 'session-lifecycle',
        title: 'Watch an object move through the session',
        language: 'python',
        filename: 'sessions.py',
        code: `from sqlalchemy import String, create_engine, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column


class Base(DeclarativeBase):
    pass


class Note(Base):
    __tablename__ = "notes"
    id: Mapped[int] = mapped_column(primary_key=True)
    text: Mapped[str] = mapped_column(String(200))


engine = create_engine("sqlite://")
Base.metadata.create_all(engine)

with Session(engine) as session:
    note = Note(text="buy milk")
    print("1. before add:   id =", note.id, "| in session:", note in session)
    session.add(note)
    print("2. after add:    id =", note.id, "| pending:", note in session.new)
    session.flush()  # sends INSERT, but transaction still open
    print("3. after flush:  id =", note.id)
    session.commit()  # makes it permanent
    print("4. after commit: id =", note.id, "| text =", note.text)

with Session(engine) as session:
    print("5. new session sees:", session.scalars(select(Note.text)).all())`,
        lineByLine: [
          { lines: '18', text: '`with Session(engine) as session` guarantees `close()` at the end of the block.' },
          { lines: '19-20', text: 'A transient object: no id, unknown to the session.' },
          { lines: '21-22', text: 'After `add()` it is pending — listed in `session.new`, still no id.' },
          { lines: '23-24', text: '`flush()` sends the INSERT; the database generates id 1. Not committed yet.' },
          { lines: '25-26', text: '`commit()` makes it permanent. Accessing `note.text` after commit reloads it (expire_on_commit).' },
          { lines: '28-29', text: 'A completely new session (new connection) sees the committed row.' },
        ],
        run: 'python sessions.py',
        output: `1. before add:   id = None | in session: False
2. after add:    id = None | pending: True
3. after flush:  id = 1
4. after commit: id = 1 | text = buy milk
5. new session sees: ['buy milk']`,
        outputNote: 'Real output (SQLAlchemy 2.1).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'A module-level `db = SessionLocal()` used by all endpoints.',
        why: 'All requests share one transaction and one connection; one failure breaks everyone; threads collide.',
        fix: 'Create a session per request with a `get_db` dependency.',
      },
      {
        mistake: 'Forgetting to close sessions.',
        why: 'Connections are never returned to the pool; the app eventually hangs waiting for a free connection.',
        fix: 'Use `with Session(...)` or `try/finally: db.close()`.',
      },
      {
        mistake: '`DetachedInstanceError` when serialising after the session closed.',
        why: 'Lazy attributes (e.g. relationships) cannot load once the session is gone.',
        fix: 'Load what you need before closing (eager loading), or keep the session open until the response is built (FastAPI\'s yield dependency does this).',
      },
    ],
    bestPractices: [
      'Session per request, closed automatically.',
      'Keep sessions short — do not hold them open during slow external calls.',
      'Use `expire_on_commit=False` in APIs that return objects after commit.',
    ],
    realWorld:
      'In an order API, one request creates an `Order`, several `OrderItem`s and updates `Product.stock` — all tracked by one session and committed together, so a crash halfway never leaves half an order.',
    quiz: [
      {
        question: 'When does a new object get its auto-generated id?',
        options: ['On Note(...)', 'On session.add()', 'On flush (or commit)', 'Never'],
        answer: 2,
        explanation: 'The INSERT is sent at flush time; the database returns the new id then.',
      },
      {
        question: 'What is the difference between flush and commit?',
        options: ['None', 'Flush sends SQL in the open transaction; commit ends the transaction permanently', 'Commit only works on SQLite', 'Flush deletes data'],
        answer: 1,
        explanation: 'Flushed changes can still be rolled back; committed ones are permanent.',
      },
      {
        question: 'How long should a session live in a web API?',
        options: ['The whole app lifetime', 'One request', 'One day', 'One user login'],
        answer: 1,
        explanation: 'Session-per-request keeps transactions short and isolated.',
      },
    ],
  },
  {
    id: 'session-management',
    moduleId: 'm09',
    groupId: 'm09-sqlalchemy',
    title: 'Session Management: sessionmaker, commit, rollback, refresh',
    summary: 'Use a sessionmaker factory, context managers, and the commit / rollback / refresh trio to keep data consistent.',
    kind: 'practice',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    prerequisites: ['database-sessions'],
    related: ['database-dependency', 'database-transactions', 'python-exceptions'],
    keywords: ['sessionmaker', 'SessionLocal', 'rollback', 'refresh', 'IntegrityError', 'session.begin', 'context manager', 'autoflush'],
    learningObjectives: [
      'Create a configured session factory with sessionmaker',
      'Commit, roll back on errors and refresh objects',
      'Use `with SessionLocal.begin()` for automatic commit/rollback',
    ],
    what:
      '**Session management** is how you create, use and finish sessions correctly. The building blocks:\n\n- `sessionmaker(...)` — a **factory** that creates sessions with your settings (`SessionLocal = sessionmaker(bind=engine)`).\n- `commit()` — save the transaction.\n- `rollback()` — undo everything since the last commit (needed after an error).\n- `refresh(obj)` — reload an object\'s columns from the database (e.g. server defaults).\n- Context managers (`with ...`) — guarantee cleanup even when exceptions happen.',
    why:
      'Errors happen: a duplicate email, a broken foreign key, a timeout. After a failed flush the session\'s transaction is unusable until you roll back. Clean session management ensures failures do not leave partial data or leaked connections, and that the next request starts fresh.',
    how:
      '1. Configure once: `SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)`.\n2. Per unit of work: `with SessionLocal() as db:` → do work → `db.commit()`.\n3. On a database error: `db.rollback()` and handle it (e.g. return HTTP 409).\n4. To read DB-generated values after commit: `db.refresh(obj)`.\n5. Shortcut: `with SessionLocal.begin() as db:` commits automatically on success and rolls back automatically on any exception.',
    when:
      'Always — every piece of code that writes to the database should follow one of these patterns.',
    where:
      '`app/database.py` defines `engine` and `SessionLocal`; `get_db` uses `SessionLocal()`; service functions call `commit()`/`rollback()`; scripts and background jobs use `with SessionLocal.begin()`.',
    analogy:
      'Editing a document with "Track changes": commit = accept all changes, rollback = reject all changes, refresh = reload the latest saved version from disk.',
    explanation: [
      {
        heading: 'sessionmaker options you will meet',
        body: '- `bind=engine` — which database.\n- `autoflush=False` — do not flush automatically before every query (common in FastAPI tutorials; makes behaviour more predictable). The default `True` is also fine.\n- `expire_on_commit=False` — keep attribute values after commit (avoids extra reloads; required for async).',
      },
      {
        heading: 'Handling IntegrityError',
        body: '```python\nfrom sqlalchemy.exc import IntegrityError\n\ntry:\n    db.add(user)\n    db.commit()\nexcept IntegrityError:\n    db.rollback()\n    raise HTTPException(409, "Email already registered")\n```\nChecking "does it exist?" before inserting is good for nice messages, but only the database constraint is race-proof — keep both.',
      },
      {
        heading: 'Why refresh?',
        body: 'After `commit()` with default settings the object is expired and reloads on access anyway. `refresh()` is explicit: it immediately runs a SELECT for that object, which is useful to fetch `server_default` values (timestamps), triggers\' results, or simply to make the reload visible in your code — that is why FastAPI tutorials call `db.refresh(obj)` before returning.',
      },
    ],
    examples: [
      {
        id: 'session-management-demo',
        title: 'commit + refresh, rollback on error, and session.begin()',
        language: 'python',
        filename: 'session_mgmt.py',
        code: `from sqlalchemy import String, create_engine, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(100), unique=True)
    credits: Mapped[int] = mapped_column(default=0)


engine = create_engine("sqlite://")
Base.metadata.create_all(engine)

# A factory: calling SessionLocal() gives you a new, configured Session
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

# 1) commit + refresh
with SessionLocal() as db:
    user = User(email="asha@x.com")
    db.add(user)
    db.commit()
    db.refresh(user)  # reload from DB -> gets server defaults / generated id
    print("created:", user.id, user.email, user.credits)

# 2) rollback on error
with SessionLocal() as db:
    try:
        db.add(User(email="asha@x.com"))  # duplicate email
        db.commit()
    except IntegrityError as e:
        db.rollback()
        print("rolled back:", e.orig)

# 3) session.begin(): commits on success, rolls back on exception, automatically
with SessionLocal.begin() as db:
    db.add(User(email="ben@x.com", credits=5))

with SessionLocal() as db:
    print("emails:", db.scalars(select(User.email).order_by(User.id)).all())`,
        lineByLine: [
          { lines: '21', text: 'The factory. Name it `SessionLocal` (FastAPI convention) to distinguish it from the `Session` class.' },
          { lines: '24-29', text: 'Classic create pattern: add → commit → refresh → use the object.' },
          { lines: '32-38', text: 'The duplicate email violates the UNIQUE constraint. We roll back so the session is usable again and report the error.' },
          { lines: '37', text: '`e.orig` is the original driver error message.' },
          { lines: '41-42', text: '`SessionLocal.begin()` opens a session *and* a transaction: commit on success, rollback on exception, close at the end.' },
          { lines: '44-45', text: 'Only two users exist — the duplicate was never saved.' },
        ],
        run: 'python session_mgmt.py',
        output: `created: 1 asha@x.com 0
rolled back: UNIQUE constraint failed: users.email
emails: ['asha@x.com', 'ben@x.com']`,
        outputNote: 'Real output (SQLAlchemy 2.1).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Catching an exception after a failed commit but not calling `rollback()`.',
        why: 'The session raises `PendingRollbackError` on every subsequent use.',
        fix: 'Always `db.rollback()` in the `except` block (or use `session.begin()`).',
      },
      {
        mistake: 'Calling `commit()` inside a `with SessionLocal.begin()` block.',
        why: 'The block manages the transaction; committing manually inside it is confusing and can raise errors.',
        fix: 'Either manage commits yourself (`with SessionLocal()`) or let `begin()` do it — not both.',
      },
      {
        mistake: 'Committing after every single small change in a multi-step operation.',
        why: 'If step 3 fails, steps 1–2 are already permanent — inconsistent data.',
        fix: 'Commit once at the end of the whole unit of work.',
      },
    ],
    bestPractices: [
      'Define `engine` and `SessionLocal` once in `app/database.py`.',
      'Commit once per unit of work; roll back on any database error.',
      'Translate `IntegrityError` into a clear HTTP error (409/400) instead of a 500.',
    ],
    realWorld:
      'A registration endpoint inserts a user; if two people sign up with the same email at the same millisecond, the database rejects the second insert, the code rolls back and returns 409 Conflict — no duplicate, no crash.',
    quiz: [
      {
        question: 'What does `sessionmaker()` return?',
        options: ['A database connection', 'A factory that creates configured Session objects', 'An engine', 'A transaction'],
        answer: 1,
        explanation: 'Call the factory (`SessionLocal()`) to get a new Session with the configured options.',
      },
      {
        question: 'After an IntegrityError on commit, what must you do before reusing the session?',
        options: ['refresh()', 'flush()', 'rollback()', 'Nothing'],
        answer: 2,
        explanation: 'The failed transaction must be rolled back first.',
      },
      {
        question: 'What does `with SessionLocal.begin() as db:` do on an exception inside the block?',
        options: ['Commits anyway', 'Rolls back and re-raises', 'Ignores it', 'Retries'],
        answer: 1,
        explanation: 'It rolls back the transaction, closes the session and lets the exception propagate.',
      },
    ],
  },
];
