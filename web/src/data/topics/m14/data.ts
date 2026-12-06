import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'pagination',
    moduleId: 'm14',
    groupId: 'm14-data',
    title: 'Pagination (limit/offset and cursor)',
    summary: 'Return big lists in pages — with a reusable pagination dependency, a generic Page[T] response model, and cursor pagination for large or changing data.',
    kind: 'pattern',
    difficulty: 'advanced',
    estimatedMinutes: 35,
    prerequisites: ['query-parameters', 'depends', 'response-model', 'crud-operations'],
    related: ['filtering', 'sorting', 'caching-redis'],
    keywords: ['pagination', 'limit', 'offset', 'cursor', 'keyset', 'page', 'next_cursor', 'Generic', 'Page[T]', 'infinite scroll'],
    learningObjectives: [
      'Explain why list endpoints must be paginated',
      'Implement limit/offset pagination with a reusable dependency and bounds',
      'Create a generic Page[T] response model with Pydantic',
      'Implement cursor (keyset) pagination and compare it with offset',
    ],
    what:
      '**Pagination** means returning a long list in smaller pieces (*pages*) instead of all at once.\n\n- **Limit/offset**: "give me `limit` items, skipping the first `offset`": `/products?limit=10&offset=20` → items 21–30.\n- **Cursor (keyset)**: "give me `limit` items **after** this bookmark": `/messages?limit=3&cursor=eyJpZCI6IDN9`. The server returns a `next_cursor` to use for the next page.',
    why:
      'A table may have millions of rows. Returning all of them makes the response huge and slow, uses lots of server memory, overloads the database and the client. Pages keep every response small and fast, and match how users browse (page 1, 2, 3… or infinite scroll).',
    how:
      '**Limit/offset**\n1. A dependency reads `limit` (with a maximum!) and `offset` from the query string.\n2. The query uses `LIMIT :limit OFFSET :offset` and, if you show page numbers, a separate `COUNT(*)` for the total.\n3. The response wraps items with metadata: `{"items": [...], "total": 25, "limit": 3, "offset": 0}`.\n\n**Cursor**\n1. Results are ordered by a unique, stable column (e.g. `id`).\n2. The query is `WHERE id > :last_seen_id ORDER BY id LIMIT :limit + 1`; the extra row tells you whether there is a next page.\n3. The server encodes the last id of the page into an opaque `next_cursor` string (base64 JSON).\n4. The client sends it back to get the following page. `null` means no more pages.',
    when:
      '**Every** endpoint that returns a list that can grow. Limit/offset for admin tables with page numbers and modest sizes; cursor for feeds, infinite scroll, big tables, and data that changes while users page through it.',
    whenNot:
      'Small, bounded lists (the 7 days of the week, a user\'s 3 addresses) do not need pagination. Avoid deep offsets on big tables: `OFFSET 1000000` makes the database read and throw away a million rows.',
    where:
      'GitHub API (`per_page`, `page` + Link headers), Stripe (`limit`, `starting_after` — a cursor), Slack and Twitter/X (cursors), every admin table and search results page.',
    analogy:
      'Offset is "go to page 37 of the book" — the reader must count past 36 pages. A cursor is a bookmark — you open the book exactly where you stopped, even if pages were added earlier in the book.',
    explanation: [
      {
        heading: 'Always cap the limit',
        body: '`limit: Annotated[int, Query(ge=1, le=100)] = 10`. Without `le=100`, a client can ask for `limit=10000000` and take down your database. Out-of-range values get an automatic 422.',
      },
      {
        heading: 'Generic Page[T] response model',
        body: '`class Page(BaseModel, Generic[T])` lets you write the pagination envelope once and reuse it: `response_model=Page[Product]`, `Page[User]`, … Pydantic validates the items as the right type and OpenAPI shows a named schema (`Page_Product_`).',
      },
      {
        heading: 'Limit/offset with SQLAlchemy',
        body: '```python\nitems = db.scalars(select(Product).order_by(Product.id).offset(offset).limit(limit)).all()\ntotal = db.scalar(select(func.count()).select_from(Product))\n```\nAlways `order_by` something unique — without an order, the database may return rows in a different order on each page, causing duplicates or missing items.',
      },
      {
        heading: 'Offset vs cursor — the trade-offs',
        body: '**Offset**\n- + Jump to any page, easy total count and page numbers.\n- − Slow for deep pages; if rows are inserted/deleted while paging, items shift → duplicates or skipped rows.\n\n**Cursor**\n- + Fast at any depth (uses the index: `WHERE id > ...`), stable when data changes.\n- − No "jump to page 37", no cheap total; sorting by non-unique columns needs a tie-breaker (`ORDER BY created_at, id`).',
      },
      {
        heading: 'Libraries',
        body: 'The `fastapi-pagination` package provides ready-made `Page[T]`, `add_pagination(app)` and SQLAlchemy integration. Writing your own (as below) is short and teaches what it does.',
      },
    ],
    visual: {
      type: 'pipeline',
      title: 'Cursor pagination, page by page',
      stages: [
        { id: 'p1', label: 'GET ?limit=3', icon: 'Globe', color: 'sky', detail: 'No cursor: start from the beginning. The query fetches 4 rows (limit + 1).', output: 'ids 1,2,3 + next_cursor(id=3)' },
        { id: 'p2', label: 'GET ?cursor=…3', icon: 'Bookmark', color: 'violet', detail: 'The cursor decodes to id 3: WHERE id > 3 ORDER BY id LIMIT 4.', output: 'ids 4,5,6 + next_cursor(id=6)' },
        { id: 'p3', label: 'GET ?cursor=…6', icon: 'Bookmark', color: 'violet', detail: 'WHERE id > 6 returns only one row, so there is no extra row.', output: 'id 7, next_cursor = null' },
        { id: 'done', label: 'Stop', icon: 'CheckCircle', color: 'emerald', detail: 'A null next_cursor tells the client there are no more pages.' },
      ],
    },
    examples: [
      {
        id: 'pagination-offset-generic',
        title: 'Reusable pagination dependency + generic Page[T]',
        language: 'python',
        filename: 'pagination.py',
        description: 'A list stands in for a database table so the example stays focused on the pattern.',
        code: `from typing import Annotated, Generic, TypeVar

from fastapi import Depends, FastAPI, Query
from pydantic import BaseModel

app = FastAPI()
T = TypeVar("T")


class Product(BaseModel):
    id: int
    name: str


class Page(BaseModel, Generic[T]):
    items: list[T]
    total: int
    limit: int
    offset: int


class PageParams(BaseModel):
    limit: int
    offset: int


def page_params(
    limit: Annotated[int, Query(ge=1, le=100)] = 10,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> PageParams:
    return PageParams(limit=limit, offset=offset)


PRODUCTS = [Product(id=i, name=f"Product {i}") for i in range(1, 26)]  # 25 rows


@app.get("/products", response_model=Page[Product])
def list_products(params: Annotated[PageParams, Depends(page_params)]):
    window = PRODUCTS[params.offset : params.offset + params.limit]
    return Page(items=window, total=len(PRODUCTS), limit=params.limit, offset=params.offset)


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    c = TestClient(app)
    r = c.get("/products", params={"limit": 3, "offset": 0}).json()
    print("page 1:", r)
    r = c.get("/products", params={"limit": 3, "offset": 24}).json()
    print("last page:", r)
    r = c.get("/products", params={"limit": 500})
    print(r.status_code, r.json()["detail"][0]["msg"])
    print("schema name:", list(c.get("/openapi.json").json()["components"]["schemas"]))`,
        lineByLine: [
          { lines: '7', text: 'A type variable: a placeholder for "the item type", filled in later as `Page[Product]`.' },
          { lines: '15-19', text: 'The generic envelope. `Generic[T]` makes `Page[Product]`, `Page[User]` etc. real, validated models.' },
          { lines: '22-31', text: 'The reusable dependency: validates `limit` (1–100) and `offset` (≥ 0) once for every list endpoint.' },
          { lines: '37-40', text: 'Any endpoint can use `Depends(page_params)`; here we slice a list, in real code you pass the values to `.offset()` / `.limit()`.' },
          { lines: '50-51', text: 'limit=500 breaks the `le=100` rule → automatic 422.' },
        ],
        executionSteps: [
          '`GET /products?limit=3&offset=0` → FastAPI runs `page_params`, which validates the numbers.',
          'The endpoint takes items 0–2 and builds a `Page[Product]` with the total count.',
          'FastAPI validates the response against `Page[Product]` and returns JSON.',
          '`limit=500` fails validation in the dependency → 422 before the endpoint runs.',
        ],
        run: 'python pagination.py',
        output: `page 1: {'items': [{'id': 1, 'name': 'Product 1'}, {'id': 2, 'name': 'Product 2'}, {'id': 3, 'name': 'Product 3'}], 'total': 25, 'limit': 3, 'offset': 0}
last page: {'items': [{'id': 25, 'name': 'Product 25'}], 'total': 25, 'limit': 3, 'offset': 24}
422 Input should be less than or equal to 100
schema name: ['HTTPValidationError', 'Page_Product_', 'Product', 'ValidationError']`,
        outputNote: 'Real output from FastAPI 0.165 / Pydantic 2.14.',
      },
      {
        id: 'pagination-cursor',
        title: 'Cursor (keyset) pagination with SQLAlchemy',
        language: 'python',
        filename: 'cursor.py',
        code: `import base64
import json
from typing import Annotated

from fastapi import FastAPI, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import create_engine, select
from sqlalchemy.pool import StaticPool
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column


class Base(DeclarativeBase):
    pass


class Message(Base):
    __tablename__ = "messages"
    id: Mapped[int] = mapped_column(primary_key=True)
    text: Mapped[str]


engine = create_engine(
    "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
)
Base.metadata.create_all(engine)
with Session(engine) as s:
    s.add_all([Message(text=f"msg {i}") for i in range(1, 8)])
    s.commit()


def encode_cursor(last_id: int) -> str:
    return base64.urlsafe_b64encode(json.dumps({"id": last_id}).encode()).decode()


def decode_cursor(cursor: str) -> int:
    try:
        return json.loads(base64.urlsafe_b64decode(cursor))["id"]
    except Exception:
        raise HTTPException(400, "Invalid cursor")


class MessageOut(BaseModel):
    id: int
    text: str


class CursorPage(BaseModel):
    items: list[MessageOut]
    next_cursor: str | None


app = FastAPI()


@app.get("/messages", response_model=CursorPage)
def list_messages(
    limit: Annotated[int, Query(ge=1, le=50)] = 3,
    cursor: str | None = None,
):
    stmt = select(Message).order_by(Message.id).limit(limit + 1)  # fetch 1 extra
    if cursor:
        stmt = stmt.where(Message.id > decode_cursor(cursor))  # "keyset" condition
    with Session(engine) as s:
        rows = s.scalars(stmt).all()
    has_more = len(rows) > limit
    rows = rows[:limit]
    next_cursor = encode_cursor(rows[-1].id) if has_more else None
    return {"items": [MessageOut(id=m.id, text=m.text) for m in rows], "next_cursor": next_cursor}


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    c = TestClient(app)
    cursor = None
    page = 1
    while True:
        params = {"limit": 3} | ({"cursor": cursor} if cursor else {})
        data = c.get("/messages", params=params).json()
        print(f"page {page}:", [m["id"] for m in data["items"]], "next_cursor =", data["next_cursor"])
        cursor = data["next_cursor"]
        page += 1
        if cursor is None:
            break
    print(c.get("/messages", params={"cursor": "garbage"}).json())`,
        lineByLine: [
          { lines: '22-24', text: 'In-memory SQLite. `StaticPool` + `check_same_thread=False` make all sessions share one connection, otherwise each new connection would see an empty in-memory database (we hit exactly that error while writing this example).' },
          { lines: '31-39', text: 'The cursor is the last id, wrapped in JSON and base64 so clients treat it as an opaque token. Garbage cursors give a clean 400.' },
          { lines: '60', text: 'Always order by a unique column, and fetch one row more than needed.' },
          { lines: '61-62', text: 'Keyset condition: only rows after the bookmark. With an index on id this is fast at any depth.' },
          { lines: '65-67', text: 'If we got the extra row, there is another page: return a cursor built from the last row we actually send.' },
          { lines: '74-82', text: 'The client loop: follow next_cursor until it is null.' },
        ],
        run: 'python cursor.py',
        output: `page 1: [1, 2, 3] next_cursor = eyJpZCI6IDN9
page 2: [4, 5, 6] next_cursor = eyJpZCI6IDZ9
page 3: [7] next_cursor = None
{'detail': 'Invalid cursor'}`,
        outputNote: 'Real output (SQLAlchemy 2.1). eyJpZCI6IDN9 is base64 for {"id": 3}.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'No maximum on `limit`.',
        why: 'One request can fetch the whole table and exhaust memory/DB.',
        fix: '`Query(ge=1, le=100)`.',
      },
      {
        mistake: 'Paginating without ORDER BY.',
        why: 'Row order is not guaranteed; pages overlap or skip rows.',
        fix: 'Order by a unique column (or add `id` as tie-breaker).',
      },
      {
        mistake: 'Using huge offsets on big tables.',
        why: 'The database still scans all skipped rows; page 50,000 is very slow.',
        fix: 'Switch to cursor pagination for deep paging.',
      },
      {
        mistake: 'Exposing raw ids or SQL in the cursor format and documenting it.',
        why: 'Clients start building cursors themselves; you cannot change the format later.',
        fix: 'Keep cursors opaque (base64) and treat them as tokens.',
      },
    ],
    bestPractices: [
      'Paginate every growing list from day one.',
      'Return metadata (total or next_cursor) with the items.',
      'Write one pagination dependency and one generic Page model; reuse everywhere.',
      'Index the columns you order and filter by.',
    ],
    realWorld:
      'A social app\'s feed uses cursor pagination (`?cursor=...`) ordered by `(created_at, id)`, so infinite scroll stays fast and never shows duplicates when new posts arrive. The admin panel for the same data uses limit/offset with page numbers because admins like jumping to page 12.',
    quiz: [
      {
        question: '`?limit=10&offset=20` returns which items?',
        options: ['1–10', '11–20', '21–30', '20–30'],
        answer: 2,
        explanation: 'Skip 20 items, then return the next 10.',
      },
      {
        question: 'Main advantage of cursor pagination?',
        options: ['You can jump to any page number', 'Stable and fast at any depth, even when rows are inserted', 'It needs no ORDER BY', 'It gives the total count for free'],
        answer: 1,
        explanation: 'WHERE id > cursor uses the index and is not affected by shifting offsets.',
      },
      {
        question: 'Why fetch `limit + 1` rows in cursor pagination?',
        options: ['To be safe', 'The extra row shows whether a next page exists', 'SQL requires it', 'To compute the total'],
        answer: 1,
        explanation: 'If you got more than limit rows, there is more data.',
      },
      {
        question: 'What does `Page[Product]` give you?',
        options: ['A database table', 'A reusable, validated response envelope typed for Product items', 'Automatic caching', 'A cursor'],
        answer: 1,
        explanation: 'Generic Pydantic models are parametrised by item type.',
      },
    ],
    challenge: {
      title: 'Paginate a real query',
      description: 'Change `list_products` in the first example to work with SQLAlchemy: use `.order_by(Product.id).offset(params.offset).limit(params.limit)` and compute `total` with `select(func.count()).select_from(Product)`.',
      hints: ['`from sqlalchemy import func, select`', 'Use `db.scalars(...).all()` for items and `db.scalar(...)` for the count.'],
      solution: `@app.get("/products", response_model=Page[ProductOut])
def list_products(
    params: Annotated[PageParams, Depends(page_params)],
    db: Annotated[Session, Depends(get_db)],
):
    items = db.scalars(
        select(Product).order_by(Product.id).offset(params.offset).limit(params.limit)
    ).all()
    total = db.scalar(select(func.count()).select_from(Product))
    return {"items": items, "total": total, "limit": params.limit, "offset": params.offset}`,
      solutionExplanation: 'The database does the slicing (LIMIT/OFFSET) and counting. `ProductOut` needs `from_attributes=True` to read ORM objects.',
    },
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'filtering',
    moduleId: 'm14',
    groupId: 'm14-data',
    title: 'Filtering',
    summary: 'Let clients narrow a list with query parameters (category, price range, search text) using a Pydantic filter model and safe SQLAlchemy conditions.',
    kind: 'pattern',
    difficulty: 'advanced',
    estimatedMinutes: 25,
    prerequisites: ['query-parameters', 'sqlalchemy-orm', 'pydantic-basemodel'],
    related: ['pagination', 'sorting', 'parameter-validation'],
    keywords: ['filter', 'query parameters', 'search', 'where', 'ilike', 'Query model', 'min_price', 'max_price'],
    learningObjectives: [
      'Group filter query parameters into a Pydantic model',
      'Build a SQLAlchemy query by adding conditions only for filters that were sent',
      'Avoid SQL injection by using bound parameters',
    ],
    what:
      '**Filtering** returns only the items that match conditions given by the client, usually as query parameters: `/products?category=furniture&max_price=100&in_stock=true&q=lamp`.\n\nIn FastAPI you can group these parameters into one Pydantic model and declare it as `filters: Annotated[ProductFilter, Query()]`. Each field becomes an optional query parameter, validated and documented.',
    why:
      'Clients rarely need everything: a shop page shows one category, a dashboard shows today\'s orders. Filtering on the server sends less data, uses database indexes, and keeps the frontend simple.',
    how:
      '1. Define a model with optional fields (default `None` = "not filtered").\n2. FastAPI fills it from the query string and validates types (`min_price=abc` → 422).\n3. Start with `stmt = select(Product)` and add `.where(...)` for each filter that is not `None`.\n4. SQLAlchemy turns each condition into SQL with **bound parameters** (`WHERE price <= ?`), so user input is never pasted into the SQL text.\n5. Combine with pagination and sorting.',
    when:
      'Any list endpoint where users search or narrow results: products, orders by status/date, logs by level, users by role.',
    whenNot:
      'Complex full-text search across many fields with typo tolerance and ranking → a search engine (PostgreSQL full-text search, Elasticsearch/OpenSearch, Meilisearch). Very flexible "any field, any operator" filtering often becomes a security and performance problem — expose only filters you have indexes for.',
    where:
      'E-commerce faceted search, admin tables, analytics APIs (`?from=2025-01-01&to=2025-01-31`), log viewers.',
    analogy:
      'Filters on a shopping website\'s sidebar: tick "furniture", set "max 100 €", tick "in stock" — the shop assistant brings only matching items.',
    explanation: [
      {
        heading: 'Query parameter models',
        body: 'Since FastAPI 0.115 you can use a Pydantic model for query parameters: `filters: Annotated[ProductFilter, Query()]`. Add `model_config = {"extra": "forbid"}` to reject unknown parameters (typos like `?catgory=` then return 422 instead of being silently ignored).',
      },
      {
        heading: 'Never build SQL with f-strings',
        body: '`text(f"SELECT * FROM products WHERE category = \'{category}\'")` is **SQL injection**: `category=x\' OR \'1\'=\'1` returns everything (or worse). SQLAlchemy expressions (`Product.category == value`) always use bound parameters. If you must write raw SQL, use `text("... WHERE category = :c").bindparams(c=value)`.',
      },
      {
        heading: 'Text search with LIKE',
        body: '`Product.name.ilike(f"%{q}%")` is case-insensitive "contains". The value is still a bound parameter (safe). It cannot use a normal index (leading `%`), so it gets slow on big tables — use full-text search or a trigram index there.',
      },
    ],
    examples: [
      {
        id: 'filtering-setup',
        title: 'Shared demo database (db_common.py)',
        language: 'python',
        filename: 'db_common.py',
        description: 'Used by the filtering and sorting examples: an in-memory SQLite table with five products.',
        code: `from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column
from sqlalchemy.pool import StaticPool


class Base(DeclarativeBase):
    pass


class Product(Base):
    __tablename__ = "products"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str]
    category: Mapped[str]
    price: Mapped[float]
    in_stock: Mapped[bool]


engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
Base.metadata.create_all(engine)
with Session(engine) as s:
    s.add_all([
        Product(name="Laptop", category="electronics", price=999.0, in_stock=True),
        Product(name="Mouse", category="electronics", price=25.0, in_stock=True),
        Product(name="Desk", category="furniture", price=150.0, in_stock=False),
        Product(name="Lamp", category="furniture", price=35.0, in_stock=True),
        Product(name="Laptop Stand", category="electronics", price=45.0, in_stock=False),
    ])
    s.commit()`,
        lineByLine: [
          { lines: '10-16', text: 'A SQLAlchemy 2.0-style model with typed columns.' },
          { lines: '19', text: 'In-memory SQLite shared across threads with StaticPool.' },
          { lines: '21-29', text: 'Insert five sample products.' },
        ],
      },
      {
        id: 'filtering-endpoint',
        title: 'Filter model + conditional WHERE clauses',
        language: 'python',
        filename: 'filtering.py',
        code: `from typing import Annotated

from fastapi import Depends, FastAPI, Query
from pydantic import BaseModel, ConfigDict
from sqlalchemy import select
from sqlalchemy.orm import Session

from db_common import Product, engine

app = FastAPI()


class ProductOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    category: str
    price: float
    in_stock: bool


class ProductFilter(BaseModel):
    category: str | None = None
    min_price: float | None = None
    max_price: float | None = None
    in_stock: bool | None = None
    q: str | None = None  # text search on name


def get_db():
    with Session(engine) as session:
        yield session


@app.get("/products", response_model=list[ProductOut])
def list_products(
    filters: Annotated[ProductFilter, Query()],
    db: Annotated[Session, Depends(get_db)],
):
    stmt = select(Product)
    if filters.category is not None:
        stmt = stmt.where(Product.category == filters.category)
    if filters.min_price is not None:
        stmt = stmt.where(Product.price >= filters.min_price)
    if filters.max_price is not None:
        stmt = stmt.where(Product.price <= filters.max_price)
    if filters.in_stock is not None:
        stmt = stmt.where(Product.in_stock == filters.in_stock)
    if filters.q:
        stmt = stmt.where(Product.name.ilike(f"%{filters.q}%"))
    return db.scalars(stmt).all()


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    c = TestClient(app)
    def names(params):
        r = c.get("/products", params=params)
        return r.status_code, [p["name"] for p in r.json()] if r.status_code == 200 else r.json()
    print("no filters        ->", names({}))
    print("category=furniture->", names({"category": "furniture"}))
    print("electronics<100   ->", names({"category": "electronics", "max_price": 100}))
    print("in_stock=false    ->", names({"in_stock": "false"}))
    print("q=lap             ->", names({"q": "lap"}))
    print("min_price=abc     ->", names({"min_price": "abc"}))`,
        lineByLine: [
          { lines: '13-19', text: 'Response schema that can read ORM objects (`from_attributes=True`).' },
          { lines: '22-27', text: 'All filters are optional; `None` means "do not filter on this".' },
          { lines: '37', text: '`Annotated[ProductFilter, Query()]` turns every model field into a query parameter.' },
          { lines: '40-50', text: 'Start with all products and add a WHERE condition per filter that was provided. Conditions are combined with AND.' },
          { lines: '49-50', text: 'Case-insensitive "contains" search; the value is still passed as a bound parameter.' },
        ],
        executionSteps: [
          '`GET /products?category=electronics&max_price=100` → FastAPI builds `ProductFilter(category="electronics", max_price=100.0)`.',
          'Two `.where()` calls are added; the SQL becomes `... WHERE category = ? AND price <= ?` with the values bound separately.',
          'The rows are converted to `ProductOut` and returned.',
          '`min_price=abc` fails float validation → 422.',
        ],
        run: 'python filtering.py',
        output: `no filters        -> (200, ['Laptop', 'Mouse', 'Desk', 'Lamp', 'Laptop Stand'])
category=furniture-> (200, ['Desk', 'Lamp'])
electronics<100   -> (200, ['Mouse', 'Laptop Stand'])
in_stock=false    -> (200, ['Desk', 'Laptop Stand'])
q=lap             -> (200, ['Laptop', 'Laptop Stand'])
min_price=abc     -> (422, {'detail': [{'type': 'float_parsing', 'loc': ['query', 'min_price'], 'msg': 'Input should be a valid number, unable to parse string as a number', 'input': 'abc'}]})`,
        outputNote: 'Real output from FastAPI 0.165 + SQLAlchemy 2.1.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Building WHERE clauses with string formatting.',
        why: 'SQL injection: attackers can change the query.',
        fix: 'Use SQLAlchemy expressions or bound parameters.',
      },
      {
        mistake: '`if filters.in_stock:` instead of `if filters.in_stock is not None:`.',
        why: '`in_stock=false` is falsy, so the filter would be silently skipped.',
        fix: 'Compare with `is not None` for optional booleans and numbers (0 is falsy too).',
      },
      {
        mistake: 'Filtering in Python after loading all rows.',
        why: 'Loads the whole table into memory; very slow.',
        fix: 'Push conditions into the SQL query.',
      },
    ],
    bestPractices: [
      'Offer only the filters you need and index those columns.',
      'Use a Pydantic model for filters to validate and document them.',
      'Combine filtering with pagination and sorting in one consistent style.',
      'Reject unknown parameters with `extra="forbid"` when typos matter.',
    ],
    realWorld:
      'An order-management API offers `GET /orders?status=shipped&created_from=2025-01-01&customer_id=42`. Each filter maps to an indexed column, and the endpoint always paginates, so support staff can search millions of orders quickly.',
    quiz: [
      {
        question: 'Why use `is not None` checks for filters?',
        options: ['Style only', 'Values like False or 0 are falsy and would be skipped by a plain if', 'None is faster', 'Pydantic requires it'],
        answer: 1,
        explanation: 'in_stock=false and min_price=0 are real filters.',
      },
      {
        question: 'How does SQLAlchemy protect `Product.category == user_value` from SQL injection?',
        options: ['It escapes quotes manually', 'It sends the value as a bound parameter separate from the SQL text', 'It does not', 'It validates with regex'],
        answer: 1,
        explanation: 'Bound parameters are never interpreted as SQL.',
      },
      {
        question: 'What does `filters: Annotated[ProductFilter, Query()]` do?',
        options: ['Reads ProductFilter from the JSON body', 'Reads each model field from the query string', 'Reads headers', 'Creates a DB table'],
        answer: 1,
        explanation: 'Query parameter models map fields to query parameters.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'sorting',
    moduleId: 'm14',
    groupId: 'm14-data',
    title: 'Sorting (safely)',
    summary: 'Let clients choose the order (?sort=-price) using a whitelist of sortable fields, so user input never reaches ORDER BY directly.',
    kind: 'pattern',
    difficulty: 'advanced',
    estimatedMinutes: 20,
    prerequisites: ['filtering'],
    related: ['pagination', 'filtering'],
    keywords: ['sort', 'order by', 'asc', 'desc', 'whitelist', 'allow-list', 'sql injection', '-price', 'Enum'],
    learningObjectives: [
      'Implement ?sort=field and ?sort=-field (descending), including multiple sort keys',
      'Map public sort names to real columns with a whitelist',
      'Explain why ORDER BY cannot be protected with bound parameters',
    ],
    what:
      '**Sorting** lets the client choose the order of results: cheapest first, newest first, alphabetical. A common convention is `?sort=price` (ascending) and `?sort=-price` (descending), possibly repeated: `?sort=category&sort=-price`.',
    why:
      'Users expect to sort tables and lists. Doing it in the database (with indexes) is far faster than sorting in Python or on the client — and is required anyway when you paginate (each page must come from the same global order).',
    how:
      '1. Keep a **whitelist** dict: public name → real column (`{"price": Product.price, ...}`).\n2. For each requested field, strip the `-` prefix to know the direction.\n3. Look up the column; if the name is not in the whitelist, return **400** with the allowed values.\n4. Build `order_by(column.asc()/desc(), ...)`.\n\nAlternative: an `Enum` parameter (`sort_by: SortField`) — FastAPI validates it and shows the allowed values in /docs.',
    when:
      'Any list endpoint shown in a table or with "sort by" options.',
    whenNot:
      'Do not allow sorting by every column: unindexed sorts on big tables are slow, and some columns (password hashes, internal flags) must never be exposed even indirectly.',
    where:
      'Admin tables (click a column header), shops ("price: low to high"), APIs like GitHub (`?sort=updated&direction=desc`) and JSON:API (`?sort=-created`).',
    analogy:
      'A waiter offering "sort by: price, rating, distance" from a fixed list — you cannot ask the kitchen to "sort by opening the safe".',
    explanation: [
      {
        heading: 'Why a whitelist is mandatory',
        body: 'Bound parameters protect **values** (`WHERE price < ?`), but column names and `ASC/DESC` in `ORDER BY` are part of the SQL **structure** and cannot be bound. Code like `text(f"ORDER BY {sort}")` or `getattr(Product, sort)` lets attackers inject SQL or sort by hidden columns (e.g. `password_hash`, which leaks information through the order). Always map user input to a known column.',
      },
      {
        heading: 'Stable order with pagination',
        body: 'If many rows share the same sort value (same price), add a unique tie-breaker: `order_by(Product.price.desc(), Product.id)`. Otherwise rows can move between pages.',
      },
    ],
    examples: [
      {
        id: 'sorting-whitelist',
        title: 'Whitelisted sorting with ?sort=-price and an Enum alternative',
        language: 'python',
        filename: 'sorting.py',
        description: 'Uses `db_common.py` from the Filtering topic.',
        code: `from enum import Enum
from typing import Annotated

from fastapi import FastAPI, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from db_common import Product, engine

app = FastAPI()

# Whitelist: public name -> real column. Nothing else can be sorted on.
SORTABLE = {"name": Product.name, "price": Product.price, "id": Product.id}


class SortField(str, Enum):
    name = "name"
    price = "price"
    id = "id"


@app.get("/products")
def list_products(
    sort: Annotated[list[str], Query()] = ["id"],
):
    order_by = []
    for item in sort:  # e.g. "-price" means price descending
        desc = item.startswith("-")
        field = item.lstrip("-")
        column = SORTABLE.get(field)
        if column is None:
            raise HTTPException(400, f"Cannot sort by '{field}'. Allowed: {sorted(SORTABLE)}")
        order_by.append(column.desc() if desc else column.asc())
    stmt = select(Product).order_by(*order_by)
    with Session(engine) as db:
        return [{"name": p.name, "price": p.price} for p in db.scalars(stmt)]


@app.get("/products-simple")
def simple(sort_by: SortField = SortField.id, order: Annotated[str, Query(pattern="^(asc|desc)$")] = "asc"):
    column = SORTABLE[sort_by.value]
    stmt = select(Product.name).order_by(column.desc() if order == "desc" else column.asc())
    with Session(engine) as db:
        return list(db.scalars(stmt))


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    c = TestClient(app)
    print("sort=-price          ->", c.get("/products", params={"sort": "-price"}).json()[:3])
    print("sort=name            ->", [p["name"] for p in c.get("/products", params={"sort": "name"}).json()])
    r = c.get("/products", params={"sort": "price; DROP TABLE products"})
    print("injection attempt    ->", r.status_code, r.json())
    print("simple sort_by=price&order=desc ->", c.get("/products-simple", params={"sort_by": "price", "order": "desc"}).json())
    r = c.get("/products-simple", params={"sort_by": "password"})
    print("simple sort_by=password ->", r.status_code, r.json()["detail"][0]["msg"])`,
        lineByLine: [
          { lines: '13', text: 'The whitelist. Only these three names can ever reach ORDER BY.' },
          { lines: '16-19', text: 'The same list as an Enum, for the simpler endpoint style.' },
          { lines: '24', text: '`list[str]` + `Query()` accepts repeated parameters: `?sort=name&sort=-price`.' },
          { lines: '27-33', text: 'Parse direction from the `-` prefix, look up the column, reject unknown names with 400.' },
          { lines: '34', text: 'Apply all sort keys in order.' },
          { lines: '39-44', text: 'Enum style: FastAPI validates `sort_by` (422 for unknown values) and `order` with a regex pattern.' },
        ],
        run: 'python sorting.py',
        output: `sort=-price          -> [{'name': 'Laptop', 'price': 999.0}, {'name': 'Desk', 'price': 150.0}, {'name': 'Laptop Stand', 'price': 45.0}]
sort=name            -> ['Desk', 'Lamp', 'Laptop', 'Laptop Stand', 'Mouse']
injection attempt    -> 400 {'detail': "Cannot sort by 'price; DROP TABLE products'. Allowed: ['id', 'name', 'price']"}
simple sort_by=price&order=desc -> ['Laptop', 'Desk', 'Laptop Stand', 'Lamp', 'Mouse']
simple sort_by=password -> 422 Input should be 'name', 'price' or 'id'`,
        outputNote: 'Real output from FastAPI 0.165 + SQLAlchemy 2.1.',
      },
    ],
    commonMistakes: [
      {
        mistake: '`select(Product).order_by(text(sort))` or `getattr(Product, sort)` with user input.',
        why: 'SQL injection or sorting by private columns.',
        fix: 'Map through a whitelist dict or an Enum.',
      },
      {
        mistake: 'Sorting in Python after pagination.',
        why: 'You only sort the current page, not the whole result.',
        fix: 'Sort in the database before LIMIT/OFFSET.',
      },
      {
        mistake: 'No tie-breaker.',
        why: 'Rows with equal values swap between pages.',
        fix: 'Add a unique column (id) as the last sort key.',
      },
    ],
    bestPractices: [
      'Whitelist sortable fields; index them.',
      'Use one convention across your API (`-field` or `order=desc`).',
      'Return 400/422 with the allowed values for unknown fields.',
      'Set a sensible default order.',
    ],
    realWorld:
      'A job board API supports `?sort=-posted_at` and `?sort=salary`. Both columns are indexed; any other value returns 400. Combined with cursor pagination on `(posted_at, id)`, the job list stays fast with millions of postings.',
    quiz: [
      {
        question: 'Why can you not protect `ORDER BY` with bound parameters?',
        options: ['You can', 'Column names and directions are SQL structure, not values', 'ORDER BY does not exist in SQLite', 'Bound parameters are slow'],
        answer: 1,
        explanation: 'Only values can be bound; identifiers must come from a whitelist.',
      },
      {
        question: 'What does `?sort=-price` usually mean?',
        options: ['Remove price', 'Sort by price descending', 'Sort by negative price', 'Filter price < 0'],
        answer: 1,
        explanation: 'A leading minus means descending in this common convention.',
      },
      {
        question: 'Advantage of an Enum sort parameter?',
        options: ['No validation needed', 'FastAPI validates it and lists allowed values in /docs', 'It sorts faster', 'It allows any column'],
        answer: 1,
        explanation: 'Enums give validation and documentation for free.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'rate-limiting',
    moduleId: 'm14',
    groupId: 'm14-data',
    title: 'Rate Limiting',
    summary: 'Limit how many requests a client can make per time window and answer 429 Too Many Requests — in memory for one process, in Redis for many.',
    kind: 'pattern',
    difficulty: 'advanced',
    estimatedMinutes: 35,
    prerequisites: ['depends', 'http-status-codes', 'http-headers'],
    related: ['redis-integration', 'what-is-middleware', 'api-keys'],
    keywords: ['rate limit', 'throttling', '429', 'Retry-After', 'fixed window', 'token bucket', 'sliding window', 'slowapi', 'redis', 'brute force'],
    learningObjectives: [
      'Explain why APIs rate-limit and what 429 + Retry-After mean',
      'Implement a fixed-window limiter as a reusable dependency',
      'Understand the token-bucket algorithm',
      'Explain why in-memory limits fail with multiple workers and how Redis fixes it',
      'Know slowapi and gateway-level rate limiting',
    ],
    what:
      '**Rate limiting** caps how many requests a client (identified by IP address, API key or user id) may make in a period, e.g. "5 login attempts per minute". Extra requests are rejected with **429 Too Many Requests**, ideally with a `Retry-After` header saying when to try again.\n\nCommon algorithms:\n- **Fixed window**: count requests per clock window (12:00:00–12:00:59). Simple; allows bursts at window edges.\n- **Sliding window**: counts over the last N seconds; smoother.\n- **Token bucket**: a bucket refills at a steady rate; each request takes a token. Allows short bursts up to the bucket size, then the steady rate.',
    why:
      '- **Security**: slow down password guessing (brute force) and credential stuffing.\n- **Fairness**: one client cannot hog the server.\n- **Cost**: protect expensive endpoints (ML inference, LLM calls, emails, SMS).\n- **Stability**: survive buggy clients stuck in a retry loop.',
    how:
      'Fixed window as a FastAPI dependency:\n1. Identify the client (`request.client.host`, or an API key / user id).\n2. Compute the current window number: `int(time.time() // window_seconds)`.\n3. Increase that client\'s counter for this window (reset it when a new window starts).\n4. If the count exceeds the limit, raise `HTTPException(429, headers={"Retry-After": ...})`.\n5. Attach it to routes with `dependencies=[Depends(limiter)]` — or to a whole router.',
    when:
      'Login, signup, password reset, OTP/SMS sending, public APIs, expensive endpoints, anything callable without authentication.',
    whenNot:
      'Do not rely only on an in-memory limiter in production with several workers or servers. Do not rate-limit health checks used by your load balancer.',
    where:
      'GitHub API (5,000 requests/hour per token with `X-RateLimit-*` headers), OpenAI (requests and tokens per minute), login forms everywhere, API gateways (Kong, AWS API Gateway, Cloudflare) and Nginx `limit_req`.',
    analogy:
      'A nightclub bouncer with a clicker: only 50 people per hour per guest list. A token bucket is like a ticket dispenser that prints one ticket every minute and can hold at most 3 — you can come in three quickly if tickets piled up, then must wait.',
    explanation: [
      {
        heading: 'Multiple workers: why Redis',
        body: 'An in-memory counter lives inside one process. With `--workers 4` (or 3 servers) a client gets up to 4× the limit, because each worker counts separately. Store counters in **Redis** instead: `INCR` is atomic and shared by all workers, and `EXPIRE` deletes old windows automatically. See the Redis example below.',
      },
      {
        heading: 'Libraries and infrastructure',
        body: '- **slowapi**: a FastAPI/Starlette port of Flask-Limiter. Decorate routes with `@limiter.limit("5/minute")`; storage can be memory or Redis.\n- **fastapi-limiter**: Redis-based dependency.\n- **Gateway / proxy**: Nginx `limit_req`, Traefik, Kong, Cloudflare, AWS API Gateway rate-limit before requests even reach Python — often the best first layer.',
      },
      {
        heading: 'Identify clients carefully',
        body: 'Behind a load balancer `request.client.host` is the proxy\'s IP — every user looks the same. Run Uvicorn with `--proxy-headers --forwarded-allow-ips=<proxy ip>` so it reads `X-Forwarded-For` from trusted proxies only. For authenticated APIs, limit per API key or user id instead of IP.',
      },
      {
        heading: 'Useful response headers',
        body: '`Retry-After: 29` (seconds) on 429. Many APIs also send `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset` on every response (an IETF draft standardises `RateLimit` headers).',
      },
    ],
    visual: {
      type: 'sequence',
      title: 'Fixed window: 3 requests per minute',
      actors: [
        { id: 'client', label: 'Client 1.2.3.4', icon: 'User', color: 'sky' },
        { id: 'limiter', label: 'Limiter dependency', icon: 'Gauge', color: 'amber' },
        { id: 'endpoint', label: 'POST /login', icon: 'KeyRound', color: 'emerald' },
      ],
      steps: [
        { from: 'client', to: 'limiter', label: 'request 1', detail: 'Counter for (1.2.3.4, this minute) becomes 1 ≤ 3.' },
        { from: 'limiter', to: 'endpoint', label: 'allowed', detail: 'The endpoint runs and returns 200.' },
        { from: 'client', to: 'limiter', label: 'requests 2 and 3', detail: 'Counter becomes 2, then 3. Still allowed.' },
        { from: 'client', to: 'limiter', label: 'request 4', detail: 'Counter becomes 4 > 3.' },
        { from: 'limiter', to: 'client', label: '429 + Retry-After', detail: 'The endpoint never runs. The client is told how many seconds remain in the window.', error: true, payload: '{"detail": "Too many requests"}' },
      ],
    },
    examples: [
      {
        id: 'rate-limit-fixed-window',
        title: 'Fixed-window limiter as a reusable dependency',
        language: 'python',
        filename: 'ratelimit.py',
        code: `import time

from fastapi import Depends, FastAPI, HTTPException, Request


class FixedWindowLimiter:
    """Allow \`limit\` requests per client in each \`window\` seconds."""

    def __init__(self, limit: int, window: float) -> None:
        self.limit = limit
        self.window = window
        # client id -> (window number, requests counted in that window)
        self.counters: dict[str, tuple[int, int]] = {}

    def __call__(self, request: Request) -> None:
        client_id = request.client.host if request.client else "unknown"
        window_no = int(time.time() // self.window)  # which window are we in?
        saved_window, count = self.counters.get(client_id, (window_no, 0))
        if saved_window != window_no:  # a new window started -> reset
            count = 0
        count += 1
        self.counters[client_id] = (window_no, count)
        if count > self.limit:
            retry_after = int(self.window - time.time() % self.window) + 1
            raise HTTPException(
                status_code=429,
                detail="Too many requests",
                headers={"Retry-After": str(retry_after)},
            )


login_limiter = FixedWindowLimiter(limit=3, window=60)

app = FastAPI()


@app.post("/login", dependencies=[Depends(login_limiter)])
def login():
    return {"ok": True}


@app.get("/public")
def public():
    return {"ok": True}  # no limiter here


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    c = TestClient(app)
    for i in range(1, 6):
        r = c.post("/login")
        print(f"request {i}: {r.status_code} {r.json()} Retry-After={r.headers.get('retry-after')}")
    print("public:", c.get("/public").status_code)`,
        lineByLine: [
          { lines: '6-13', text: 'A class whose instances are callable dependencies, configured with a limit and a window length.' },
          { lines: '15-16', text: 'FastAPI calls `__call__` for each request and injects the Request. The client is identified by IP.' },
          { lines: '17', text: 'Integer division of the current time by the window gives the window number (changes every 60 s).' },
          { lines: '18-22', text: 'Get the stored (window, count); reset if we are in a new window; add this request.' },
          { lines: '23-29', text: 'Over the limit: 429 with Retry-After = seconds until the next window starts.' },
          { lines: '32', text: 'One limiter instance = one shared counter table for all routes that use it.' },
          { lines: '37', text: '`dependencies=[...]` runs the limiter without passing a value to the endpoint.' },
        ],
        executionSteps: [
          'Requests 1–3 increase the counter to 1, 2, 3 → allowed, the endpoint returns 200.',
          'Request 4 makes the counter 4 > 3 → HTTPException(429) is raised before the endpoint runs.',
          'FastAPI turns it into a 429 JSON response with the Retry-After header.',
          '/public has no limiter and is always allowed.',
        ],
        run: 'python ratelimit.py',
        output: `request 1: 200 {'ok': True} Retry-After=None
request 2: 200 {'ok': True} Retry-After=None
request 3: 200 {'ok': True} Retry-After=None
request 4: 429 {'detail': 'Too many requests'} Retry-After=23
request 5: 429 {'detail': 'Too many requests'} Retry-After=23
public: 200`,
        outputNote: 'Real output. Retry-After depends on how many seconds are left in the current minute when you run it.',
      },
      {
        id: 'rate-limit-token-bucket',
        title: 'Token bucket algorithm (with a fake clock)',
        language: 'python',
        filename: 'tokenbucket.py',
        description: 'The core logic of a token bucket. A fake clock makes the demo deterministic. Plug `allow()` into a dependency like the one above.',
        code: `import time


class TokenBucket:
    """Refills \`rate\` tokens per second up to \`capacity\`. Each request costs 1 token."""

    def __init__(self, capacity: int, rate: float, clock=time.monotonic) -> None:
        self.capacity = capacity
        self.rate = rate
        self.clock = clock
        self.tokens = float(capacity)
        self.updated = clock()

    def allow(self) -> bool:
        now = self.clock()
        elapsed = now - self.updated
        self.tokens = min(self.capacity, self.tokens + elapsed * self.rate)
        self.updated = now
        if self.tokens >= 1:
            self.tokens -= 1
            return True
        return False


# A fake clock so the demo is deterministic
fake_now = 0.0
bucket = TokenBucket(capacity=3, rate=1.0, clock=lambda: fake_now)

print("burst of 5 at t=0:", [bucket.allow() for _ in range(5)])
fake_now = 2.0  # two seconds later -> 2 tokens refilled
print("3 more at t=2:   ", [bucket.allow() for _ in range(3)])`,
        lineByLine: [
          { lines: '7-12', text: 'Start full. `clock` is injectable so tests can control time.' },
          { lines: '14-18', text: 'Refill: add `elapsed × rate` tokens, but never more than the capacity.' },
          { lines: '19-22', text: 'Spend one token if available; otherwise refuse.' },
          { lines: '28-30', text: 'A burst of 5: the first 3 pass (bucket was full), then empty. After 2 s, 2 tokens are back.' },
        ],
        run: 'python tokenbucket.py',
        output: `burst of 5 at t=0: [True, True, True, False, False]
3 more at t=2:    [True, True, False]`,
        outputNote: 'Real output (pure Python, deterministic).',
        runnable: true,
      },
      {
        id: 'rate-limit-redis',
        title: 'Shared limit for many workers: Redis INCR + EXPIRE',
        language: 'python',
        filename: 'redis_ratelimit.py',
        description: 'The same fixed-window idea, but the counter lives in Redis, so all workers and servers share it. Verified here with `fakeredis` (an in-process fake Redis).',
        code: `import asyncio
import time

import fakeredis  # in production: import redis.asyncio as redis


async def is_allowed(r, client_id: str, limit: int, window: int) -> bool:
    window_no = int(time.time() // window)
    key = f"rl:{client_id}:{window_no}"
    async with r.pipeline(transaction=True) as pipe:
        pipe.incr(key)           # count this request (atomic across workers)
        pipe.expire(key, window)  # old windows delete themselves
        count, _ = await pipe.execute()
    return count <= limit


async def main():
    r = fakeredis.FakeAsyncRedis()  # real app: redis.from_url("redis://localhost:6379")
    results = [await is_allowed(r, "1.2.3.4", limit=3, window=60) for _ in range(5)]
    print(results)


asyncio.run(main())`,
        lineByLine: [
          { lines: '9', text: 'One Redis key per client per window, e.g. `rl:1.2.3.4:29123456`.' },
          { lines: '10-13', text: 'A transaction pipeline sends INCR and EXPIRE together. INCR is atomic, so concurrent workers never lose counts.' },
          { lines: '18', text: 'fakeredis implements the redis-py API in memory — perfect for trying code and for tests.' },
        ],
        run: 'pip install redis fakeredis && python redis_ratelimit.py',
        output: `[True, True, True, False, False]`,
        outputNote: 'Real output using fakeredis 2.41 (same API as redis-py 8 asyncio client).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'In-memory limiter with several workers or replicas.',
        why: 'Each process counts separately; the effective limit is multiplied.',
        fix: 'Use Redis (or the API gateway) for shared counters.',
      },
      {
        mistake: 'Limiting by IP behind a proxy without proxy-header configuration.',
        why: 'All users share the proxy IP and block each other.',
        fix: 'Configure trusted proxy headers, or limit per user/API key.',
      },
      {
        mistake: 'Returning 403 or 500 when limited.',
        why: 'Clients cannot tell "slow down" from "forbidden" or "broken".',
        fix: 'Return 429 with Retry-After.',
      },
      {
        mistake: 'Counters that grow forever in memory.',
        why: 'A dict keyed by (client, window) leaks memory over time.',
        fix: 'Store one entry per client (as above) or use Redis keys with EXPIRE.',
      },
    ],
    bestPractices: [
      'Rate-limit at the edge (gateway/proxy) and in the app for sensitive endpoints.',
      'Stricter limits for login/OTP/password reset than for normal reads.',
      'Limit per API key/user for authenticated APIs.',
      'Return 429 + Retry-After and document your limits.',
      'Use Redis for shared state in multi-worker deployments.',
    ],
    realWorld:
      'A fintech API limits `POST /auth/login` to 5 attempts per 15 minutes per username **and** per IP (both counters in Redis), returns 429 with Retry-After, and alerts the security team when many usernames hit the limit from one IP range — a sign of credential stuffing.',
    quiz: [
      {
        question: 'Which status code means "too many requests"?',
        options: ['403', '409', '429', '503'],
        answer: 2,
        explanation: '429 Too Many Requests, usually with Retry-After.',
      },
      {
        question: 'Why does an in-memory limiter allow 4× the limit with `--workers 4`?',
        options: ['A bug in FastAPI', 'Each worker process keeps its own counters', 'Uvicorn caches requests', 'It does not'],
        answer: 1,
        explanation: 'Processes do not share memory; use Redis for shared counters.',
      },
      {
        question: 'What does a token bucket allow that a strict fixed rate does not?',
        options: ['Unlimited requests', 'Short bursts up to the bucket capacity', 'Only one request per day', 'Sorting'],
        answer: 1,
        explanation: 'Saved-up tokens allow bursts, then the refill rate applies.',
      },
      {
        question: 'Which Redis command makes counting safe across many workers?',
        options: ['GET then SET', 'INCR (atomic increment)', 'KEYS *', 'FLUSHALL'],
        answer: 1,
        explanation: 'INCR is atomic; GET+SET from two workers could lose counts.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'caching-redis',
    moduleId: 'm14',
    groupId: 'm14-data',
    title: 'Caching: In-Memory TTL, HTTP Headers and Redis',
    summary: 'Remember expensive answers for a while — in process memory, in Redis, or in the client via ETag and Cache-Control headers.',
    kind: 'concept',
    difficulty: 'advanced',
    estimatedMinutes: 35,
    prerequisites: ['http-headers', 'depends'],
    related: ['redis-integration', 'rate-limiting', 'pagination', 'external-api-integrations'],
    keywords: ['cache', 'ttl', 'redis', 'etag', 'if-none-match', '304', 'cache-control', 'max-age', 'cache-aside', 'invalidation', 'lru_cache'],
    learningObjectives: [
      'Explain cache hit, miss, TTL and invalidation',
      'Build a small in-memory TTL cache and measure the speed-up',
      'Use ETag + If-None-Match to answer 304 Not Modified, and Cache-Control headers',
      'Implement the cache-aside pattern with Redis',
    ],
    what:
      'A **cache** is a fast storage place for results that are expensive to compute or fetch, so the next request can reuse them.\n\n- **Hit**: the answer is in the cache → fast. **Miss**: not there → compute it, then store it.\n- **TTL** (time to live): how long an entry stays valid before it expires.\n- **Invalidation**: removing/refreshing entries when the underlying data changes.\n\nLayers you can cache in:\n1. **Process memory** (a dict, `functools.lru_cache`): fastest, per process.\n2. **Redis**: shared by all workers/servers, survives app restarts.\n3. **HTTP caching**: tell browsers/CDNs to keep responses (`Cache-Control`) or to revalidate cheaply (`ETag` → `304 Not Modified`).',
    why:
      'Databases, external APIs and ML models are slow and sometimes expensive (paid per call). Many requests ask for the same data (popular product, today\'s weather). Caching cuts latency from hundreds of ms to a few ms, reduces load and cost, and can keep the app working when a dependency is briefly down.',
    how:
      '**Cache-aside** (the most common pattern):\n1. Build a key from the inputs: `weather:paris`.\n2. Look it up. Hit → return it.\n3. Miss → call the slow source, store the result with a TTL, return it.\n4. When data changes (update/delete), delete the key so the next read reloads it.\n\n**ETag revalidation**:\n1. The server sends a fingerprint of the response: `ETag: "53ff4c..."`.\n2. Next time the client sends `If-None-Match: "53ff4c..."`.\n3. If the fingerprint still matches, the server answers **304 Not Modified** with an empty body; the client reuses its copy.',
    when:
      'Read-heavy data that changes rarely or where slightly stale data is OK: product catalogues, configuration, exchange rates, external API results, expensive aggregations, ML predictions for repeated inputs.',
    whenNot:
      'Data that must always be exact and fresh (account balances right after a transfer), per-user private data in shared caches without the user in the key, or data that is cheap to compute anyway. Caching adds complexity: stale data and invalidation bugs.',
    where:
      'CDNs caching images and public API responses, Redis in front of PostgreSQL for product pages, caching LLM/ML results by input hash, `lru_cache` for settings objects.',
    analogy:
      'Keeping frequently used spices on the kitchen counter instead of fetching them from the basement every time. The TTL is the "best before" date; invalidation is throwing a spice away when you buy a new batch.',
    explanation: [
      {
        heading: 'Cache-Control in one minute',
        body: '- `Cache-Control: public, max-age=60` — any cache (browser, CDN) may reuse it for 60 s.\n- `private, max-age=60` — only the user\'s browser may cache it (personal data).\n- `no-cache` — may store, but must revalidate (ETag) before reuse.\n- `no-store` — never store (sensitive data).\n\nSet them on `response.headers` in FastAPI.',
      },
      {
        heading: 'The two hard problems',
        body: '**Invalidation**: when a product price changes, delete `product:42` from Redis in the same code path that updates the database. **Stampede**: when a popular key expires, hundreds of requests miss at once and all hit the database; mitigate with locks, slightly random TTLs, or refreshing before expiry.',
      },
      {
        heading: 'Per-process vs shared cache',
        body: 'An in-memory dict is per worker: 4 workers = 4 separate caches, each with its own misses, and invalidating on one worker does not clear the others. Redis is shared, so one invalidation is seen by all. Use in-memory caches only for data that is identical everywhere and rarely changes (settings, small lookup tables).',
      },
      {
        heading: 'lru_cache for pure functions',
        body: '`@functools.lru_cache(maxsize=1024)` caches results of a function by its arguments, forever (no TTL). Great for settings (`get_settings`) and pure computations; wrong for data that changes.',
      },
    ],
    examples: [
      {
        id: 'cache-ttl-memory',
        title: 'In-memory TTL cache in front of a slow lookup',
        language: 'python',
        filename: 'cache_ttl.py',
        code: `import time
from typing import Any

from fastapi import FastAPI

app = FastAPI()


class TTLCache:
    def __init__(self, ttl_seconds: float) -> None:
        self.ttl = ttl_seconds
        self._data: dict[str, tuple[float, Any]] = {}

    def get(self, key: str) -> Any | None:
        item = self._data.get(key)
        if item is None:
            return None
        expires_at, value = item
        if time.monotonic() > expires_at:  # too old -> forget it
            del self._data[key]
            return None
        return value

    def set(self, key: str, value: Any) -> None:
        self._data[key] = (time.monotonic() + self.ttl, value)


cache = TTLCache(ttl_seconds=30)
db_calls = 0


def slow_db_lookup(city: str) -> dict:
    global db_calls
    db_calls += 1
    time.sleep(0.2)  # pretend this is a slow query or API call
    return {"city": city, "temp_c": 21}


@app.get("/weather/{city}")
def weather(city: str):
    key = f"weather:{city.lower()}"
    if (cached := cache.get(key)) is not None:
        return {**cached, "cache": "HIT"}
    data = slow_db_lookup(city)
    cache.set(key, data)
    return {**data, "cache": "MISS"}


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    c = TestClient(app)
    for _ in range(3):
        t0 = time.perf_counter()
        body = c.get("/weather/Paris").json()
        print(body, f"{(time.perf_counter() - t0) * 1000:.0f} ms")
    print("database calls:", db_calls)`,
        lineByLine: [
          { lines: '9-25', text: 'A tiny TTL cache: each entry stores its expiry time; expired entries are deleted when read.' },
          { lines: '19', text: '`time.monotonic()` never jumps backwards (unlike the wall clock), so expiry is reliable.' },
          { lines: '32-36', text: 'The slow source, counting how often it is really called.' },
          { lines: '41', text: 'Normalise the key (lower-case) so "Paris" and "paris" share an entry.' },
          { lines: '42-46', text: 'Cache-aside: hit → return; miss → load, store, return.' },
        ],
        run: 'python cache_ttl.py',
        output: `{'city': 'Paris', 'temp_c': 21, 'cache': 'MISS'} 232 ms
{'city': 'Paris', 'temp_c': 21, 'cache': 'HIT'} 6 ms
{'city': 'Paris', 'temp_c': 21, 'cache': 'HIT'} 4 ms
database calls: 1`,
        outputNote: 'Real output; the millisecond timings will differ on your machine.',
      },
      {
        id: 'cache-etag',
        title: 'HTTP caching: ETag, If-None-Match and 304',
        language: 'python',
        filename: 'etag.py',
        code: `import hashlib
import json

from fastapi import FastAPI, Request, Response

app = FastAPI()
ARTICLE = {"id": 1, "title": "Caching 101", "body": "..."}


@app.get("/articles/1")
def get_article(request: Request, response: Response):
    body = json.dumps(ARTICLE, sort_keys=True).encode()
    etag = '"' + hashlib.sha256(body).hexdigest()[:16] + '"'
    headers = {"ETag": etag, "Cache-Control": "public, max-age=60"}
    if request.headers.get("if-none-match") == etag:
        return Response(status_code=304, headers=headers)  # "you already have it"
    response.headers.update(headers)
    return ARTICLE


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    c = TestClient(app)
    r1 = c.get("/articles/1")
    print("first :", r1.status_code, dict(etag=r1.headers["etag"], cache_control=r1.headers["cache-control"]), r1.json())
    r2 = c.get("/articles/1", headers={"If-None-Match": r1.headers["etag"]})
    print("second:", r2.status_code, "body bytes =", len(r2.content))
    ARTICLE["title"] = "Caching 102"
    r3 = c.get("/articles/1", headers={"If-None-Match": r1.headers["etag"]})
    print("after edit:", r3.status_code, r3.headers["etag"], r3.json()["title"])`,
        lineByLine: [
          { lines: '12-13', text: 'The ETag is a fingerprint (hash) of the content, in double quotes as the HTTP spec requires.' },
          { lines: '14', text: 'Cache-Control lets browsers/CDNs reuse the response for 60 s without asking at all.' },
          { lines: '15-16', text: 'If the client already has this exact version, answer 304 with no body.' },
          { lines: '17-18', text: 'Otherwise send the full response with the headers.' },
          { lines: '27-29', text: 'After the article changes, the hash changes, so the old ETag no longer matches → full 200 response.' },
        ],
        run: 'python etag.py',
        output: `first : 200 {'etag': '"53ff4ccccf77b3c5"', 'cache_control': 'public, max-age=60'} {'id': 1, 'title': 'Caching 101', 'body': '...'}
second: 304 body bytes = 0
after edit: 200 "7a81df01ad851885" Caching 102`,
        outputNote: 'Real output from FastAPI 0.165.',
      },
      {
        id: 'cache-redis-aside',
        title: 'Cache-aside with Redis (see Redis Integration for setup)',
        language: 'python',
        filename: 'cache_redis.py',
        description: 'The core of the Redis version. The GET part comes from the full app in the next topic (run there against fakeredis); the PUT part is a sketch showing where invalidation goes (`UserIn` and `save_user_to_db` stand for your own schema and database code).',
        code: `@app.get("/users/{user_id}")
async def get_user(user_id: int, r: Redis):
    key = f"user:{user_id}"
    if (cached := await r.get(key)) is not None:  # 1. try the cache
        return {"source": "redis", **json.loads(cached)}
    user = await load_user_from_db(user_id)        # 2. miss -> real source
    await r.set(key, json.dumps(user), ex=300)     # 3. store for 5 minutes
    return {"source": "database", **user}


@app.put("/users/{user_id}")
async def update_user(user_id: int, data: UserIn, r: Redis):
    user = await save_user_to_db(user_id, data)
    await r.delete(f"user:{user_id}")              # 4. invalidate on change
    return user`,
        lineByLine: [
          { lines: '3-5', text: 'Look up the key; Redis stores strings, so the cached value is JSON.' },
          { lines: '6-7', text: 'On a miss, load and store with `ex=300` (TTL in seconds).' },
          { lines: '11-14', text: 'When the data changes, delete the key so the next read reloads fresh data.' },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: 'Caching per-user data under a key without the user id.',
        why: 'User B sees user A\'s data.',
        fix: 'Include every input that changes the result in the key (user id, language, query params).',
      },
      {
        mistake: 'No TTL.',
        why: 'Stale data forever and an ever-growing cache.',
        fix: 'Always set a TTL, even if you also invalidate explicitly.',
      },
      {
        mistake: 'Forgetting to invalidate after updates.',
        why: 'Users see old data until the TTL expires.',
        fix: 'Delete or update the cache key in the same code path as the write.',
      },
      {
        mistake: '`Cache-Control: public` on personal data.',
        why: 'Shared caches/CDNs may serve one user\'s data to another.',
        fix: 'Use `private` or `no-store` for user-specific responses.',
      },
    ],
    bestPractices: [
      'Measure first; cache the slow, hot paths.',
      'Use clear, versioned keys (`v1:product:42`).',
      'Set TTLs; add jitter to avoid stampedes.',
      'Use Redis for shared caches in multi-worker deployments.',
      'Use ETag/Cache-Control for public, read-heavy endpoints.',
    ],
    realWorld:
      'A travel site caches flight-search results from an expensive supplier API in Redis for 5 minutes, keyed by origin, destination, dates and passengers. 80% of searches are hits, cutting supplier costs dramatically. The public "popular destinations" endpoint also sends `Cache-Control: public, max-age=300`, so the CDN answers most of those requests without touching the API.',
    quiz: [
      {
        question: 'What does a 304 Not Modified response tell the client?',
        options: ['The resource was deleted', 'Its cached copy is still valid; reuse it', 'Try again later', 'Authentication failed'],
        answer: 1,
        explanation: 'The ETag matched, so no body is sent.',
      },
      {
        question: 'In cache-aside, what happens on a miss?',
        options: ['Return 404', 'Load from the source, store in cache with a TTL, return it', 'Wait for the cache to fill', 'Clear the cache'],
        answer: 1,
        explanation: 'The application fills the cache on demand.',
      },
      {
        question: 'Why is Redis preferred over a Python dict cache with 4 workers?',
        options: ['Redis is a database of record', 'All workers share one cache and one invalidation', 'Dicts cannot store JSON', 'Redis has no TTL'],
        answer: 1,
        explanation: 'Per-process caches diverge and cannot be invalidated together.',
      },
      {
        question: 'Which header lets browsers/CDNs reuse a response for 60 seconds?',
        options: ['ETag: 60', 'Cache-Control: public, max-age=60', 'Expires-In: 60', 'Retry-After: 60'],
        answer: 1,
        explanation: 'max-age is the freshness lifetime in seconds.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'redis-integration',
    moduleId: 'm14',
    groupId: 'm14-data',
    title: 'Redis Integration (redis-py asyncio)',
    summary: 'Connect FastAPI to Redis with the async redis-py client: one pool in lifespan, a dependency, and common commands for caching, counters and TTLs.',
    kind: 'tool',
    difficulty: 'advanced',
    estimatedMinutes: 30,
    prerequisites: ['lifespan-events', 'startup-shutdown-management', 'async-endpoints'],
    related: ['caching-redis', 'rate-limiting', 'celery-task-queues', 'websockets'],
    keywords: ['redis', 'redis-py', 'redis.asyncio', 'fakeredis', 'key-value', 'incr', 'expire', 'ttl', 'pub/sub', 'docker run redis'],
    learningObjectives: [
      'Explain what Redis is and its typical uses in a web backend',
      'Run Redis locally with Docker',
      'Create one async Redis client in lifespan and inject it with a dependency',
      'Use GET/SET with expiry, INCR and TTL',
      'Test Redis code without a server using fakeredis',
    ],
    what:
      '**Redis** is an in-memory **key-value** data store: you save values under string keys (`user:1` → `{"name": "Ada"}`) and read them back in well under a millisecond. It also has richer types (lists, hashes, sets, sorted sets, streams), atomic counters, key expiry and **pub/sub** messaging.\n\n**redis-py** (`pip install redis`) is the official Python client; `redis.asyncio` is its async version for `async def` endpoints.',
    why:
      'Redis is the Swiss army knife of backends: cache (fast reads), rate-limit counters, sessions, job queues/brokers (Celery, ARQ, RQ), job status storage, leaderboards, distributed locks, and pub/sub to fan out WebSocket messages across servers. Because it is shared by all workers, it solves "state per process" problems.',
    how:
      '1. Start Redis (Docker: `docker run -d --name redis -p 6379:6379 redis:7`).\n2. In lifespan: `app.state.redis = redis.from_url(REDIS_URL, decode_responses=True)`. This creates a client with a **connection pool**; no connection is opened until the first command.\n3. A dependency returns `request.app.state.redis`; endpoints `await r.get(...)`, `await r.set(..., ex=300)`, `await r.incr(...)`.\n4. At shutdown: `await app.state.redis.aclose()`.\n5. Tests and demos: swap in `fakeredis.FakeAsyncRedis()`, which implements the same API in memory.',
    when:
      'When you need fast, shared, short-lived state across processes: caching, counters, rate limits, sessions, queues, locks, pub/sub.',
    whenNot:
      'As your main database for important data (it lives in RAM; persistence options exist but it is not a replacement for PostgreSQL), for large blobs, or for complex queries/joins.',
    where:
      'Almost every scaled web backend: GitHub, Stack Overflow, Twitter/X and countless startups use Redis for caching and queues. Managed versions: AWS ElastiCache, Upstash, Redis Cloud, Azure Cache.',
    analogy:
      'A whiteboard in the office corridor: everyone (all workers) can read and write it instantly, notes can have an expiry time, but you would not keep the company contracts on it.',
    explanation: [
      {
        heading: 'Running Redis locally',
        body: '```bash\ndocker run -d --name redis -p 6379:6379 redis:7\ndocker exec -it redis redis-cli\n127.0.0.1:6379> SET greeting hello EX 60\nOK\n127.0.0.1:6379> GET greeting\n"hello"\n127.0.0.1:6379> TTL greeting\n(integer) 57\n```\n(Typical redis-cli session; your TTL value will differ.)',
      },
      {
        heading: 'Common commands',
        body: '- `SET key value EX 300` / `GET key` — store/read with expiry.\n- `INCR key` — atomic counter (rate limits, views).\n- `EXPIRE key 60` / `TTL key` — set/read remaining lifetime.\n- `DEL key` — invalidate.\n- `HSET/HGETALL` — hashes (objects), `LPUSH/BRPOP` — lists (queues), `ZADD/ZRANGE` — sorted sets (leaderboards).\n- `PUBLISH/SUBSCRIBE` — messaging between servers.',
      },
      {
        heading: 'decode_responses=True',
        body: 'Redis stores bytes. Without `decode_responses=True`, `await r.get("k")` returns `b"..."`. With it, you get `str`. Store objects as JSON strings (`json.dumps` / `json.loads`) or use hashes.',
      },
      {
        heading: 'Configuration and security',
        body: 'Read `REDIS_URL` from the environment (`redis://:password@host:6379/0`, or `rediss://` for TLS). Never expose Redis to the internet; keep it in a private network and require a password/ACL.',
      },
    ],
    examples: [
      {
        id: 'redis-app',
        title: 'Redis client in lifespan + cache-aside + counter',
        language: 'python',
        filename: 'redis_app.py',
        code: `import json
import os
from contextlib import asynccontextmanager
from typing import Annotated

import redis.asyncio as redis
from fastapi import Depends, FastAPI, Request

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # One connection pool for the whole app
    app.state.redis = redis.from_url(REDIS_URL, decode_responses=True)
    yield
    await app.state.redis.aclose()


app = FastAPI(lifespan=lifespan)


def get_redis(request: Request) -> redis.Redis:
    return request.app.state.redis


Redis = Annotated[redis.Redis, Depends(get_redis)]


async def load_user_from_db(user_id: int) -> dict:
    return {"id": user_id, "name": "Ada"}  # pretend this is slow


@app.get("/users/{user_id}")
async def get_user(user_id: int, r: Redis):
    key = f"user:{user_id}"
    if (cached := await r.get(key)) is not None:  # 1. try the cache
        return {"source": "redis", **json.loads(cached)}
    user = await load_user_from_db(user_id)        # 2. miss -> real source
    await r.set(key, json.dumps(user), ex=300)     # 3. store for 5 minutes
    return {"source": "database", **user}


@app.post("/pages/{page}/views")
async def count_view(page: str, r: Redis):
    views = await r.incr(f"views:{page}")  # atomic counter
    return {"page": page, "views": views}


@app.get("/debug/ttl/{key}")
async def ttl(key: str, r: Redis):
    return {"key": key, "ttl_seconds": await r.ttl(key)}`,
        lineByLine: [
          { lines: '6', text: 'The async client from redis-py (`pip install redis`).' },
          { lines: '9', text: 'Connection URL from the environment, with a local default.' },
          { lines: '12-17', text: 'Create the client (and its pool) once at startup; close it at shutdown.' },
          { lines: '23-27', text: 'Dependency + a reusable `Annotated` alias, so endpoints just write `r: Redis` — and tests can override `get_redis`.' },
          { lines: '34-41', text: 'Cache-aside with a 5-minute TTL.' },
          { lines: '44-47', text: '`INCR` creates the key at 0 if missing and increments atomically.' },
          { lines: '50-52', text: '`TTL` returns the remaining lifetime in seconds.' },
        ],
        run: 'docker run -d -p 6379:6379 redis:7 && fastapi dev redis_app.py',
      },
      {
        id: 'redis-fake-demo',
        title: 'Run it without a Redis server (fakeredis)',
        language: 'python',
        filename: 'redis_demo.py',
        description: 'Replace the lifespan with one that creates a `FakeAsyncRedis`. The endpoints run unchanged.',
        code: `# Runs redis_app against an in-process fake Redis (no server needed).
from contextlib import asynccontextmanager

import fakeredis
from fastapi.testclient import TestClient

import redis_app


@asynccontextmanager
async def fake_lifespan(app):
    app.state.redis = fakeredis.FakeAsyncRedis(decode_responses=True)
    yield
    await app.state.redis.aclose()


redis_app.app.router.lifespan_context = fake_lifespan

with TestClient(redis_app.app) as c:
    print(c.get("/users/1").json())
    print(c.get("/users/1").json())
    print(c.get("/debug/ttl/user:1").json())
    for _ in range(3):
        print(c.post("/pages/home/views").json())`,
        lineByLine: [
          { lines: '10-14', text: 'A replacement lifespan that puts a fake Redis on app.state.' },
          { lines: '17', text: 'Swap the app\'s lifespan before starting it (in pytest you would rather override `get_redis`).' },
          { lines: '19-24', text: 'First read is a miss (database), second a hit (redis); TTL is 300 s; the counter increments.' },
        ],
        run: 'pip install redis fakeredis && python redis_demo.py',
        output: `{'source': 'database', 'id': 1, 'name': 'Ada'}
{'source': 'redis', 'id': 1, 'name': 'Ada'}
{'key': 'user:1', 'ttl_seconds': 300}
{'page': 'home', 'views': 1}
{'page': 'home', 'views': 2}
{'page': 'home', 'views': 3}`,
        outputNote: 'Real output with redis-py 8.2 and fakeredis 2.41 (no Redis server was available, so fakeredis was used). With a real Redis server the output is the same.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Creating a new Redis client per request.',
        why: 'Each client has its own pool; you open many connections and lose reuse.',
        fix: 'Create one client in lifespan and share it.',
      },
      {
        mistake: 'Using the sync `redis.Redis` client in `async def` endpoints.',
        why: 'Each call blocks the event loop.',
        fix: 'Use `redis.asyncio`.',
      },
      {
        mistake: 'Storing important data only in Redis.',
        why: 'Eviction, memory limits or a restart without persistence can lose it.',
        fix: 'Keep the source of truth in a database; use Redis as a cache/coordination layer.',
      },
    ],
    bestPractices: [
      'Namespace keys (`app:v1:user:42`) and always set TTLs on cache keys.',
      'Use `decode_responses=True` and JSON for simple values.',
      'Keep Redis private, password-protected, and monitored (memory usage, evictions).',
      'Use fakeredis in unit tests and a real Redis container in integration tests.',
    ],
    realWorld:
      'A ride-hailing API keeps drivers\' latest locations in Redis (with a 30 s TTL so stale drivers disappear), counts API usage per key with INCR, and uses Redis Pub/Sub to forward trip updates to whichever server holds the rider\'s WebSocket.',
    quiz: [
      {
        question: 'Where should the Redis client be created in a FastAPI app?',
        options: ['In every endpoint', 'Once in lifespan, stored on app.state', 'In a Pydantic model', 'In the browser'],
        answer: 1,
        explanation: 'One client with a connection pool, shared by all requests.',
      },
      {
        question: 'What does `await r.set("k", "v", ex=300)` do?',
        options: ['Stores v under k forever', 'Stores v under k and deletes it after 300 s', 'Stores 300 copies', 'Increments k by 300'],
        answer: 1,
        explanation: 'ex sets the expiry in seconds.',
      },
      {
        question: 'How can you test Redis code without a server?',
        options: ['You cannot', 'Use fakeredis, which implements the redis-py API in memory', 'Use SQLite', 'Comment out the Redis calls'],
        answer: 1,
        explanation: 'fakeredis.FakeAsyncRedis is a drop-in replacement for tests.',
      },
    ],
  },
];
