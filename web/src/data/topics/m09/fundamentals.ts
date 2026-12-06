import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: 'what-is-a-database',
    moduleId: 'm09',
    groupId: 'm09-fundamentals',
    title: 'What Is a Database?',
    summary: 'A database is a program that stores data permanently and lets many users read and change it safely and quickly.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 12,
    prerequisites: ['what-is-backend', 'python-dicts-lists'],
    related: ['sql-vs-nosql', 'relational-databases', 'sqlite'],
    keywords: ['database', 'DBMS', 'persistence', 'storage', 'data'],
    learningObjectives: [
      'Explain what a database and a DBMS are',
      'Explain why Python dicts or plain files are not enough for a real API',
      'Name the guarantees a database gives you (persistence, concurrency, querying, integrity)',
    ],
    what:
      'A **database** is an organised collection of data that is stored permanently (on disk) and managed by a special program called a **DBMS** (*Database Management System*) — for example PostgreSQL, MySQL or SQLite. Your API does not edit the data files itself; it sends **queries** (requests such as "give me all orders of user 7") to the DBMS, and the DBMS does the work and returns the result.',
    why:
      'So far our examples stored data in a Python `dict`. That data lives in RAM and disappears when the server restarts or crashes. It also cannot be shared between two server processes. A database solves this: data **persists** (survives restarts), can be **shared** by many processes and servers, can be **searched** efficiently even with millions of rows, and is **protected** by rules (no duplicate emails, no order for a user that does not exist).',
    how:
      '1. Your FastAPI app opens a **connection** to the database server (or file, for SQLite).\n2. It sends a query, usually written in **SQL** (*Structured Query Language*), e.g. `SELECT * FROM users WHERE id = 7`.\n3. The DBMS finds the data using **indexes** (like a book index) instead of reading everything.\n4. It returns rows, which your code turns into Python objects and then JSON.\n5. When writing, the DBMS uses **transactions** so a change is either fully saved or not saved at all — even if the power goes out halfway.',
    when:
      'Use a database for any data that must outlive a single request: users, orders, posts, settings, ML predictions and audit logs. In practice: every real backend has one.',
    whenNot:
      'Large binary files (images, videos, model weights) usually go to file/object storage such as Amazon S3, and only their *path* goes in the database. Short-lived cache data often goes to Redis instead.',
    where:
      'Behind almost every API: a shop stores products and orders, a bank stores accounts and transactions, an ML platform stores model versions and prediction logs.',
    analogy:
      'A database is like a library with a librarian. You do not walk into the storage room yourself — you ask the librarian ("find all books by Ada"), and they know exactly where everything is, keep the shelves tidy, and make sure two people do not check out the same copy.',
    explanation: [
      {
        heading: 'Key words you will meet',
        body: '- **DBMS** — the software that manages the database (PostgreSQL, MySQL, SQLite, MongoDB…).\n- **Query** — a request to read or change data.\n- **SQL** — the standard language for relational databases.\n- **Schema** — the structure of the data: which tables exist, which columns they have.\n- **Persistence** — data survives restarts because it is stored on disk.\n- **Concurrency** — many users reading/writing at the same moment without corrupting data.',
      },
      {
        heading: 'Why not just a JSON file?',
        body: 'A JSON file works for one user and tiny data. It breaks down quickly:\n- Two requests writing at the same time can overwrite each other (lost updates).\n- To find one user you must load and scan the whole file.\n- A crash while writing can leave a half-written, broken file.\n- There are no rules: nothing stops two users having the same email.\n\nA DBMS solves all four problems for you.',
      },
      {
        heading: 'The two big families',
        body: '- **Relational (SQL)** databases store data in tables with fixed columns: PostgreSQL, MySQL, SQLite.\n- **NoSQL** databases use other shapes: documents (MongoDB), key-value (Redis), wide-column (Cassandra), graphs (Neo4j).\n\nThe next topic compares them. FastAPI works with both; this module focuses on SQL because it is the most common choice.',
      },
    ],
    examples: [
      {
        id: 'db-persistence-demo',
        title: 'Data in a dict vs data in a database file',
        language: 'python',
        filename: 'persist.py',
        description: 'Python ships with `sqlite3`, a complete database in a single file. We save a note, "restart", and the data is still there.',
        code: `import sqlite3

DB_FILE = "/tmp/notes_demo.db"

# "Run 1" of our program: save a note in a dict AND in a database file
notes_in_memory = {1: "remember the milk"}
conn = sqlite3.connect(DB_FILE)
conn.execute("CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY, text TEXT)")
conn.execute("INSERT INTO notes (text) VALUES ('remember the milk')")
conn.commit()
conn.close()

# Simulate a restart: the dict is gone, the file is not
del notes_in_memory

# "Run 2": open the database again and read
conn = sqlite3.connect(DB_FILE)
print("rows after restart:", conn.execute("SELECT id, text FROM notes").fetchall())
conn.close()`,
        lineByLine: [
          { lines: '1', text: '`sqlite3` is part of the Python standard library — no installation needed.' },
          { lines: '3', text: 'The whole database lives in this one file.' },
          { lines: '6', text: 'A dict only lives in RAM — it disappears when the program stops.' },
          { lines: '7-8', text: 'Open (or create) the database file and create a table if it does not exist yet.' },
          { lines: '9-10', text: 'Insert a row and **commit** — commit means "make this change permanent".' },
          { lines: '14', text: 'Deleting the dict simulates a server restart.' },
          { lines: '17-18', text: 'A fresh connection reads the row back from disk: the data survived.' },
        ],
        run: 'python persist.py',
        output: "rows after restart: [(1, 'remember the milk')]",
        outputNote: 'Real output (Python 3.13, SQLite 3.53). If you run it twice you get two rows, because the file keeps the first one.',
        runnable: true,
        packages: ['sqlite3'],
      },
    ],
    commonMistakes: [
      {
        mistake: 'Keeping production data in a global Python list or dict.',
        why: 'It vanishes on restart and every worker process has its own copy, so users see different data.',
        fix: 'Store it in a database and keep only short-lived caches in memory.',
      },
      {
        mistake: 'Storing big files (images, model weights) directly in the database.',
        why: 'It bloats the database, slows backups and queries.',
        fix: 'Put files in object storage (S3, disk) and save only the path/URL in the database.',
      },
    ],
    bestPractices: [
      'Treat the database as the single source of truth for your application data.',
      'Let the database enforce rules (unique, not null, foreign keys) — not only your Python code.',
      'Back up production databases automatically and test restoring them.',
    ],
    realWorld:
      'A food-delivery API stores restaurants, menus, users and orders in PostgreSQL. Ten API servers run behind a load balancer; because they all talk to the same database, a customer sees the same order no matter which server answers.',
    quiz: [
      {
        question: 'What happens to data stored in a Python dict when the server restarts?',
        options: ['It is saved automatically', 'It is lost', 'It is moved to the database', 'It is written to a log file'],
        answer: 1,
        explanation: 'A dict lives in RAM inside one process. When the process stops, the memory is freed and the data is gone.',
      },
      {
        question: 'What is a DBMS?',
        options: ['A Python web framework', 'The software that stores and manages a database', 'A type of JSON file', 'A network protocol'],
        answer: 1,
        explanation: 'DBMS = Database Management System, e.g. PostgreSQL, MySQL, SQLite, MongoDB.',
      },
      {
        question: 'Which is NOT a typical benefit of a database over a JSON file?',
        options: ['Safe concurrent writes', 'Fast searching with indexes', 'Automatic generation of HTML pages', 'Rules such as unique emails'],
        answer: 2,
        explanation: 'Databases store and protect data; rendering pages is not their job.',
      },
    ],
  },
  {
    id: 'sql-vs-nosql',
    moduleId: 'm09',
    groupId: 'm09-fundamentals',
    title: 'SQL vs NoSQL',
    summary: 'Relational (SQL) databases store linked tables with a fixed schema; NoSQL databases store documents, key-values or graphs with a flexible shape.',
    kind: 'decision',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['what-is-a-database', 'what-is-json'],
    related: ['relational-databases', 'postgresql', 'caching-redis'],
    keywords: ['nosql', 'mongodb', 'document database', 'relational', 'schema', 'redis'],
    learningObjectives: [
      'Describe how SQL and NoSQL databases organise data differently',
      'List the main NoSQL types and one product for each',
      'Choose a sensible default database for a new FastAPI project',
    ],
    what:
      '**SQL databases** (also called *relational*) store data in **tables** with a fixed set of columns and link tables with keys. You query them with SQL. **NoSQL** ("not only SQL") is an umbrella term for databases that store data in other shapes: **documents** (JSON-like objects, MongoDB), **key-value pairs** (Redis), **wide-column** tables (Cassandra) or **graphs** (Neo4j).',
    why:
      'Different data has different shapes. Bank accounts and orders are highly structured and must never be inconsistent — tables with strict rules fit perfectly. A product catalogue where every product has different attributes, or a cache of session data, may fit better in a flexible document or key-value store. Picking the right model makes your code simpler and your app faster.',
    how:
      '- **SQL**: you define a *schema* first (tables, columns, types). Every row follows it. Related data is split into separate tables and joined at query time. Writes are protected by **ACID transactions** (all-or-nothing, consistent, isolated, durable).\n- **Document NoSQL**: you store whole nested objects (like a JSON dict). Different documents in the same collection can have different fields. Related data is often *embedded* inside one document, so one read returns everything.\n- **Key-value NoSQL**: a giant dictionary — `GET key` / `SET key value` — extremely fast, but you can only look things up by key.',
    when:
      '**Default to SQL (PostgreSQL)** for most APIs: users, orders, payments, anything with relationships and rules. Use NoSQL when you have a specific need: Redis for caching / rate limits / queues, MongoDB for very flexible documents, Cassandra for huge write-heavy time-series, a graph database for social-network style queries.',
    whenNot:
      'Do not choose NoSQL just because "it scales" or "no schema is easier". Without a schema, the rules move into your code, and inconsistent data creeps in. Modern PostgreSQL also has a `JSONB` column type, so you can store flexible documents inside a SQL database when only part of your data is unstructured.',
    where:
      'Most companies combine both: PostgreSQL as the main database, Redis for caching and background job queues, and sometimes Elasticsearch for full-text search.',
    analogy:
      'SQL is a spreadsheet with strict column headers and lookup links between sheets. A document database is a folder of index cards — each card can hold whatever notes you like, but nothing forces two cards to look the same.',
    explanation: [
      {
        heading: 'Side-by-side comparison',
        body: '- **Data shape** — SQL: tables with columns. NoSQL: documents, key-values, columns or graphs.\n- **Schema** — SQL: defined up front, enforced by the database. NoSQL: usually flexible, enforced by your code.\n- **Relationships** — SQL: foreign keys and JOINs. NoSQL: embed data or store references manually.\n- **Consistency** — SQL: strong ACID transactions. NoSQL: varies; many favour availability and speed.\n- **Query language** — SQL: standard SQL. NoSQL: each product has its own API.\n- **Scaling** — SQL: scale up + read replicas (and sharding when needed). NoSQL: many are designed to spread across many machines.',
      },
      {
        heading: 'ACID in one line each',
        body: '- **Atomicity** — a transaction happens completely or not at all.\n- **Consistency** — rules (constraints) are never violated.\n- **Isolation** — parallel transactions do not see each other\'s half-finished work.\n- **Durability** — once committed, data survives crashes.',
      },
      {
        heading: 'FastAPI works with both',
        body: 'FastAPI does not care which database you use. For SQL you typically use **SQLAlchemy** or **SQLModel**; for MongoDB, the async driver **PyMongo Async / Motor** or the ODM **Beanie**; for Redis, `redis-py` (`redis.asyncio`). Pydantic models describe the API data in every case.',
      },
    ],
    examples: [
      {
        id: 'relational-vs-document-shape',
        title: 'The same data as tables vs as a document',
        language: 'python',
        filename: 'shapes.py',
        description: 'Plain Python structures that mimic how each kind of database stores a user and their orders.',
        code: `import json

# Relational style: two flat tables linked by user_id
users = [{"id": 1, "name": "Asha"}]
orders = [
    {"id": 10, "user_id": 1, "item": "Laptop", "price": 900},
    {"id": 11, "user_id": 1, "item": "Mouse", "price": 25},
]
asha_orders = [o for o in orders if o["user_id"] == 1]
print("relational:", [o["item"] for o in asha_orders])

# Document style (MongoDB-like): one nested document per user
user_doc = {
    "_id": 1,
    "name": "Asha",
    "orders": [
        {"item": "Laptop", "price": 900},
        {"item": "Mouse", "price": 25, "gift_wrap": True},  # extra field is fine
    ],
}
print("document:", json.dumps(user_doc))`,
        lineByLine: [
          { lines: '4-8', text: 'Relational: users and orders are separate tables. Each order points to its user through `user_id`.' },
          { lines: '9', text: 'To get Asha\'s orders we filter by `user_id` — in SQL this is a `WHERE` or a `JOIN`.' },
          { lines: '13-20', text: 'Document: the orders are embedded inside the user. One read returns everything.' },
          { lines: '18', text: 'Documents are flexible — one order has a `gift_wrap` field, the other does not. A SQL table would need a column for it.' },
        ],
        run: 'python shapes.py',
        output: `relational: ['Laptop', 'Mouse']
document: {"_id": 1, "name": "Asha", "orders": [{"item": "Laptop", "price": 900}, {"item": "Mouse", "price": 25, "gift_wrap": true}]}`,
        runnable: true,
      },
    ],
    commonMistakes: [
      {
        mistake: 'Picking MongoDB for highly relational data (users ↔ orders ↔ products ↔ payments).',
        why: 'You end up re-implementing joins and consistency checks in Python, and data drifts out of sync.',
        fix: 'Use a relational database for relational data; add a document store only for the truly flexible parts.',
      },
      {
        mistake: 'Thinking "schemaless" means "no design needed".',
        why: 'Your code still expects certain fields; old documents with different shapes cause runtime errors.',
        fix: 'Validate documents with Pydantic models and plan how documents evolve.',
      },
    ],
    bestPractices: [
      'Start with PostgreSQL unless you have a concrete reason not to.',
      'Use Redis for caching, sessions, rate limits and queues — not as your main data store.',
      'Use PostgreSQL JSONB columns when only a part of your data is unstructured.',
    ],
    realWorld:
      'An online shop keeps customers, orders and payments in PostgreSQL (strict, transactional), caches the home-page product list in Redis for 60 seconds, and stores free-form product attributes ("screen size", "fabric") in a JSONB column.',
    quiz: [
      {
        question: 'Which database is a key-value store often used for caching?',
        options: ['PostgreSQL', 'Redis', 'SQLite', 'MySQL'],
        answer: 1,
        explanation: 'Redis keeps data in memory as key → value pairs, which makes it ideal for caches, sessions and rate limits.',
      },
      {
        question: 'What does the "A" in ACID stand for?',
        options: ['Availability', 'Atomicity', 'Accuracy', 'Asynchrony'],
        answer: 1,
        explanation: 'Atomicity: a transaction either completes fully or has no effect at all.',
      },
      {
        question: 'You are building a banking API with accounts and transfers. Best default?',
        options: ['MongoDB', 'A JSON file', 'PostgreSQL', 'Redis only'],
        answer: 2,
        explanation: 'Money needs strong consistency and relationships — exactly what relational databases with ACID transactions provide.',
      },
    ],
  },
  {
    id: 'relational-databases',
    moduleId: 'm09',
    groupId: 'm09-fundamentals',
    title: 'Relational Databases',
    summary: 'Relational databases split data into related tables and use SQL to combine them on demand.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['sql-vs-nosql'],
    related: ['tables-rows-columns', 'primary-keys', 'foreign-keys', 'postgresql'],
    keywords: ['RDBMS', 'SQL', 'JOIN', 'normalization', 'SELECT'],
    learningObjectives: [
      'Explain what "relational" means',
      'Read a basic SELECT with JOIN, GROUP BY and ORDER BY',
      'Explain why data is split into several tables (normalization)',
    ],
    what:
      'A **relational database** (RDBMS) stores data in **tables** that are linked to each other through shared values called **keys**. "Relational" comes from the mathematical word *relation* (a table), but you can think of it as "tables that relate to each other". You read and write the data with **SQL**.',
    why:
      'If you stored the customer name inside every order, changing the name would mean updating hundreds of rows — and forgetting one creates inconsistent data. Relational databases store each fact **once** (the name lives only in `customers`) and link to it. This is called **normalization**. SQL then lets you combine the tables whenever you need a combined view.',
    how:
      '1. You design tables: `customers`, `orders`, …\n2. Each row gets a unique **primary key** (`id`).\n3. Tables point to each other with **foreign keys** (`orders.customer_id` → `customers.id`).\n4. At query time, `JOIN` matches rows across tables, `WHERE` filters, `GROUP BY` aggregates, `ORDER BY` sorts.\n5. The database plans the fastest way to execute the query (using indexes) and returns a result table.',
    when:
      'Whenever your data has clear entities (users, products, orders) and relationships between them, and correctness matters. That is most business software.',
    whenNot:
      'Massive append-only event streams, simple caches or deeply variable documents may fit a specialised store better — but even then, a relational database is often still the "system of record".',
    where:
      'PostgreSQL, MySQL, MariaDB, SQLite, Microsoft SQL Server and Oracle are all relational. Django, Rails and FastAPI+SQLAlchemy projects use them by default.',
    analogy:
      'Think of a school office: one cabinet of student cards, one cabinet of class cards, and an enrollment sheet that just says "student 12 → class 3". Nothing is written twice, and you can still answer "who is in class 3?".',
    explanation: [
      {
        heading: 'The core SQL statements',
        body: '- `CREATE TABLE` — define a table.\n- `INSERT INTO ... VALUES ...` — add rows.\n- `SELECT ... FROM ... WHERE ...` — read rows.\n- `UPDATE ... SET ... WHERE ...` — change rows.\n- `DELETE FROM ... WHERE ...` — remove rows.\n\nThese map directly onto **C**reate, **R**ead, **U**pdate, **D**elete — CRUD.',
      },
      {
        heading: 'JOIN in plain words',
        body: '`FROM customers c LEFT JOIN orders o ON o.customer_id = c.id` means: "for each customer, attach every order whose `customer_id` equals the customer\'s `id`". A **LEFT** join keeps customers that have no orders (their order columns become `NULL`); an **INNER** join would drop them.',
      },
      {
        heading: 'You will rarely write raw SQL in FastAPI',
        body: 'With an ORM like SQLAlchemy you write Python (`select(User).where(User.id == 7)`) and it generates the SQL. But knowing what the SQL looks like makes debugging far easier — and the ORM can print it for you (`echo=True`).',
      },
    ],
    examples: [
      {
        id: 'relational-join-groupby',
        title: 'Customers, orders and a JOIN',
        language: 'python',
        filename: 'relational.py',
        description: 'Two related tables and one query that answers "how much has each customer spent?"',
        code: `import sqlite3

conn = sqlite3.connect(":memory:")
conn.executescript("""
CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT NOT NULL, city TEXT);
CREATE TABLE orders (
    id INTEGER PRIMARY KEY,
    customer_id INTEGER NOT NULL REFERENCES customers(id),
    total REAL NOT NULL
);
INSERT INTO customers VALUES (1, 'Asha', 'Pune'), (2, 'Ben', 'Leeds'), (3, 'Chen', 'Pune');
INSERT INTO orders (customer_id, total) VALUES (1, 120.0), (1, 30.5), (2, 75.0);
""")

query = """
SELECT c.name, COUNT(o.id) AS orders, COALESCE(SUM(o.total), 0) AS spent
FROM customers AS c
LEFT JOIN orders AS o ON o.customer_id = c.id
GROUP BY c.id
ORDER BY spent DESC
"""
for row in conn.execute(query):
    print(row)`,
        lineByLine: [
          { lines: '3', text: '`:memory:` creates a temporary database in RAM — perfect for experiments.' },
          { lines: '5', text: 'The `customers` table. `id` is the primary key.' },
          { lines: '6-10', text: '`orders.customer_id` is a foreign key pointing at `customers.id`.' },
          { lines: '11-12', text: 'Insert sample rows. Chen has no orders.' },
          { lines: '16', text: 'Pick the name, count the orders and sum the totals (`COALESCE` turns NULL into 0).' },
          { lines: '18', text: 'LEFT JOIN attaches each customer\'s orders but keeps customers without orders.' },
          { lines: '19-20', text: 'One result row per customer, highest spender first.' },
        ],
        run: 'python relational.py',
        output: `('Asha', 2, 150.5)
('Ben', 1, 75.0)
('Chen', 0, 0)`,
        runnable: true,
        packages: ['sqlite3'],
      },
    ],
    commonMistakes: [
      {
        mistake: 'Copying the same information into many tables (e.g. customer email inside every order).',
        why: 'Updates must touch many rows; missing one leaves contradictory data.',
        fix: 'Store each fact once and link with a foreign key.',
      },
      {
        mistake: 'Using INNER JOIN when you also want rows without matches.',
        why: 'Customers with no orders silently disappear from the report.',
        fix: 'Use LEFT JOIN when the "left" rows must always appear.',
      },
    ],
    bestPractices: [
      'Name tables as plural nouns (`users`, `orders`) and columns in snake_case.',
      'Give every table a primary key.',
      'Normalise first; denormalise later only for proven performance needs.',
    ],
    realWorld:
      'A university system has `students`, `courses` and `enrollments`. The dashboard query "students per course this semester" is a JOIN + GROUP BY across those three tables.',
    quiz: [
      {
        question: 'Why are data split into several tables in a relational database?',
        options: ['To make queries slower', 'So each fact is stored once and stays consistent', 'Because tables can only have 3 columns', 'To avoid using SQL'],
        answer: 1,
        explanation: 'Normalization stores each fact once; relationships link them, avoiding contradictory duplicates.',
      },
      {
        question: 'Which SQL keyword combines rows from two tables?',
        options: ['GROUP BY', 'JOIN', 'ORDER BY', 'LIMIT'],
        answer: 1,
        explanation: 'JOIN matches rows across tables based on a condition such as `o.customer_id = c.id`.',
      },
      {
        question: 'In the example, why does Chen appear with 0 orders?',
        options: ['Because of INNER JOIN', 'Because of LEFT JOIN plus COALESCE', 'Because Chen has a fake order', 'Because of ORDER BY'],
        answer: 1,
        explanation: 'LEFT JOIN keeps customers without orders; COALESCE turns the NULL sum into 0.',
      },
    ],
  },
  {
    id: 'tables-rows-columns',
    moduleId: 'm09',
    groupId: 'm09-fundamentals',
    title: 'Tables, Rows and Columns',
    summary: 'A table is a named grid: columns define what is stored (with types and rules), rows are the individual records.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 12,
    prerequisites: ['relational-databases'],
    related: ['primary-keys', 'sqlalchemy-models', 'pydantic-basemodel'],
    keywords: ['table', 'row', 'record', 'column', 'field', 'data type', 'NOT NULL', 'UNIQUE', 'constraint'],
    learningObjectives: [
      'Identify tables, rows, columns and column types',
      'Use constraints such as NOT NULL and UNIQUE',
      'Relate a table to a Pydantic model and an ORM class',
    ],
    what:
      'A **table** stores one kind of thing (students, products). Each **column** is one attribute with a name and a **data type** (`INTEGER`, `TEXT`, `BOOLEAN`, `TIMESTAMP`…). Each **row** (also called a *record*) is one item — one student, one product. Columns can carry **constraints**: rules such as `NOT NULL` (value required) or `UNIQUE` (no duplicates).',
    why:
      'A fixed structure lets the database check data on the way in (no text in the `age` column, no missing email), store it compactly, and search it quickly. It is the same idea as a Pydantic model — but enforced by the database for *every* program that writes to it.',
    how:
      '1. `CREATE TABLE students (...)` defines the columns once.\n2. `INSERT` adds rows; the database checks types and constraints for each row.\n3. `SELECT name, age FROM students WHERE age >= 20` picks *columns* (name, age) and filters *rows* (age ≥ 20).\n4. `ALTER TABLE` changes the structure later (in practice through migrations, see Alembic).',
    when:
      'Every time you model a new kind of data in a relational database, you start by designing its table: which columns, which types, which are required, which must be unique.',
    where:
      'In FastAPI projects, a table usually has three "faces": the **SQL table** in the database, the **SQLAlchemy model** class in Python, and one or more **Pydantic schemas** for the API.',
    analogy:
      'A spreadsheet tab: the header row is the columns, each following line is a row. The difference: a database refuses a row that breaks the header\'s rules.',
    explanation: [
      {
        heading: 'Common column types',
        body: '- `INTEGER` / `BIGINT` — whole numbers (ids, counts).\n- `VARCHAR(n)` / `TEXT` — strings (with or without a max length).\n- `NUMERIC(10,2)` — exact decimals for money (never use float for money).\n- `BOOLEAN` — true/false.\n- `DATE`, `TIMESTAMP` — dates and times (store in UTC).\n- `JSON` / `JSONB` (PostgreSQL) — semi-structured data.',
      },
      {
        heading: 'Constraints = rules the database enforces',
        body: '- `PRIMARY KEY` — unique identifier of each row.\n- `NOT NULL` — the value is required.\n- `UNIQUE` — no two rows may share the value (e.g. email).\n- `DEFAULT` — value used when none is given.\n- `CHECK (age >= 0)` — custom rule.\n- `FOREIGN KEY` — must match a row in another table.',
      },
      {
        heading: 'NULL is not 0 and not ""',
        body: '`NULL` means "unknown / missing". It is different from `0` or an empty string, and comparisons with it behave specially: use `IS NULL`, not `= NULL`. In SQLAlchemy, a column typed `Mapped[str | None]` becomes nullable.',
      },
    ],
    examples: [
      {
        id: 'create-table-students',
        title: 'Create a table, insert rows, select columns',
        language: 'python',
        filename: 'tables.py',
        code: `import sqlite3

conn = sqlite3.connect(":memory:")  # a throw-away database in RAM
cur = conn.cursor()

cur.execute("""
CREATE TABLE students (
    id    INTEGER PRIMARY KEY,
    name  TEXT NOT NULL,
    email TEXT UNIQUE,
    age   INTEGER
)
""")

cur.executemany(
    "INSERT INTO students (name, email, age) VALUES (?, ?, ?)",
    [("Asha", "asha@uni.edu", 20), ("Ben", "ben@uni.edu", 22), ("Chen", "chen@uni.edu", 19)],
)
conn.commit()

for row in cur.execute("SELECT id, name, email, age FROM students WHERE age >= 20"):
    print(row)`,
        lineByLine: [
          { lines: '4', text: 'A *cursor* is the object you send SQL statements through.' },
          { lines: '6-13', text: 'Four columns. `id` is the primary key, `name` is required, `email` must be unique, `age` is optional.' },
          { lines: '15-18', text: '`?` placeholders let the driver insert the values safely (this prevents SQL injection). We did not pass `id` — SQLite generates it.' },
          { lines: '21', text: 'Pick four columns, keep only rows where age ≥ 20. Each row comes back as a Python tuple.' },
        ],
        run: 'python tables.py',
        output: `(1, 'Asha', 'asha@uni.edu', 20)
(2, 'Ben', 'ben@uni.edu', 22)`,
        runnable: true,
        packages: ['sqlite3'],
      },
    ],
    commonMistakes: [
      {
        mistake: 'Building SQL with f-strings: `f"SELECT * FROM users WHERE name = \'{name}\'"`.',
        why: 'A user can send `\' OR 1=1 --` and change the meaning of your query (SQL injection).',
        fix: 'Always use parameters (`?` / `:name`) or an ORM, which does this for you.',
      },
      {
        mistake: 'Storing money as FLOAT.',
        why: 'Floating-point numbers cannot represent 0.1 exactly, so totals drift by cents.',
        fix: 'Use `NUMERIC(10, 2)` (SQLAlchemy `Numeric`) or store integer cents.',
      },
    ],
    bestPractices: [
      'Make columns `NOT NULL` unless "missing" is a real, meaningful state.',
      'Add `UNIQUE` to natural identifiers like email or username.',
      'Store timestamps in UTC.',
    ],
    realWorld:
      'A `products` table in a shop has `id`, `sku` (UNIQUE), `name` (NOT NULL), `price_cents` (INTEGER, CHECK ≥ 0), `in_stock` (BOOLEAN DEFAULT true) and `created_at` (TIMESTAMP DEFAULT now()).',
    quiz: [
      {
        question: 'In a `students` table, what is one row?',
        options: ['All the names', 'One student', 'The column types', 'The table name'],
        answer: 1,
        explanation: 'Each row is one record — one student with all their column values.',
      },
      {
        question: 'Which constraint prevents two users from registering the same email?',
        options: ['NOT NULL', 'DEFAULT', 'UNIQUE', 'CHECK'],
        answer: 2,
        explanation: 'UNIQUE rejects any insert/update that would duplicate an existing value in that column.',
      },
      {
        question: 'Why use `?` placeholders instead of f-strings in SQL?',
        options: ['They are shorter', 'They prevent SQL injection', 'They make queries async', 'SQLite requires them'],
        answer: 1,
        explanation: 'Parameters are sent separately from the SQL text, so user input can never change the query structure.',
      },
    ],
  },
  {
    id: 'primary-keys',
    moduleId: 'm09',
    groupId: 'm09-fundamentals',
    title: 'Primary Keys',
    summary: 'A primary key is the column (or columns) that uniquely identifies each row — the "id" your API puts in URLs.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 12,
    prerequisites: ['tables-rows-columns'],
    related: ['foreign-keys', 'path-parameters', 'crud-operations'],
    keywords: ['primary key', 'id', 'autoincrement', 'UUID', 'surrogate key', 'natural key'],
    learningObjectives: [
      'Explain what a primary key guarantees',
      'Compare auto-increment integers and UUIDs',
      'Connect primary keys to path parameters like /items/{item_id}',
    ],
    what:
      'A **primary key (PK)** is a column whose value is **unique** and **never NULL** for every row — so it identifies exactly one row. Usually it is an `id` column that the database fills in automatically (1, 2, 3…). It can also be a UUID or a combination of columns (a *composite key*).',
    why:
      'Names, emails and titles can repeat or change. You need one value that always points to exactly one row, forever. That value is what other tables store to refer to the row (foreign keys) and what your API exposes in URLs: `GET /users/42`.',
    how:
      '1. You declare `id INTEGER PRIMARY KEY` (SQL) or `id: Mapped[int] = mapped_column(primary_key=True)` (SQLAlchemy).\n2. On `INSERT` without an id, the database generates the next value.\n3. The database automatically builds an **index** on the PK, so `WHERE id = 42` is very fast.\n4. Any insert that would duplicate an existing PK is rejected with an integrity error.',
    when:
      'Every table should have a primary key. Use an auto-increment integer by default; use a UUID when ids are generated outside the database, must not be guessable, or must be unique across many databases.',
    whenNot:
      'Avoid "natural" primary keys such as email or username: they can change, and changing a PK means changing every reference to it. Keep them as `UNIQUE` columns instead.',
    where:
      'Every REST endpoint with a path id — `/orders/{order_id}` — looks a row up by primary key, typically with `session.get(Order, order_id)`.',
    analogy:
      'A primary key is like a passport number: two people can share a name, but never a passport number, and it does not change when you move house.',
    explanation: [
      {
        heading: 'Integer vs UUID ids',
        body: '- **Auto-increment integer** — small, fast, easy to read. But sequential: `/invoices/1001` hints that `/invoices/1000` exists (always check permissions!).\n- **UUID** (`550e8400-e29b-41d4-a716-446655440000`) — random and globally unique, can be created in Python before inserting. Larger and less friendly in URLs.\n\nIn SQLAlchemy: `id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)`.',
      },
      {
        heading: 'Composite primary keys',
        body: 'Sometimes a pair of columns identifies a row: in an `enrollments` table, `(student_id, course_id)` is unique. You will see this in many-to-many association tables.',
      },
      {
        heading: 'Security note',
        body: 'Knowing an id is not permission to see the row. Always check that the current user may access `/orders/1001` — guessing ids is a classic attack called **IDOR** (Insecure Direct Object Reference).',
      },
    ],
    examples: [
      {
        id: 'primary-key-demo',
        title: 'Generated ids and rejected duplicates',
        language: 'python',
        filename: 'pk.py',
        code: `import sqlite3

conn = sqlite3.connect(":memory:")
conn.execute("CREATE TABLE users (id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL)")

cur = conn.execute("INSERT INTO users (email) VALUES ('a@x.com')")
print("new id:", cur.lastrowid)
cur = conn.execute("INSERT INTO users (email) VALUES ('b@x.com')")
print("new id:", cur.lastrowid)

try:
    conn.execute("INSERT INTO users (id, email) VALUES (1, 'c@x.com')")
except sqlite3.IntegrityError as e:
    print("IntegrityError:", e)

try:
    conn.execute("INSERT INTO users (email) VALUES ('a@x.com')")
except sqlite3.IntegrityError as e:
    print("IntegrityError:", e)

print(conn.execute("SELECT * FROM users WHERE id = 2").fetchone())`,
        lineByLine: [
          { lines: '4', text: '`id` is the primary key; `email` is unique and required (a natural key kept as UNIQUE, not as PK).' },
          { lines: '6-9', text: 'We insert without an id; `lastrowid` shows the id SQLite generated: 1, then 2.' },
          { lines: '11-14', text: 'Forcing id 1 again breaks the primary-key rule → IntegrityError.' },
          { lines: '16-19', text: 'A duplicate email breaks the UNIQUE rule → IntegrityError.' },
          { lines: '21', text: 'Looking a row up by primary key — the most common query in any API.' },
        ],
        run: 'python pk.py',
        output: `new id: 1
new id: 2
IntegrityError: UNIQUE constraint failed: users.id
IntegrityError: UNIQUE constraint failed: users.email
(2, 'b@x.com')`,
        runnable: true,
        packages: ['sqlite3'],
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using email as the primary key.',
        why: 'Users change emails; every foreign key pointing to the old email must then change too.',
        fix: 'Use a surrogate `id` PK and make email `UNIQUE`.',
      },
      {
        mistake: 'Letting the client choose ids on create (`POST /users` with `"id": 5`).',
        why: 'Clients can collide with or overwrite other rows.',
        fix: 'Let the database (or server code) generate ids; do not accept `id` in the create schema.',
      },
    ],
    bestPractices: [
      'One surrogate primary key per table (`id`).',
      'Never reuse or change primary key values.',
      'Check authorization on every lookup by id.',
    ],
    realWorld:
      'Stripe uses prefixed random ids such as `cus_...` and `ch_...` — unique, unguessable and self-describing — while many internal tools happily use auto-increment integers.',
    quiz: [
      {
        question: 'Which two properties must a primary key have?',
        options: ['Unique and NOT NULL', 'Text and indexed', 'Auto-increment and short', 'Sorted and public'],
        answer: 0,
        explanation: 'A PK must identify exactly one row, so it must be unique and always present.',
      },
      {
        question: 'Why is email a poor primary key?',
        options: ['Emails are too long', 'Emails can change', 'Emails cannot be indexed', 'Emails are not strings'],
        answer: 1,
        explanation: 'Primary keys should never change because other tables store them as references.',
      },
      {
        question: 'An API exposes /invoices/1001. What must the server still check?',
        options: ['Nothing — the id is valid', 'That the current user may see invoice 1001', 'That 1001 is a UUID', 'That the id is even'],
        answer: 1,
        explanation: 'Sequential ids are guessable; authorization must be checked on every access (IDOR prevention).',
      },
    ],
  },
  {
    id: 'foreign-keys',
    moduleId: 'm09',
    groupId: 'm09-fundamentals',
    title: 'Foreign Keys and Relationships',
    summary: 'A foreign key is a column that stores another table\'s primary key, linking the rows and letting the database protect the link.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 18,
    prerequisites: ['primary-keys'],
    related: ['database-relationships', 'one-to-many-relationships', 'many-to-many-relationships'],
    keywords: ['foreign key', 'FK', 'REFERENCES', 'JOIN', 'referential integrity', 'ON DELETE CASCADE', 'relationship'],
    learningObjectives: [
      'Explain what a foreign key is and what referential integrity means',
      'Recognise one-to-one, one-to-many and many-to-many relationships',
      'Choose an ON DELETE behaviour',
    ],
    what:
      'A **foreign key (FK)** is a column in one table that holds the **primary key of a row in another table**. `books.author_id = 1` means "this book belongs to author 1". The database can enforce that the referenced row really exists — this guarantee is called **referential integrity**. Linked tables form **relationships**.',
    why:
      'Without foreign keys you could create a book for author 99 who does not exist, or delete an author and leave "orphan" books pointing nowhere. Foreign keys make the database reject such broken data, no matter which program (or bug) tries to write it.',
    how:
      '1. Declare the column: `author_id INTEGER NOT NULL REFERENCES authors(id)` (SQLAlchemy: `mapped_column(ForeignKey("authors.id"))`).\n2. On insert/update the database checks that `authors.id` contains that value; if not → error.\n3. On delete of an author, the `ON DELETE` rule decides: reject (default), `CASCADE` (delete the books too) or `SET NULL`.\n4. Queries combine the tables with `JOIN ... ON books.author_id = authors.id`.',
    when:
      'Any time one row "belongs to" or "refers to" another: order → customer, comment → post, profile → user.',
    whenNot:
      'Across different databases or microservices you cannot use a real foreign key; you store the id and validate it in code instead.',
    where:
      'In every relational schema. In SQLAlchemy you pair `ForeignKey(...)` (the database rule) with `relationship()` (the Python convenience to navigate `book.author`).',
    analogy:
      'A library loan slip says "book #17 → member #42". The librarian refuses to write a slip for member #99 if no such member card exists.',
    explanation: [
      {
        heading: 'The three relationship shapes',
        body: '- **One-to-one** — a user has one profile. FK on `profiles.user_id` plus `UNIQUE`.\n- **One-to-many** — an author has many books. FK on the "many" side: `books.author_id`.\n- **Many-to-many** — students take many courses, courses have many students. Needs a third **association table** `enrollments(student_id, course_id)` with two FKs.\n\nThe ORM versions are covered in the Relationships group.',
      },
      {
        heading: 'ON DELETE options',
        body: '- **RESTRICT / NO ACTION** (default) — refuse to delete the parent while children exist.\n- **CASCADE** — delete children automatically (comments of a deleted post).\n- **SET NULL** — keep children but clear the link (orders of a deleted salesperson).',
      },
      {
        heading: 'SQLite gotcha',
        body: 'SQLite ignores foreign keys unless you run `PRAGMA foreign_keys = ON` on each connection. PostgreSQL and MySQL (InnoDB) always enforce them.',
      },
      {
        heading: 'Index your foreign keys',
        body: 'PostgreSQL indexes primary keys automatically but **not** foreign keys. Add `index=True` on FK columns you filter or join on often (`WHERE author_id = 1`).',
      },
    ],
    examples: [
      {
        id: 'foreign-key-demo',
        title: 'Authors, books and a rejected orphan',
        language: 'python',
        filename: 'fk.py',
        code: `import sqlite3

conn = sqlite3.connect(":memory:")
conn.execute("PRAGMA foreign_keys = ON")  # SQLite needs this switched on

conn.execute("CREATE TABLE authors (id INTEGER PRIMARY KEY, name TEXT NOT NULL)")
conn.execute("""
CREATE TABLE books (
    id        INTEGER PRIMARY KEY,
    title     TEXT NOT NULL,
    author_id INTEGER NOT NULL REFERENCES authors(id)
)
""")

conn.execute("INSERT INTO authors (id, name) VALUES (1, 'Ada')")
conn.execute("INSERT INTO books (title, author_id) VALUES ('Engines', 1)")
conn.execute("INSERT INTO books (title, author_id) VALUES ('Notes', 1)")

try:
    conn.execute("INSERT INTO books (title, author_id) VALUES ('Ghost', 99)")
except sqlite3.IntegrityError as e:
    print("IntegrityError:", e)

rows = conn.execute("""
SELECT books.title, authors.name
FROM books JOIN authors ON books.author_id = authors.id
""").fetchall()
print(rows)`,
        lineByLine: [
          { lines: '4', text: 'Turn on FK enforcement (SQLite only; other databases always enforce).' },
          { lines: '7-13', text: '`author_id ... REFERENCES authors(id)` is the foreign key: each book must point to an existing author.' },
          { lines: '15-17', text: 'One author with two books — a one-to-many relationship.' },
          { lines: '19-22', text: 'Author 99 does not exist, so the database refuses the insert.' },
          { lines: '24-27', text: 'JOIN follows the foreign key to show each book with its author\'s name.' },
        ],
        run: 'python fk.py',
        output: `IntegrityError: FOREIGN KEY constraint failed
[('Engines', 'Ada'), ('Notes', 'Ada')]`,
        runnable: true,
        packages: ['sqlite3'],
      },
    ],
    commonMistakes: [
      {
        mistake: 'Forgetting `PRAGMA foreign_keys = ON` in SQLite and assuming FKs are enforced.',
        why: 'SQLite silently accepts orphan rows; the bug appears only when you move to PostgreSQL.',
        fix: 'Enable the pragma (SQLAlchemy: a `connect` event listener) or test against PostgreSQL.',
      },
      {
        mistake: 'Putting the FK on the wrong side of a one-to-many.',
        why: 'An `authors.book_id` column can only hold one book per author.',
        fix: 'The foreign key always lives on the "many" side (`books.author_id`).',
      },
    ],
    bestPractices: [
      'Always declare real foreign keys — let the database guard integrity.',
      'Choose ON DELETE behaviour deliberately for each relationship.',
      'Index FK columns used in filters and joins.',
    ],
    realWorld:
      'A blog: `posts.author_id → users.id` (RESTRICT — do not delete authors with posts), `comments.post_id → posts.id` (CASCADE — deleting a post removes its comments).',
    quiz: [
      {
        question: 'Where does the foreign key go in "one author has many books"?',
        options: ['authors.book_id', 'books.author_id', 'A third table', 'Both tables'],
        answer: 1,
        explanation: 'The "many" side stores the id of its "one" parent.',
      },
      {
        question: 'What does ON DELETE CASCADE do?',
        options: ['Refuses to delete the parent', 'Deletes children together with the parent', 'Sets children\'s FK to NULL', 'Copies the parent'],
        answer: 1,
        explanation: 'CASCADE propagates the delete to rows that reference the deleted row.',
      },
      {
        question: 'How do you model students ↔ courses (many-to-many)?',
        options: ['FK in students', 'FK in courses', 'An association table with two FKs', 'A JSON column'],
        answer: 2,
        explanation: 'A link table (e.g. enrollments) stores one row per (student, course) pair.',
      },
    ],
  },
];
