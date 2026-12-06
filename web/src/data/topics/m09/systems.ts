import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: 'sqlite',
    moduleId: 'm09',
    groupId: 'm09-systems',
    title: 'SQLite',
    summary: 'A complete SQL database stored in a single file, built into Python — perfect for learning, tests, prototypes and small apps.',
    kind: 'tool',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['relational-databases'],
    related: ['postgresql', 'database-engines', 'fastapi-crud-api'],
    keywords: ['sqlite', 'sqlite3', 'file database', 'embedded database', 'check_same_thread', 'PRAGMA', 'WAL'],
    learningObjectives: [
      'Explain what makes SQLite different from server databases',
      'Connect SQLAlchemy to SQLite with the right options for FastAPI',
      'Know SQLite\'s limits and when to move to PostgreSQL',
    ],
    what:
      '**SQLite** is a relational database that runs *inside your program* instead of as a separate server. The whole database — all tables and indexes — is one ordinary file such as `app.db`. Python includes it in the standard library (`import sqlite3`), so there is nothing to install or start.',
    why:
      'For learning and testing you want zero setup: no Docker, no passwords, no ports. SQLite gives you real SQL with transactions and constraints in one file you can delete and recreate in a second. It is also great for tests (an in-memory database per test) and for small apps or tools with one server.',
    how:
      '1. Your program opens the file (`sqlite:///./app.db` in SQLAlchemy).\n2. Reads and writes go directly to that file through the SQLite library — no network.\n3. SQLite locks the file during writes, so only **one writer at a time**; many readers are fine (especially in WAL mode).\n4. `sqlite://` (no path) or `sqlite:///:memory:` creates a database that exists only in RAM.',
    when:
      'Learning, prototypes, unit/integration tests, desktop/mobile apps, single-server internal tools, small read-heavy sites, and ML experiments that store results locally.',
    whenNot:
      'Many concurrent writers, several API servers sharing one database, or features such as fine-grained users/permissions, advanced types or replication. Then use PostgreSQL. Also note: SQLite is loose with types (it will happily store text in an INTEGER column unless the table is declared `STRICT`).',
    where:
      'Inside every phone (Android and iOS apps), browsers, Python\'s own tooling, and in countless FastAPI tutorials and test suites. All runnable examples in this module use SQLite.',
    analogy:
      'PostgreSQL is a restaurant kitchen with staff taking orders from many tables. SQLite is a lunchbox: your program carries it around and eats from it directly — simple and fast, but meant for one eater at a time when it comes to writing.',
    explanation: [
      {
        heading: 'The check_same_thread option',
        body: 'Python\'s `sqlite3` refuses by default to use a connection in a different thread from the one that created it. FastAPI runs normal `def` endpoints in a thread pool, so a connection may be created in one thread and used in another. With SQLAlchemy you therefore pass `connect_args={"check_same_thread": False}` — SQLAlchemy\'s session handling makes sure each request still uses its own connection safely.',
      },
      {
        heading: 'SQLite URLs',
        body: '- `sqlite:///./app.db` — relative path (three slashes, then `./app.db`).\n- `sqlite:////var/data/app.db` — absolute path (four slashes).\n- `sqlite://` — in-memory database (gone when the connection closes).\n- `sqlite+aiosqlite:///./app.db` — async driver (see async-database).',
      },
      {
        heading: 'Useful PRAGMAs',
        body: '- `PRAGMA foreign_keys=ON` — actually enforce foreign keys (off by default!).\n- `PRAGMA journal_mode=WAL` — readers do not block the writer; better for web apps.\n\nRun them on every new connection with a SQLAlchemy `connect` event, as in the example.',
      },
    ],
    examples: [
      {
        id: 'sqlite-sqlalchemy-engine',
        title: 'A FastAPI-ready SQLite engine',
        language: 'python',
        filename: 'database.py',
        code: `from sqlalchemy import create_engine, event, text

engine = create_engine(
    "sqlite:///./shop.db",  # relative file path; use sqlite:// for in-memory
    connect_args={"check_same_thread": False},  # allow use from FastAPI's thread pool
)


@event.listens_for(engine, "connect")
def enable_sqlite_fks(dbapi_connection, connection_record):
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")  # SQLite enforces FKs only when asked
    cursor.execute("PRAGMA journal_mode=WAL")  # better read/write concurrency
    cursor.close()


with engine.connect() as conn:
    print("sqlite version:", conn.execute(text("SELECT sqlite_version()")).scalar())
    print("foreign_keys:", conn.execute(text("PRAGMA foreign_keys")).scalar())
    print("journal_mode:", conn.execute(text("PRAGMA journal_mode")).scalar())`,
        lineByLine: [
          { lines: '3-6', text: 'Create the engine (the object that knows how to connect). The file `shop.db` is created on first use.' },
          { lines: '5', text: '`check_same_thread=False` is required when FastAPI\'s worker threads share the engine.' },
          { lines: '9-10', text: 'An event hook: SQLAlchemy calls this function every time it opens a new raw SQLite connection.' },
          { lines: '12-13', text: 'Switch on foreign keys and WAL mode for that connection.' },
          { lines: '17-20', text: 'Open a connection and confirm the settings took effect.' },
        ],
        run: 'pip install sqlalchemy\npython database.py',
        output: `sqlite version: 3.53.1
foreign_keys: 1
journal_mode: wal`,
        outputNote: 'Real output with SQLAlchemy 2.1; your SQLite version may differ.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Getting `ProgrammingError: SQLite objects created in a thread can only be used in that same thread`.',
        why: 'FastAPI runs `def` endpoints in worker threads; sqlite3 blocks cross-thread use by default.',
        fix: 'Pass `connect_args={"check_same_thread": False}` to `create_engine` for SQLite.',
      },
      {
        mistake: 'Using `sqlite:///app.db` and finding the file in an unexpected folder.',
        why: 'Relative paths are relative to the *current working directory* where you start the server.',
        fix: 'Start the server from the project root or build an absolute path with `pathlib`.',
      },
      {
        mistake: 'Running several Uvicorn workers that write heavily to one SQLite file.',
        why: 'Only one writer at a time — you get `database is locked` errors.',
        fix: 'Move to PostgreSQL for concurrent write-heavy workloads.',
      },
    ],
    bestPractices: [
      'Use SQLite for development and tests, PostgreSQL in production (keep the code database-agnostic through SQLAlchemy).',
      'Enable `foreign_keys` and WAL mode.',
      'Add `*.db` to `.gitignore` — never commit database files.',
    ],
    realWorld:
      'A data-science team serves a small internal FastAPI tool that stores experiment results in `experiments.db`. It runs on one VM, has a handful of users, and needs no database administration at all.',
    quiz: [
      {
        question: 'Where does a SQLite database live?',
        options: ['In a separate server process', 'In a single file (or memory)', 'In the cloud only', 'Inside Redis'],
        answer: 1,
        explanation: 'SQLite is embedded: the library reads and writes one database file directly.',
      },
      {
        question: 'Why do FastAPI + SQLite examples pass `check_same_thread=False`?',
        options: ['To make SQLite async', 'Because FastAPI may use the connection from a different thread', 'To enable foreign keys', 'To allow multiple writers'],
        answer: 1,
        explanation: 'Sync endpoints run in a thread pool; the flag disables sqlite3\'s same-thread check.',
      },
      {
        question: 'Which URL creates an in-memory SQLite database?',
        options: ['sqlite:///./mem.db', 'sqlite://', 'memory://sqlite', 'postgresql://memory'],
        answer: 1,
        explanation: '`sqlite://` with no path (or `sqlite:///:memory:`) means RAM only.',
      },
    ],
  },
  {
    id: 'postgresql',
    moduleId: 'm09',
    groupId: 'm09-systems',
    title: 'PostgreSQL',
    summary: 'The most popular open-source production database for FastAPI: powerful, standards-compliant and very reliable.',
    kind: 'tool',
    difficulty: 'intermediate',
    estimatedMinutes: 18,
    prerequisites: ['relational-databases', 'sqlite'],
    related: ['mysql', 'database-engines', 'connection-pooling', 'async-database', 'docker-basics'],
    keywords: ['postgres', 'psql', 'psycopg', 'asyncpg', 'JSONB', 'docker postgres'],
    learningObjectives: [
      'Run PostgreSQL locally with Docker',
      'Write SQLAlchemy URLs for psycopg (sync) and asyncpg (async)',
      'Explain why PostgreSQL is the default production choice',
    ],
    what:
      '**PostgreSQL** ("Postgres") is an open-source relational database **server**. It runs as its own process (usually in Docker or as a managed cloud service) and your API connects to it over the network with a username and password. Python talks to it through a **driver**: `psycopg` (version 3, sync and async) or `asyncpg` (async only).',
    why:
      'Postgres handles many concurrent readers and writers, enforces types and constraints strictly, and offers advanced features: `JSONB` documents with indexes, full-text search, arrays, window functions, extensions like **pgvector** for AI embeddings, and robust replication and backups. Every major cloud offers managed Postgres (AWS RDS/Aurora, Google Cloud SQL, Azure, Supabase, Neon).',
    how:
      '1. Start a server: `docker run ... postgres:17`.\n2. Create a database and user (the Docker image does this from environment variables).\n3. Install a driver: `pip install "psycopg[binary]"`.\n4. Point SQLAlchemy at it: `postgresql+psycopg://user:password@host:5432/dbname`.\n5. Everything else (models, sessions, CRUD) stays the same as with SQLite — that is the beauty of SQLAlchemy.',
    when:
      'Default choice for production FastAPI apps, multi-server deployments, anything with real concurrency, and AI apps that need vector search (pgvector).',
    whenNot:
      'For a quick script, a test suite or a one-user tool, SQLite is simpler. If your company already standardises on MySQL, use that.',
    where:
      'Instagram, Reddit and countless startups; the full-stack FastAPI template uses PostgreSQL + SQLModel; most Docker Compose setups in this course pair FastAPI with a `postgres` service.',
    analogy:
      'If SQLite is a personal notebook, PostgreSQL is a bank vault with a front desk: many customers at once, strict rules, staff who check everything, and a solid backup plan.',
    explanation: [
      {
        heading: 'Connection URL anatomy',
        body: '```text\npostgresql+psycopg://app_user:s3cret@localhost:5432/shop\n└─dialect─┘└driver┘ └─user─┘ └pass┘ └─host──┘└port┘└db─┘\n```\n- Sync driver: `postgresql+psycopg://...` (psycopg 3). Older code uses `postgresql://` or `postgresql+psycopg2://` (psycopg2).\n- Async driver: `postgresql+asyncpg://...` or `postgresql+psycopg://...` with `create_async_engine`.\n- Special characters in the password (`@`, `/`, `:`) must be URL-encoded — or build the URL with `sqlalchemy.URL.create(...)`.',
      },
      {
        heading: 'Never hard-code credentials',
        body: 'Read the URL from an environment variable (`DATABASE_URL`) via Pydantic Settings. Locally it lives in a `.env` file that is **not** committed; in production it comes from your platform\'s secret store.',
      },
      {
        heading: 'Postgres features worth knowing',
        body: '- `JSONB` — store and index JSON.\n- `UUID` type and `gen_random_uuid()`.\n- `RETURNING` — get inserted/updated rows back in one round-trip (SQLAlchemy uses it automatically).\n- Extensions: `pgvector` (embeddings), `PostGIS` (maps), `pg_trgm` (fuzzy search).',
      },
    ],
    examples: [
      {
        id: 'postgres-docker-run',
        title: 'Start PostgreSQL with Docker',
        language: 'bash',
        code: `docker run -d --name pg \\
  -e POSTGRES_USER=app_user \\
  -e POSTGRES_PASSWORD=s3cret \\
  -e POSTGRES_DB=shop \\
  -p 5432:5432 \\
  -v pgdata:/var/lib/postgresql/data \\
  postgres:17

# open an interactive SQL shell inside the container
docker exec -it pg psql -U app_user -d shop -c "SELECT version();"`,
        description: 'One command gives you a real Postgres server on port 5432. The named volume `pgdata` keeps data when the container is removed.',
        output: `3f2c1d9a8b7e...   (container id)
                                   version
----------------------------------------------------------------------------
 PostgreSQL 17.x on x86_64-pc-linux-gnu, compiled by gcc ..., 64-bit
(1 row)`,
        outputNote: 'Illustrative output — Docker was not available in the authoring environment; ids and versions will differ.',
      },
      {
        id: 'postgres-sqlalchemy-connect',
        title: 'Connect SQLAlchemy to PostgreSQL',
        language: 'python',
        filename: 'database.py',
        code: `import os

from sqlalchemy import create_engine, text

DATABASE_URL = os.environ.get(
    "DATABASE_URL", "postgresql+psycopg://app_user:s3cret@localhost:5432/shop"
)

engine = create_engine(DATABASE_URL, pool_pre_ping=True)

with engine.connect() as conn:
    print(conn.execute(text("SELECT current_database(), current_user")).one())`,
        lineByLine: [
          { lines: '5-7', text: 'Read the URL from the environment; fall back to the local Docker database during development.' },
          { lines: '9', text: 'No `check_same_thread` here — that option is only for SQLite. `pool_pre_ping` detects dropped connections.' },
          { lines: '11-12', text: 'Open a connection and ask Postgres which database and user we are.' },
        ],
        run: 'pip install sqlalchemy "psycopg[binary]"\npython database.py',
        output: "('shop', 'app_user')",
        outputNote: 'Illustrative — requires the Docker container above to be running. Without a server you get `sqlalchemy.exc.OperationalError: ... connection failed`.',
      },
    ],
    commonMistakes: [
      {
        mistake: '`ModuleNotFoundError: No module named \'psycopg2\'` when using `postgresql://...`.',
        why: 'A plain `postgresql://` URL selects the old psycopg2 driver by default.',
        fix: 'Install `psycopg[binary]` and use `postgresql+psycopg://`, or install psycopg2-binary.',
      },
      {
        mistake: 'Using `localhost` as host when FastAPI itself runs in Docker Compose.',
        why: 'Inside a container, localhost is the container itself, not the database.',
        fix: 'Use the Compose service name as host: `postgresql+psycopg://...@db:5432/shop`.',
      },
      {
        mistake: 'Committing the database password in code.',
        why: 'Anyone with repo access (or a leaked repo) gets the database.',
        fix: 'Load `DATABASE_URL` from environment variables / a secret manager.',
      },
    ],
    bestPractices: [
      'Develop against the same database as production (Postgres in Docker) to catch differences early.',
      'Use a managed Postgres service in production for backups, patches and failover.',
      'Give the app a dedicated database user with only the permissions it needs.',
    ],
    realWorld:
      'A SaaS company runs FastAPI on Kubernetes with Amazon RDS for PostgreSQL. The `DATABASE_URL` is injected from AWS Secrets Manager; Alembic migrations run in CI before each deployment; pgvector stores document embeddings for its AI search feature.',
    quiz: [
      {
        question: 'Which URL uses the modern psycopg 3 driver?',
        options: ['postgresql://...', 'postgresql+psycopg://...', 'postgres+pg3://...', 'psql://...'],
        answer: 1,
        explanation: '`postgresql+psycopg` selects psycopg 3; plain `postgresql://` defaults to psycopg2.',
      },
      {
        question: 'FastAPI and Postgres run as two services in Docker Compose. What host does FastAPI use?',
        options: ['localhost', '127.0.0.1', 'The service name, e.g. db', '0.0.0.0'],
        answer: 2,
        explanation: 'Compose creates a network where services reach each other by service name.',
      },
      {
        question: 'Which Postgres extension is popular for AI embedding search?',
        options: ['PostGIS', 'pgvector', 'pg_cron', 'hstore'],
        answer: 1,
        explanation: 'pgvector adds a vector column type and similarity search operators.',
      },
    ],
  },
  {
    id: 'mysql',
    moduleId: 'm09',
    groupId: 'm09-systems',
    title: 'MySQL',
    summary: 'A widely used open-source relational database server; connect from SQLAlchemy with the PyMySQL or aiomysql drivers.',
    kind: 'tool',
    difficulty: 'intermediate',
    estimatedMinutes: 12,
    prerequisites: ['relational-databases', 'sqlite'],
    related: ['postgresql', 'database-engines', 'connection-pooling'],
    keywords: ['mysql', 'mariadb', 'pymysql', 'aiomysql', 'innodb', 'utf8mb4'],
    learningObjectives: [
      'Run MySQL locally with Docker',
      'Write SQLAlchemy URLs for MySQL',
      'Know the MySQL-specific gotchas (string lengths, utf8mb4)',
    ],
    what:
      '**MySQL** is one of the most popular open-source relational database servers (owned by Oracle; **MariaDB** is a community fork that behaves almost identically). Like PostgreSQL it runs as a separate server. From Python you connect with a driver such as **PyMySQL** (pure Python, sync) or **aiomysql/asyncmy** (async).',
    why:
      'Many companies, hosting providers and legacy systems already run MySQL (WordPress, many PHP apps, large web companies). If your API must use an existing MySQL database, SQLAlchemy lets you do it with the same models and queries you learned on SQLite.',
    how:
      '1. Start MySQL (`docker run ... mysql:8.4`).\n2. `pip install pymysql` (add `cryptography` for MySQL 8 default authentication).\n3. URL: `mysql+pymysql://user:password@host:3306/dbname?charset=utf8mb4`.\n4. Use the engine exactly like before.',
    when:
      'When your organisation or hosting already uses MySQL/MariaDB, or you integrate with an existing MySQL schema.',
    whenNot:
      'For a brand-new project with free choice, most Python teams pick PostgreSQL for its richer features and stricter defaults.',
    where:
      'WordPress, Shopify (historically), many e-commerce and PHP-era systems, AWS Aurora MySQL, PlanetScale.',
    explanation: [
      {
        heading: 'MySQL gotchas with SQLAlchemy',
        body: '- `VARCHAR` **needs a length** on MySQL: use `String(255)`, not bare `String`.\n- Use the `utf8mb4` charset (real UTF-8, including emoji). MySQL\'s old `utf8` is only 3-byte.\n- MySQL closes idle connections after `wait_timeout` (8 hours by default) → use `pool_recycle=3600` and/or `pool_pre_ping=True`.\n- Use the InnoDB engine (the default) — it supports transactions and foreign keys.',
      },
      {
        heading: 'PostgreSQL vs MySQL in one minute',
        body: 'Both are mature and fast. PostgreSQL has richer types (JSONB, arrays, UUID), stricter SQL, transactional schema changes (a failed migration rolls back fully) and extensions like pgvector. MySQL is simple to operate and extremely widespread. For FastAPI the code differences are tiny thanks to SQLAlchemy.',
      },
    ],
    examples: [
      {
        id: 'mysql-docker-connect',
        title: 'Run MySQL in Docker and connect with SQLAlchemy',
        language: 'bash',
        code: `docker run -d --name mysql \\
  -e MYSQL_ROOT_PASSWORD=rootpw \\
  -e MYSQL_DATABASE=shop \\
  -e MYSQL_USER=app_user \\
  -e MYSQL_PASSWORD=s3cret \\
  -p 3306:3306 \\
  mysql:8.4

pip install sqlalchemy pymysql cryptography
python -c "
from sqlalchemy import create_engine, text
engine = create_engine(
    'mysql+pymysql://app_user:s3cret@localhost:3306/shop?charset=utf8mb4',
    pool_recycle=3600, pool_pre_ping=True,
)
with engine.connect() as conn:
    print(conn.execute(text('SELECT VERSION()')).scalar())
"`,
        output: `8.4.x`,
        outputNote: 'Illustrative — Docker/MySQL were not available in the authoring environment. Wait ~20 s after `docker run` for MySQL to finish initialising.',
      },
    ],
    commonMistakes: [
      {
        mistake: '`CompileError: VARCHAR requires a length on dialect mysql`.',
        why: 'MySQL needs a maximum length for VARCHAR columns.',
        fix: 'Use `String(255)` (or `Text` for long text).',
      },
      {
        mistake: '`MySQL server has gone away` after a quiet night.',
        why: 'The server closed idle pooled connections.',
        fix: 'Set `pool_recycle` below `wait_timeout` and `pool_pre_ping=True`.',
      },
    ],
    bestPractices: [
      'Always use `charset=utf8mb4`.',
      'Give every `String` column an explicit length so models work on all databases.',
      'Use InnoDB tables (default) for transactions and foreign keys.',
    ],
    realWorld:
      'A company with a 10-year-old PHP shop on MySQL adds a new FastAPI service for its mobile app. The service maps the existing tables with SQLAlchemy models and reads the same data the PHP site writes.',
    quiz: [
      {
        question: 'Which SQLAlchemy URL prefix uses the PyMySQL driver?',
        options: ['mysql://', 'mysql+pymysql://', 'pymysql://', 'mariadb+psycopg://'],
        answer: 1,
        explanation: 'Dialect `mysql` + driver `pymysql`.',
      },
      {
        question: 'Which charset should you use for full Unicode (including emoji) in MySQL?',
        options: ['latin1', 'utf8', 'utf8mb4', 'ascii'],
        answer: 2,
        explanation: 'MySQL\'s legacy `utf8` is 3-byte only; `utf8mb4` is real UTF-8.',
      },
      {
        question: 'What does `pool_recycle=3600` help with?',
        options: ['Faster queries', 'Avoiding connections that MySQL already closed', 'Encrypting passwords', 'Creating tables'],
        answer: 1,
        explanation: 'Connections older than an hour are replaced before MySQL\'s idle timeout kills them.',
      },
    ],
  },
];
