import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: 'database-relationships',
    moduleId: 'm09',
    groupId: 'm09-relationships',
    title: 'ORM Relationships, One-to-One and the N+1 Problem',
    summary: 'relationship() + back_populates let you navigate linked rows as Python attributes; learn one-to-one, loading strategies and how selectinload fixes N+1 queries.',
    kind: 'concept',
    difficulty: 'intermediate',
    estimatedMinutes: 28,
    prerequisites: ['foreign-keys', 'sqlalchemy-models', 'database-sessions'],
    related: ['one-to-many-relationships', 'many-to-many-relationships', 'crud-operations', 'async-database'],
    keywords: ['relationship', 'back_populates', 'one-to-one', 'uselist', 'lazy loading', 'N+1', 'selectinload', 'joinedload', 'eager loading'],
    learningObjectives: [
      'Explain the difference between ForeignKey (database) and relationship() (Python)',
      'Use back_populates to keep both sides in sync',
      'Model a one-to-one relationship',
      'Detect the N+1 query problem and fix it with selectinload / joinedload',
    ],
    what:
      'A **relationship** in SQLAlchemy is a Python attribute that follows a foreign key for you. With `author_id = mapped_column(ForeignKey("authors.id"))` the *database* knows the link; with `author: Mapped["Author"] = relationship(back_populates="books")` *your Python code* can write `book.author.name` or `author.books.append(...)`. `back_populates` names the attribute on the other class so both sides stay in sync.',
    why:
      'Without relationships you would write a second query by hand every time you need related data and manage foreign key ids manually. Relationships make code read like the domain ("the author\'s books"), set foreign keys automatically, and cascade operations (saving an author also saves new books). But they also hide queries — which is why you must understand **loading strategies** and the **N+1 problem**.',
    how:
      '1. Put the `ForeignKey` column on the child table (the "many" side).\n2. Add `relationship()` on one or both classes; the **type hint** decides the shape: `Mapped[list["Book"]]` = collection, `Mapped["Author"]` = single object.\n3. Pair both sides with `back_populates="<attribute on the other class>"`.\n4. When you access `author.books` the first time, SQLAlchemy runs a SELECT (**lazy loading**, the default).\n5. To load related rows up front, add a loader option to your query: `select(Author).options(selectinload(Author.books))`.',
    when:
      'Whenever models are linked and your code navigates from one to the other. Use eager loading (selectinload/joinedload) whenever you will touch the relationship for **many** parent objects — for example when an endpoint returns a list with nested children.',
    whenNot:
      'Do not add relationships you never use, and do not eager-load huge collections you do not need (e.g. all 50 000 orders of a customer just to show their name).',
    where:
      'Any endpoint that returns nested JSON (`author` with `books`, `order` with `items`), and most business logic (`order.customer.email`).',
    analogy:
      'The foreign key is the street address written on an envelope; the relationship is the GPS that drives you there when you tap the address. Lazy loading = driving to each house separately; selectinload = one delivery run that visits all houses at once.',
    explanation: [
      {
        heading: 'ForeignKey vs relationship()',
        body: '- `ForeignKey("authors.id")` → a **database** rule and a real column.\n- `relationship()` → a **Python-only** convenience; it creates no column.\n\nYou almost always need the ForeignKey; the relationship is optional but very handy.',
      },
      {
        heading: 'One-to-one',
        body: 'A one-to-one is a one-to-many where the "many" side can have at most one row:\n- Put the FK on the dependent table **with `unique=True`** (`profiles.user_id`).\n- Use a **scalar** type hint on the parent: `profile: Mapped["Profile | None"] = relationship(back_populates="user")` — not a list.\n\nTypical examples: user ↔ profile, order ↔ invoice, employee ↔ desk. (Older code wrote `uselist=False`; the scalar type hint now does that for you.)',
      },
      {
        heading: 'The N+1 query problem',
        body: 'You load **1** query of N authors, then loop and touch `author.books` — each access lazily runs **one more** query. Total: N+1 queries. With 100 authors that is 101 round-trips; it looks fine in development with 3 rows and becomes very slow in production.\n\nFixes (loader options):\n- `selectinload(Author.books)` — 1 query for authors + 1 query `WHERE author_id IN (...)` for all their books. **Best default for collections.**\n- `joinedload(Book.author)` — a single query with a JOIN. **Good for many-to-one / one-to-one** (each row has one parent).\n- `raiseload("*")` — make any accidental lazy load raise an error (great for catching N+1 in tests).',
      },
      {
        heading: 'Lazy loading and async',
        body: 'With `AsyncSession` implicit lazy loading is **not allowed** (it would need hidden I/O) — accessing an unloaded relationship raises `MissingGreenlet`. In async code always eager-load with `selectinload`, or declare `lazy="selectin"` on the relationship, or use `AsyncAttrs` + `await obj.awaitable_attrs.books`.',
      },
      {
        heading: 'Cascades',
        body: '`relationship(cascade="all, delete-orphan")` on the parent means: adding the parent adds its children, deleting the parent deletes its children, and removing a child from the collection deletes it. Use it for children that cannot exist alone (order items, comments).',
      },
    ],
    examples: [
      {
        id: 'one-to-one-profile',
        title: 'One-to-one: User ↔ Profile',
        language: 'python',
        filename: 'one_to_one.py',
        code: `from sqlalchemy import ForeignKey, String, create_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, relationship


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    username: Mapped[str] = mapped_column(String(50))
    # scalar (not list) annotation => one-to-one
    profile: Mapped["Profile | None"] = relationship(back_populates="user")


class Profile(Base):
    __tablename__ = "profiles"
    id: Mapped[int] = mapped_column(primary_key=True)
    bio: Mapped[str] = mapped_column(String(300))
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True)
    user: Mapped["User"] = relationship(back_populates="profile")


engine = create_engine("sqlite://")
Base.metadata.create_all(engine)

with Session(engine) as s:
    u = User(username="asha", profile=Profile(bio="Backend learner"))
    s.add(u)
    s.commit()
    print(u.profile.bio, "| owner:", u.profile.user.username)`,
        lineByLine: [
          { lines: '14', text: 'A scalar type (`Profile | None`) instead of `list[Profile]` makes this side one-to-one. `back_populates="user"` names the attribute on Profile.' },
          { lines: '21', text: 'The foreign key lives on `profiles`; `unique=True` guarantees at most one profile per user in the database.' },
          { lines: '22', text: 'The reverse side: each profile has one user.' },
          { lines: '29', text: 'Passing `profile=Profile(...)` sets `profile.user_id` automatically when saved.' },
          { lines: '32', text: 'Navigate both directions as normal attributes.' },
        ],
        run: 'python one_to_one.py',
        output: 'Backend learner | owner: asha',
        outputNote: 'Real output (SQLAlchemy 2.1).',
      },
      {
        id: 'n-plus-one-selectinload',
        title: 'Counting queries: lazy loading (N+1) vs selectinload',
        language: 'python',
        filename: 'nplus1.py',
        code: `from sqlalchemy import ForeignKey, String, create_engine, event, select
from sqlalchemy.orm import (DeclarativeBase, Mapped, Session, mapped_column,
                            relationship, selectinload)


class Base(DeclarativeBase):
    pass


class Author(Base):
    __tablename__ = "authors"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(50))
    books: Mapped[list["Book"]] = relationship(back_populates="author")


class Book(Base):
    __tablename__ = "books"
    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(100))
    author_id: Mapped[int] = mapped_column(ForeignKey("authors.id"))
    author: Mapped[Author] = relationship(back_populates="books")


engine = create_engine("sqlite://")
Base.metadata.create_all(engine)

queries = 0


@event.listens_for(engine, "before_cursor_execute")
def count(*args):
    global queries
    queries += 1


with Session(engine) as s:
    s.add_all([Author(name=f"A{i}", books=[Book(title=f"B{i}")]) for i in range(5)])
    s.commit()

with Session(engine) as s:
    queries = 0
    for a in s.scalars(select(Author)):  # 1 query for authors...
        _ = [b.title for b in a.books]  # ...+1 query PER author (lazy load)
    print("lazy loading:", queries, "queries")

with Session(engine) as s:
    queries = 0
    stmt = select(Author).options(selectinload(Author.books))
    for a in s.scalars(stmt):
        _ = [b.title for b in a.books]
    print("selectinload:", queries, "queries")`,
        lineByLine: [
          { lines: '31-34', text: 'An engine event that runs before every SQL statement — a simple query counter.' },
          { lines: '37-39', text: 'Five authors with one book each.' },
          { lines: '41-45', text: 'Lazy loading: 1 SELECT for authors + 1 SELECT per author when `a.books` is touched = 6.' },
          { lines: '47-52', text: '`selectinload` loads all books for all authors in one extra query: `... WHERE books.author_id IN (1,2,3,4,5)` = 2 queries total, no matter how many authors.' },
        ],
        run: 'python nplus1.py',
        output: `lazy loading: 6 queries
selectinload: 2 queries`,
        outputNote: 'Real output (SQLAlchemy 2.1). With 1 000 authors the lazy version would run 1 001 queries; selectinload still runs 2.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Returning a list of parents with nested children (via response_model) without eager loading.',
        why: 'Serialisation touches every `parent.children` → N+1 queries, slow endpoints.',
        fix: 'Add `.options(selectinload(Parent.children))` to the query.',
      },
      {
        mistake: 'Mismatched `back_populates` names.',
        why: 'SQLAlchemy raises a configuration error, or the two sides get out of sync.',
        fix: 'Each side\'s `back_populates` must equal the attribute name on the *other* class.',
      },
      {
        mistake: 'Forgetting `unique=True` on the FK of a one-to-one.',
        why: 'The database still allows two profiles per user; the ORM then complains about multiple rows.',
        fix: 'Add `unique=True` to the foreign key column.',
      },
    ],
    bestPractices: [
      'Always declare both sides with `back_populates` (explicit beats `backref`).',
      'Use `selectinload` for collections and `joinedload` for single parents.',
      'Log or count SQL in tests to catch N+1 regressions; consider `raiseload`.',
      'In async code, eager-load every relationship you will touch.',
    ],
    realWorld:
      'An e-commerce `GET /orders` endpoint returned 50 orders with items and customer. It ran 101 queries until a developer added `selectinload(Order.items)` and `joinedload(Order.customer)`; response time dropped from 900 ms to 40 ms.',
    legacyNote:
      'Older code uses `backref="author"` (creates the other side implicitly) and `uselist=False` for one-to-one. Modern style: explicit `back_populates` on both sides and a scalar `Mapped[...]` type for one-to-one.',
    quiz: [
      {
        question: 'Does `relationship()` create a column in the database?',
        options: ['Yes, always', 'No — the ForeignKey column does; relationship is Python-only', 'Only on PostgreSQL', 'Only with back_populates'],
        answer: 1,
        explanation: 'relationship() is an ORM convenience built on top of an existing foreign key.',
      },
      {
        question: 'You load 200 posts and access post.comments for each. How many queries with default lazy loading?',
        options: ['1', '2', '201', '400'],
        answer: 2,
        explanation: '1 for the posts + 1 per post for comments = N+1 = 201.',
      },
      {
        question: 'Which loader option is the usual fix for a collection (one-to-many)?',
        options: ['lazyload', 'selectinload', 'noload', 'defer'],
        answer: 1,
        explanation: 'selectinload fetches all children with one extra `IN (...)` query.',
      },
      {
        question: 'How do you mark a relationship side as one-to-one in 2.0 style?',
        options: ['Use a list type hint', 'Use a scalar type hint like Mapped["Profile | None"]', 'Set lazy="one"', 'Add primary_key=True'],
        answer: 1,
        explanation: 'A non-list annotation tells SQLAlchemy to hold a single object.',
      },
    ],
  },
  {
    id: 'one-to-many-relationships',
    moduleId: 'm09',
    groupId: 'm09-relationships',
    title: 'One-to-Many Relationships',
    summary: 'One parent, many children: a foreign key on the child, a list on the parent, and cascades that keep them consistent — plus nested JSON responses.',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 22,
    prerequisites: ['database-relationships'],
    related: ['many-to-many-relationships', 'pydantic-nested-models', 'fastapi-crud-api'],
    keywords: ['one-to-many', 'many-to-one', 'parent child', 'cascade', 'delete-orphan', 'nested response', 'list relationship'],
    learningObjectives: [
      'Model one-to-many with ForeignKey + relationship on both sides',
      'Use cascade="all, delete-orphan" for owned children',
      'Return nested JSON (author with books) from FastAPI efficiently',
    ],
    what:
      'In a **one-to-many** relationship one parent row has many child rows, and each child has exactly one parent: an author has many books, a user has many orders, an order has many items. Seen from the child, the same link is **many-to-one** (`book.author`).',
    why:
      'This is by far the most common relationship in real schemas. Modelling it properly gives you `author.books` and `book.author` attributes, automatic foreign-key handling and safe cleanup when a parent is deleted.',
    how:
      '1. Child table: `author_id: Mapped[int] = mapped_column(ForeignKey("authors.id"))`.\n2. Child side: `author: Mapped["Author"] = relationship(back_populates="books")`.\n3. Parent side: `books: Mapped[list["Book"]] = relationship(back_populates="author")`.\n4. Appending to `author.books` sets `book.author` (and the FK) automatically.\n5. Optional `cascade="all, delete-orphan"` on the parent: children are saved and deleted with it.',
    when:
      'Whenever a child cannot belong to more than one parent: orders → items, posts → comments, users → API keys, models → model versions.',
    whenNot:
      'If a child can belong to several parents (a book with several authors, a student in many courses) you need many-to-many instead.',
    where:
      'Everywhere: blog posts & comments, e-commerce orders & line items, ML experiments & runs.',
    analogy:
      'A mother and her children: each child has exactly one (biological) mother, a mother can have many children. The child\'s birth certificate (foreign key) names the mother.',
    explanation: [
      {
        heading: 'Choosing cascade behaviour',
        body: '- Owned children (order items, comments): `cascade="all, delete-orphan"` on the parent relationship, and optionally `ForeignKey(..., ondelete="CASCADE")` so the database also cascades.\n- Independent children (orders of a customer — you must keep them for accounting): no delete cascade; forbid deleting the parent or use soft delete.',
      },
      {
        heading: 'Nested responses',
        body: 'A response schema can contain a list of child schemas (`books: list[BookRead]`). With `from_attributes=True`, Pydantic reads `author.books` directly. Load the children with `selectinload` in the query so serialising does not trigger N+1 queries — and so it also works with async sessions.',
      },
    ],
    examples: [
      {
        id: 'one-to-many-cascade',
        title: 'Authors and books with cascade delete',
        language: 'python',
        filename: 'one_to_many.py',
        code: `from sqlalchemy import ForeignKey, String, create_engine, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, relationship


class Base(DeclarativeBase):
    pass


class Author(Base):
    __tablename__ = "authors"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    # one author -> many books
    books: Mapped[list["Book"]] = relationship(
        back_populates="author", cascade="all, delete-orphan"
    )


class Book(Base):
    __tablename__ = "books"
    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(200))
    author_id: Mapped[int] = mapped_column(ForeignKey("authors.id"))
    # many books -> one author
    author: Mapped["Author"] = relationship(back_populates="books")


engine = create_engine("sqlite://")
Base.metadata.create_all(engine)

with Session(engine) as s:
    ada = Author(name="Ada")
    ada.books.append(Book(title="Engines"))
    ada.books.append(Book(title="Notes"))
    s.add(ada)  # books are saved too (cascade)
    s.commit()

    book = s.scalars(select(Book).where(Book.title == "Notes")).one()
    print("book.author_id =", book.author_id)
    print("book.author.name =", book.author.name)
    print("ada.books =", [b.title for b in ada.books])

    s.delete(ada)  # delete-orphan cascade removes her books
    s.commit()
    print("books left:", s.scalars(select(Book)).all())`,
        lineByLine: [
          { lines: '14-16', text: 'Parent side: a list of books. The cascade means books follow the author on save and delete.' },
          { lines: '23', text: 'The foreign key column on the child — the real database link.' },
          { lines: '25', text: 'Child side: a single author. `back_populates` connects it to `Author.books`.' },
          { lines: '32-35', text: 'Append books to the Python list; adding only the author saves all three rows.' },
          { lines: '38-41', text: '`author_id` was filled automatically; we navigate in both directions.' },
          { lines: '43-45', text: 'Deleting the author deletes the books too (delete-orphan cascade).' },
        ],
        run: 'python one_to_many.py',
        output: `book.author_id = 1
book.author.name = Ada
ada.books = ['Engines', 'Notes']
books left: []`,
        outputNote: 'Real output (SQLAlchemy 2.1).',
      },
      {
        id: 'one-to-many-nested-api',
        title: 'FastAPI endpoint returning an author with nested books',
        language: 'python',
        filename: 'rel_api.py',
        code: `from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException
from fastapi.testclient import TestClient
from pydantic import BaseModel, ConfigDict
from sqlalchemy import ForeignKey, String, create_engine, select
from sqlalchemy.orm import (DeclarativeBase, Mapped, Session, mapped_column,
                            relationship, selectinload, sessionmaker)
from sqlalchemy.pool import StaticPool

engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
SessionLocal = sessionmaker(bind=engine)


class Base(DeclarativeBase):
    pass


class Author(Base):
    __tablename__ = "authors"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    books: Mapped[list["Book"]] = relationship(back_populates="author")


class Book(Base):
    __tablename__ = "books"
    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(200))
    author_id: Mapped[int] = mapped_column(ForeignKey("authors.id"), index=True)
    author: Mapped[Author] = relationship(back_populates="books")


class BookRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str


class AuthorWithBooks(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    books: list[BookRead]  # nested list built from author.books


def get_db():
    with SessionLocal() as db:
        yield db


DB = Annotated[Session, Depends(get_db)]
app = FastAPI()


@app.get("/authors/{author_id}", response_model=AuthorWithBooks)
def read_author(author_id: int, db: DB):
    stmt = select(Author).where(Author.id == author_id).options(selectinload(Author.books))
    author = db.scalars(stmt).first()
    if author is None:
        raise HTTPException(404, "Author not found")
    return author


Base.metadata.create_all(engine)
with SessionLocal.begin() as db:
    db.add(Author(name="Ada", books=[Book(title="Engines"), Book(title="Notes")]))

print(TestClient(app).get("/authors/1").json())`,
        lineByLine: [
          { lines: '11', text: 'In-memory SQLite shared across threads (StaticPool) — handy for self-contained demos and tests.' },
          { lines: '30', text: '`index=True` on the foreign key: lookups by author are fast.' },
          { lines: '34-44', text: 'Response schemas: `AuthorWithBooks.books` is a list of `BookRead`, filled from `author.books`.' },
          { lines: '57-63', text: 'Load the author and, in the same request, all their books with one extra query (`selectinload`).' },
          { lines: '66-68', text: 'Create tables and seed one author with two books in a single transaction.' },
        ],
        executionSteps: [
          'GET /authors/1 arrives; FastAPI validates `author_id` as int and injects a session.',
          'The query loads the author (1 SELECT) and their books (1 SELECT ... WHERE author_id IN (1)).',
          'The ORM object is returned; FastAPI converts it with `AuthorWithBooks`, reading `author.books` (already loaded, no extra query).',
          'JSON with the nested list is sent back with status 200.',
        ],
        run: 'python rel_api.py',
        output: "{'id': 1, 'name': 'Ada', 'books': [{'id': 1, 'title': 'Engines'}, {'id': 2, 'title': 'Notes'}]}",
        outputNote: 'Real output (FastAPI 0.165 TestClient, SQLAlchemy 2.1).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Putting a list-typed column on the parent (`book_ids`) instead of a FK on the child.',
        why: 'Relational databases do not store lists in a column; you lose integrity and joins.',
        fix: 'FK on the child, collection relationship on the parent.',
      },
      {
        mistake: 'Using `delete-orphan` cascade on data you must keep (e.g. customer → invoices).',
        why: 'Deleting a customer silently destroys financial records.',
        fix: 'Use cascades only for truly owned children; otherwise restrict deletes or soft-delete.',
      },
      {
        mistake: 'Nested response schemas causing circular recursion (Author → books → author → books…).',
        why: 'Schemas that include each other infinitely cannot be serialised.',
        fix: 'Use separate "summary" schemas (BookRead without author) for nesting.',
      },
    ],
    bestPractices: [
      'Index foreign keys.',
      'Decide cascade behaviour per relationship explicitly.',
      'Keep nested response schemas one level deep unless you really need more.',
      'Eager-load collections used in responses.',
    ],
    realWorld:
      'An invoicing API returns `GET /invoices/{id}` with its `lines` nested. `Invoice.lines` uses `cascade="all, delete-orphan"` because a line never exists without its invoice, while `Invoice.customer` is many-to-one with no cascade.',
    quiz: [
      {
        question: 'In "order has many items", which table has the foreign key?',
        options: ['orders', 'items', 'both', 'a third table'],
        answer: 1,
        explanation: 'Each item stores its order_id.',
      },
      {
        question: 'What does `cascade="all, delete-orphan"` add?',
        options: ['Faster queries', 'Children are saved/deleted with the parent and removed when detached from it', 'A database index', 'Async support'],
        answer: 1,
        explanation: 'Children follow the parent\'s lifecycle and orphans are deleted.',
      },
      {
        question: 'Why use selectinload in the nested endpoint?',
        options: ['It is required by Pydantic', 'To load books up front and avoid lazy queries during serialisation', 'To sort books', 'To enforce foreign keys'],
        answer: 1,
        explanation: 'Eager loading avoids N+1 queries and also works in async contexts.',
      },
    ],
  },
  {
    id: 'many-to-many-relationships',
    moduleId: 'm09',
    groupId: 'm09-relationships',
    title: 'Many-to-Many Relationships (Association Tables)',
    summary: 'When both sides can have many of each other, link them through an association table with two foreign keys and relationship(secondary=...).',
    kind: 'pattern',
    difficulty: 'intermediate',
    estimatedMinutes: 22,
    prerequisites: ['one-to-many-relationships'],
    related: ['database-relationships', 'foreign-keys', 'role-based-access-control'],
    keywords: ['many-to-many', 'association table', 'secondary', 'link table', 'junction table', 'association object', 'tags'],
    learningObjectives: [
      'Explain why many-to-many needs a third table',
      'Define an association Table and relationship(secondary=...)',
      'Know when to upgrade to an association object (extra columns)',
    ],
    what:
      'In a **many-to-many** relationship each row on one side can relate to many rows on the other side, and vice versa: students ↔ courses, posts ↔ tags, users ↔ roles. Relational databases model this with a third **association table** (also called link/junction table) holding pairs of foreign keys: `enrollments(student_id, course_id)`.',
    why:
      'A single foreign-key column can only point to one row. Storing lists of ids in a column breaks integrity and makes queries painful. The association table keeps every pair as a normal row, protected by foreign keys, easy to query in both directions.',
    how:
      '1. Define the association table with SQLAlchemy Core `Table(...)`: two `ForeignKey` columns, together the primary key (no duplicates).\n2. On both models add `relationship(secondary=that_table, back_populates=...)` with a list type.\n3. Append/remove objects in the Python lists; SQLAlchemy inserts/deletes rows in the association table for you.\n4. If the link needs its own data (enrolled_on, grade), use an **association object**: a full model class for the link table with two many-to-one relationships.',
    when:
      'Tags, categories, roles and permissions, group memberships, product ↔ order when you do not need per-line data (usually you do, so orders use an association object `OrderItem` with quantity and price).',
    where:
      'Blog post tags, user roles in RBAC systems (Module 10), playlists ↔ songs, datasets ↔ ML experiments.',
    analogy:
      'A school\'s enrollment register: a separate sheet where each line says "student X takes course Y". Students and courses stay on their own lists; the register connects them.',
    explanation: [
      {
        heading: 'Simple association table vs association object',
        body: '- **Association table** (`Table(...)` + `secondary=`) — the link has no extra data. Simple and convenient.\n- **Association object** (a mapped class `Enrollment` with `student_id`, `course_id`, `grade`) — the link has its own columns. You then navigate `student.enrollments[0].course` and `.grade`.',
      },
      {
        heading: 'Composite primary key',
        body: 'Making `(student_id, course_id)` the primary key of the association table guarantees a student cannot be enrolled twice in the same course.',
      },
    ],
    examples: [
      {
        id: 'many-to-many-enrollments',
        title: 'Students ↔ Courses through an enrollments table',
        language: 'python',
        filename: 'many_to_many.py',
        code: `from sqlalchemy import Column, ForeignKey, String, Table, create_engine, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, relationship


class Base(DeclarativeBase):
    pass


# association table: just pairs of ids, no model class needed
enrollments = Table(
    "enrollments",
    Base.metadata,
    Column("student_id", ForeignKey("students.id"), primary_key=True),
    Column("course_id", ForeignKey("courses.id"), primary_key=True),
)


class Student(Base):
    __tablename__ = "students"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(50))
    courses: Mapped[list["Course"]] = relationship(
        secondary=enrollments, back_populates="students"
    )


class Course(Base):
    __tablename__ = "courses"
    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(100))
    students: Mapped[list["Student"]] = relationship(
        secondary=enrollments, back_populates="courses"
    )


engine = create_engine("sqlite://")
Base.metadata.create_all(engine)

with Session(engine) as s:
    python, sql = Course(title="Python"), Course(title="SQL")
    asha = Student(name="Asha", courses=[python, sql])
    ben = Student(name="Ben", courses=[python])
    s.add_all([asha, ben])
    s.commit()

    print("Asha takes:", [c.title for c in asha.courses])
    print("Python students:", [st.name for st in python.students])
    print("rows in enrollments:", s.execute(select(enrollments)).all())

    asha.courses.remove(sql)  # un-enroll -> deletes one association row
    s.commit()
    print("after remove:", s.execute(select(enrollments)).all())`,
        lineByLine: [
          { lines: '10-15', text: 'The association table: two foreign keys that together form the primary key.' },
          { lines: '22-24', text: '`secondary=enrollments` tells SQLAlchemy to go through the link table.' },
          { lines: '31-33', text: 'The mirror relationship on Course; `back_populates` keeps both sides in sync.' },
          { lines: '40-44', text: 'Just assign Python lists — SQLAlchemy writes the three enrollment rows.' },
          { lines: '46-48', text: 'Navigate both ways and peek at the raw link rows as (student_id, course_id).' },
          { lines: '50-52', text: 'Removing from the list deletes exactly one association row; the course itself is untouched.' },
        ],
        run: 'python many_to_many.py',
        output: `Asha takes: ['Python', 'SQL']
Python students: ['Asha', 'Ben']
rows in enrollments: [(1, 1), (2, 1), (1, 2)]
after remove: [(1, 1), (2, 1)]`,
        outputNote: 'Real output (SQLAlchemy 2.1). Pairs are (student_id, course_id): Asha=1, Ben=2, Python=1, SQL=2.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Giving the association table its own autoincrement id and no unique constraint on the pair.',
        why: 'The same pair can be inserted twice (a student enrolled twice).',
        fix: 'Use the two FKs as a composite primary key (or add a UniqueConstraint).',
      },
      {
        mistake: 'Trying to store extra data (grade, quantity) in a `secondary` table.',
        why: 'The `secondary` relationship cannot read or write extra columns.',
        fix: 'Switch to an association object (a mapped class) for the link.',
      },
    ],
    bestPractices: [
      'Name link tables after the relationship (`enrollments`, `post_tags`, `user_roles`).',
      'Use composite primary keys on pure link tables.',
      'Eager-load many-to-many collections with selectinload when returning them.',
    ],
    realWorld:
      'A blog has `posts`, `tags` and `post_tags(post_id, tag_id)`. `GET /tags/fastapi/posts` follows the association table; editors add tags by appending to `post.tags`.',
    quiz: [
      {
        question: 'Why does many-to-many need a third table?',
        options: ['For speed', 'Because one FK column can only point to one row', 'Because SQLAlchemy requires it for all relationships', 'To store passwords'],
        answer: 1,
        explanation: 'Each pair needs its own row; a link table holds those pairs.',
      },
      {
        question: 'Which relationship argument points to the association table?',
        options: ['back_populates', 'secondary', 'foreign_keys', 'cascade'],
        answer: 1,
        explanation: '`secondary=` names the link table to go through.',
      },
      {
        question: 'The link needs a "grade" column. What do you use?',
        options: ['A secondary Table', 'An association object (mapped class)', 'A JSON column', 'Two one-to-one relationships'],
        answer: 1,
        explanation: 'Association objects are full models, so they can hold extra columns.',
      },
    ],
  },
];
