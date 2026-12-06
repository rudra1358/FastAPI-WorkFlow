import type { Project } from '../../types/content';

import mainPy from '../../../../examples/projects/ecommerce-api/app/main.py?raw';
import dependenciesPy from '../../../../examples/projects/ecommerce-api/app/dependencies.py?raw';
import seedPy from '../../../../examples/projects/ecommerce-api/app/seed.py?raw';
import configPy from '../../../../examples/projects/ecommerce-api/app/core/config.py?raw';
import databasePy from '../../../../examples/projects/ecommerce-api/app/core/database.py?raw';
import securityPy from '../../../../examples/projects/ecommerce-api/app/core/security.py?raw';
import exceptionsPy from '../../../../examples/projects/ecommerce-api/app/core/exceptions.py?raw';
import modelsInitPy from '../../../../examples/projects/ecommerce-api/app/models/__init__.py?raw';
import modelTypesPy from '../../../../examples/projects/ecommerce-api/app/models/types.py?raw';
import modelUserPy from '../../../../examples/projects/ecommerce-api/app/models/user.py?raw';
import modelCatalogPy from '../../../../examples/projects/ecommerce-api/app/models/catalog.py?raw';
import modelCartPy from '../../../../examples/projects/ecommerce-api/app/models/cart.py?raw';
import modelOrderPy from '../../../../examples/projects/ecommerce-api/app/models/order.py?raw';
import schemaCommonPy from '../../../../examples/projects/ecommerce-api/app/schemas/common.py?raw';
import schemaUserPy from '../../../../examples/projects/ecommerce-api/app/schemas/user.py?raw';
import schemaCatalogPy from '../../../../examples/projects/ecommerce-api/app/schemas/catalog.py?raw';
import schemaCartPy from '../../../../examples/projects/ecommerce-api/app/schemas/cart.py?raw';
import schemaOrderPy from '../../../../examples/projects/ecommerce-api/app/schemas/order.py?raw';
import repoUsersPy from '../../../../examples/projects/ecommerce-api/app/repositories/users.py?raw';
import repoCatalogPy from '../../../../examples/projects/ecommerce-api/app/repositories/catalog.py?raw';
import repoCartsPy from '../../../../examples/projects/ecommerce-api/app/repositories/carts.py?raw';
import repoOrdersPy from '../../../../examples/projects/ecommerce-api/app/repositories/orders.py?raw';
import svcAuthPy from '../../../../examples/projects/ecommerce-api/app/services/auth.py?raw';
import svcCatalogPy from '../../../../examples/projects/ecommerce-api/app/services/catalog.py?raw';
import svcCartPy from '../../../../examples/projects/ecommerce-api/app/services/cart.py?raw';
import svcOrdersPy from '../../../../examples/projects/ecommerce-api/app/services/orders.py?raw';
import svcPaymentsPy from '../../../../examples/projects/ecommerce-api/app/services/payments.py?raw';
import routerAuthPy from '../../../../examples/projects/ecommerce-api/app/routers/auth.py?raw';
import routerCatalogPy from '../../../../examples/projects/ecommerce-api/app/routers/catalog.py?raw';
import routerCartPy from '../../../../examples/projects/ecommerce-api/app/routers/cart.py?raw';
import routerOrdersPy from '../../../../examples/projects/ecommerce-api/app/routers/orders.py?raw';
import routerAdminPy from '../../../../examples/projects/ecommerce-api/app/routers/admin.py?raw';
import conftestPy from '../../../../examples/projects/ecommerce-api/tests/conftest.py?raw';
import testAuthPy from '../../../../examples/projects/ecommerce-api/tests/test_auth.py?raw';
import testCatalogPy from '../../../../examples/projects/ecommerce-api/tests/test_catalog.py?raw';
import testCartOrdersPy from '../../../../examples/projects/ecommerce-api/tests/test_cart_orders.py?raw';
import testPaymentsPy from '../../../../examples/projects/ecommerce-api/tests/test_payments.py?raw';
import requirementsTxt from '../../../../examples/projects/ecommerce-api/requirements.txt?raw';
import envExample from '../../../../examples/projects/ecommerce-api/.env.example?raw';
import dockerfile from '../../../../examples/projects/ecommerce-api/Dockerfile?raw';
import composeYml from '../../../../examples/projects/ecommerce-api/docker-compose.yml?raw';

const project: Project = {
  id: 'ecommerce-api',
  title: 'E-commerce Backend',
  track: 'backend',
  level: 'advanced',
  levelLabel: 'Advanced',
  icon: 'ShoppingCart',
  color: 'amber',
  summary:
    'A layered shop backend (routers → services → repositories): products, categories and tags, a shopping cart, all-or-nothing checkout with atomic stock updates and exact Decimal money, Stripe-style payment intents and signed webhooks (with a fake provider), pagination, filtering, sorting and admin endpoints.',
  objective:
    'Learn how real backends are organised once they grow beyond a handful of endpoints, and how to get the *hard* parts of commerce right: money without rounding errors, stock that can never go negative even when two people buy at once, orders that are created completely or not at all, and payments confirmed by a provider you can\'t see.',
  features: [
    'Layered architecture: routers (HTTP) → services (business rules) → repositories (SQL)',
    'JWT auth reused from the Authentication System project; admin-only router',
    'Relationships: Category → Products (one-to-many), Products ↔ Tags (many-to-many), Order → OrderItems (one-to-many with cascade)',
    'Product listing: filter by text, category, tag, price range, in-stock; sort by price/name/newest; `limit`/`offset` pagination with `total`',
    'Shopping cart with live line totals and stock checks',
    'Checkout in ONE transaction: atomic `UPDATE ... WHERE stock >= qty`, price snapshots, cart cleared, rollback on any failure',
    'Money as `Decimal` / `NUMERIC(10,2)` everywhere; sent to the payment provider as integer cents',
    '`PaymentProvider` interface with a `FakePaymentProvider`: payment intents, HMAC-signed, idempotent webhooks (no real API calls)',
    'Domain exceptions (NotFound, Conflict, OutOfStock…) converted to HTTP errors by one handler',
    '31 tests including the rollback, concurrency-safe stock, webhook signature and idempotency cases',
  ],
  techStack: ['FastAPI', 'SQLAlchemy 2.0 (relationships, eager loading, atomic UPDATE)', 'Pydantic v2 (generic Page[T], Decimal)', 'pydantic-settings', 'PyJWT + pwdlib', 'PostgreSQL 17 / SQLite', 'HMAC-SHA256 webhooks', 'pytest', 'Docker Compose'],
  prerequisites: [
    'layered-architecture',
    'repository-pattern',
    'service-layer',
    'database-relationships',
    'crud-operations',
    'pagination',
    'current-user-dependency',
    'role-based-access-control',
    'custom-exception-handlers',
    'testing-with-dependency-overrides',
  ],
  architecture: {
    type: 'sequence',
    title: 'Checkout: from cart to paid order',
    caption: 'POST /orders creates the order in one transaction; the payment provider confirms payment later with a webhook.',
    actors: [
      { id: 'client', label: 'Customer app', icon: 'Smartphone', color: 'sky' },
      { id: 'router', label: 'orders router', icon: 'Route', color: 'emerald' },
      { id: 'service', label: 'OrderService', icon: 'Briefcase', color: 'violet' },
      { id: 'repo', label: 'Repositories', icon: 'Layers', color: 'amber' },
      { id: 'db', label: 'PostgreSQL', icon: 'Database', color: 'orange' },
      { id: 'psp', label: 'Payment provider', icon: 'CreditCard', color: 'pink' },
    ],
    steps: [
      { from: 'client', to: 'router', label: 'POST /orders + Bearer token', detail: 'The router only handles HTTP concerns: it authenticates the user (CurrentUser dependency) and asks for an OrderService.' },
      { from: 'router', to: 'service', label: 'service.checkout(user)', detail: 'All business rules live in the service. It does not know about HTTP — it raises domain errors, not HTTPException.' },
      { from: 'service', to: 'repo', label: 'cart items + decrement_stock()', detail: 'For each cart line the ProductRepository runs ONE atomic statement. If it changes 0 rows, there was not enough stock.', payload: 'UPDATE products SET stock = stock - 2\nWHERE id = 1 AND stock >= 2' },
      { from: 'repo', to: 'db', label: 'UPDATE / INSERT (not committed)', detail: 'Stock updates, the order, its items (with copied name + unit price) and the cart DELETE are all part of one open transaction.' },
      { from: 'service', to: 'client', label: '409 Not enough stock → ROLLBACK', detail: 'If any line fails, session.rollback() undoes everything: earlier stock decrements, the order and the cart deletion. The domain error handler turns OutOfStockError into a 409.', error: true },
      { from: 'service', to: 'psp', label: 'create_payment_intent(148.98)', detail: 'The provider is asked to collect 14898 cents. It returns an intent id and a client_secret for the frontend.', payload: '{"id": "pi_fake_a79a…", "amount": 14898, "status": "requires_payment_method"}' },
      { from: 'service', to: 'db', label: 'COMMIT', detail: 'Only now does the order become visible to everyone — with status pending_payment.' },
      { from: 'router', to: 'client', label: '201 order + client_secret', detail: 'The frontend uses the client_secret with the provider\'s SDK to collect card details. Card data never touches our server.' },
      { from: 'psp', to: 'router', label: 'POST /payments/webhook (signed)', detail: 'When the payment succeeds, the provider calls us. We recompute the HMAC-SHA256 signature of the raw body with the shared secret; a mismatch → 400.', payload: '{"type": "payment_intent.succeeded", "data": {"id": "pi_fake_a79a…"}}' },
      { from: 'service', to: 'db', label: 'status = paid', detail: 'Only a pending order changes state, so a retried (duplicate) webhook is harmless. A payment_failed event cancels the order and puts the stock back.' },
    ],
  },
  folderStructure: `ecommerce-api/
├── app/
│   ├── main.py                 # app, lifespan, exception handler, routers
│   ├── dependencies.py         # wiring: session, current user, admin, services, payment provider
│   ├── seed.py                 # python -m app.seed  -> demo data + admin account
│   ├── core/
│   │   ├── config.py           # Settings (pydantic-settings)
│   │   ├── database.py         # engine, SessionLocal, Base, get_db
│   │   ├── security.py         # Argon2 hashing, JWT
│   │   └── exceptions.py       # DomainError family + handler
│   ├── models/                 # SQLAlchemy tables
│   │   ├── types.py            # UTCDateTime column type
│   │   ├── user.py
│   │   ├── catalog.py          # Category, Product, Tag, product_tags (M2M)
│   │   ├── cart.py             # CartItem
│   │   └── order.py            # Order, OrderItem, OrderStatus
│   ├── schemas/                # Pydantic request/response models
│   │   ├── common.py           # Page[T]
│   │   ├── user.py  catalog.py  cart.py  order.py
│   ├── repositories/           # queries only, never commit
│   │   ├── users.py  catalog.py  carts.py  orders.py
│   ├── services/               # business rules, own the transaction
│   │   ├── auth.py  catalog.py  cart.py  orders.py
│   │   └── payments.py         # PaymentProvider protocol + FakePaymentProvider
│   └── routers/                # HTTP layer
│       ├── auth.py  catalog.py  cart.py  orders.py
│       └── admin.py            # every route requires an admin
├── tests/
│   ├── conftest.py             # env + fixtures: client, admin, customer, catalog, payments
│   ├── test_auth.py  test_catalog.py  test_cart_orders.py  test_payments.py
├── .env.example
├── Dockerfile
├── docker-compose.yml          # api (+ auto seed) + postgres
├── requirements.txt
└── pytest.ini`,
  steps: [
    {
      id: 'layers',
      title: '1. Plan the layers before writing code',
      body: 'With ~20 endpoints, putting SQL inside route functions becomes unmanageable. We split responsibilities:\n\n- **Routers** — HTTP only: paths, query parameters, status codes, which user is calling.\n- **Services** — business rules: "you can\'t buy more than is in stock", "an order\'s total is the sum of its lines". They decide when to **commit**.\n- **Repositories** — database queries. They `add`, `select`, `update` but **never commit**, so a service can combine several repository calls into one transaction.\n\nEach layer only calls the layer below it. You can test services without HTTP and swap the database without touching routers.',
      code: [{ language: 'text', code: `HTTP request
   │
   ▼
routers/orders.py      checkout(user, service)          ← knows HTTP
   │
   ▼
services/orders.py     OrderService.checkout(user)       ← knows the rules, owns the transaction
   │
   ▼
repositories/*.py      decrement_stock(), add(order)     ← knows SQL
   │
   ▼
PostgreSQL / SQLite` }],
    },
    {
      id: 'models',
      title: '2. Model the data and its relationships (app/models/)',
      body: 'Three kinds of relationships appear in almost every shop:\n\n- **One-to-many:** a `Category` has many `Product`s (a `category_id` foreign key on products). An `Order` has many `OrderItem`s; `cascade="all, delete-orphan"` saves/deletes items together with their order.\n- **Many-to-many:** a product has many tags and a tag has many products. That needs an **association table** (`product_tags`) holding `(product_id, tag_id)` pairs.\n\nMoney uses `Numeric(10, 2)` — an exact decimal type. `CheckConstraint("stock >= 0")` makes the database itself refuse negative stock, a safety net under the application logic.',
      code: [{ language: 'python', filename: 'app/models/catalog.py', code: `product_tags = Table(
    "product_tags", Base.metadata,
    Column("product_id", ForeignKey("products.id", ondelete="CASCADE"), primary_key=True),
    Column("tag_id", ForeignKey("tags.id", ondelete="CASCADE"), primary_key=True),
)

class Product(Base):
    __tablename__ = "products"
    __table_args__ = (CheckConstraint("stock >= 0", name="ck_products_stock_non_negative"), ...)

    price: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    stock: Mapped[int] = mapped_column(default=0)
    category_id: Mapped[int | None] = mapped_column(ForeignKey("categories.id"), index=True)

    category: Mapped[Category | None] = relationship(back_populates="products")
    tags: Mapped[list[Tag]] = relationship(secondary=product_tags, order_by=Tag.name)` }],
    },
    {
      id: 'money',
      title: '3. Handle money with Decimal, never float',
      body: 'Floats are binary approximations: `0.1 + 0.2 == 0.30000000000000004`. Across thousands of orders those errors add up and totals stop matching invoices.\n\n- In Python: `Decimal("29.99") * 3 == Decimal("89.97")` exactly.\n- In the database: `NUMERIC(10,2)`.\n- In the API: Pydantic serializes `Decimal` as a **string** (`"29.99"`), so JavaScript clients can\'t silently turn it into a float.\n- For the payment provider: integer **cents** (`14898`), which is what Stripe and most providers expect.\n\nThe `Money` type validates input: positive, max 10 digits, at most 2 decimal places (`"10.999"` → 422).',
      code: [
        { language: 'python', filename: 'app/schemas/catalog.py', code: 'Money = Annotated[Decimal, Field(gt=0, max_digits=10, decimal_places=2)]' },
        { language: 'python', filename: 'app/services/payments.py', code: `def to_minor_units(amount: Decimal) -> int:
    """Decimal('59.97') -> 5997."""
    return int((amount * 100).quantize(Decimal("1"), rounding=ROUND_HALF_UP))` },
      ],
      output: `Cart: 2 × "29.99" + 1 × "89.00"
"line_total": "59.98", "line_total": "89.00", "total": "148.98"
payment "amount": 14898`,
    },
    {
      id: 'repositories',
      title: '4. Repositories: filtering, sorting, pagination with a total',
      body: 'The product query is built step by step — each filter is added **only if** the client sent it. Then two queries run:\n\n1. `SELECT count(*) FROM (<filtered query>)` — the **total** number of matches, so the client knows how many pages exist.\n2. The same query with `ORDER BY`, `LIMIT`, `OFFSET` — the current page.\n\n`joinedload` / `selectinload` load each product\'s category and tags in 1–2 extra queries in total instead of one per product (the **N+1 problem**). `Product.id` is added as a tie-breaker so products with equal prices never swap places between pages.',
      code: [{ language: 'python', filename: 'app/repositories/catalog.py', code: `if filters.tag:
    stmt = stmt.where(Product.tags.any(Tag.name == filters.tag.lower()))
if filters.min_price is not None:
    stmt = stmt.where(Product.price >= filters.min_price)
...
total = self.db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
page = (
    stmt.options(joinedload(Product.category), selectinload(Product.tags))
    .order_by(SORT_COLUMNS[sort], Product.id)
    .limit(limit).offset(offset)
)` }],
    },
    {
      id: 'generic-page',
      title: '5. A generic paginated response: Page[T]',
      body: 'Every list endpoint returns the same envelope. A **generic** Pydantic model (`class Page[T]` — Python 3.12 syntax) lets `Page[ProductRead]` and `Page[OrderRead]` share one definition while Swagger still shows the exact item type.\n\n`sort` is typed as a `Literal[...]`, so FastAPI validates it and lists the allowed values in the docs. Real response from `GET /products?limit=2&offset=0&sort=price` (trimmed):',
      code: [{ language: 'python', filename: 'app/schemas/common.py', code: `class Page[T](BaseModel):
    items: list[T]
    total: int
    limit: int
    offset: int` }],
      output: `{
  "items": [
    {"id": 4, "name": "USB-C Hub", "price": "24.99", "stock": 0, ...},
    {"id": 1, "name": "Fluent Python", "price": "29.99", "stock": 12, ...}
  ],
  "total": 5,
  "limit": 2,
  "offset": 0
}`,
    },
    {
      id: 'domain-errors',
      title: '6. Domain exceptions instead of HTTPException in services',
      body: 'Services raise errors that describe **what went wrong in business terms** (`OutOfStockError`), not HTTP. One exception handler registered in `main.py` translates them to JSON with the right status code. Benefits: services stay reusable from a CLI script or background worker, and status codes are consistent across the API.',
      code: [
        { language: 'python', filename: 'app/core/exceptions.py', code: `class DomainError(Exception):
    status_code = 400
    ...
class NotFoundError(DomainError):   status_code = 404
class ConflictError(DomainError):   status_code = 409
class OutOfStockError(ConflictError): pass

async def domain_error_handler(request: Request, exc: DomainError) -> JSONResponse:
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.message})` },
        { language: 'python', filename: 'app/main.py', code: 'app.add_exception_handler(DomainError, domain_error_handler)' },
      ],
      output: `POST /cart/items {"product_id": 5, "quantity": 4}  -> 409
{"detail": "Only 3 of 'Noise-cancelling Headphones' in stock"}`,
    },
    {
      id: 'wiring',
      title: '7. Wire everything with dependencies (app/dependencies.py)',
      body: 'Each request gets one `Session`, and every service created for that request shares it. `get_order_service` also receives the payment provider through `Depends`, so tests (or a future Stripe implementation) can swap it with `app.dependency_overrides[get_payment_provider]`.\n\nThe admin router protects **all** its routes with a single line: `APIRouter(prefix="/admin", dependencies=[Depends(require_admin)])`.',
      code: [{ language: 'python', filename: 'app/dependencies.py', code: `def get_payment_provider() -> PaymentProvider:
    return FakePaymentProvider(get_settings().payment_webhook_secret)

def get_order_service(
    db: DbSession, payments: Annotated[PaymentProvider, Depends(get_payment_provider)]
) -> OrderService:
    return OrderService(db, payments, currency=get_settings().currency)

OrderSvc = Annotated[OrderService, Depends(get_order_service)]` }],
    },
    {
      id: 'cart',
      title: '8. The shopping cart',
      body: 'A cart is just rows in `cart_items` with a unique `(user_id, product_id)` pair. Adding a product that is already in the cart increases its quantity. The cart shows **live** prices (it is not an order yet) and checks stock early to give good feedback — but the authoritative stock check happens at checkout.',
      code: [{ language: 'bash', code: `curl -X POST http://localhost:8000/cart/items -H "Authorization: Bearer $TOKEN" \\
  -H "Content-Type: application/json" -d '{"product_id": 3, "quantity": 1}'` }],
      output: `{
  "items": [
    {"product_id": 1, "name": "Fluent Python", "unit_price": "29.99", "quantity": 2, "line_total": "59.98"},
    {"product_id": 3, "name": "Mechanical Keyboard", "unit_price": "89.00", "quantity": 1, "line_total": "89.00"}
  ],
  "item_count": 3,
  "total": "148.98"
}`,
    },
    {
      id: 'checkout',
      title: '9. Checkout in one transaction',
      body: 'This is the most important function in the project. A **transaction** is a group of database changes that succeed or fail *together*.\n\n- Stock is reduced with `UPDATE ... SET stock = stock - :q WHERE id = :id AND stock >= :q`. The check and the change are one statement executed by the database, so two simultaneous buyers can\'t both get the last item. (Reading `stock`, checking in Python and then writing would be a **race condition**.)\n- Each `OrderItem` copies the product name and price — a **snapshot**. Changing a price later never changes past orders.\n- `flush()` sends the INSERTs so `order.id` exists, but nothing is committed yet.\n- Any exception → `rollback()`: stock, order and cart are restored exactly.\n\nWe verified the race against PostgreSQL: two customers each tried to buy 2 of the last 3 headphones at the same instant.',
      code: [{ language: 'python', filename: 'app/services/orders.py', code: `try:
    order = Order(user_id=user.id, status=OrderStatus.pending_payment, total=Decimal("0.00"))
    total = Decimal("0.00")
    for ci in cart_items:
        product = ci.product
        if not product.is_active or not self.products.decrement_stock(product.id, ci.quantity):
            raise OutOfStockError(f"Not enough stock for '{product.name}'")
        line_total = product.price * ci.quantity
        order.items.append(OrderItem(product_id=product.id, product_name=product.name,
                                     unit_price=product.price, quantity=ci.quantity,
                                     line_total=line_total))
        total += line_total
    order.total = total
    self.orders.add(order)
    self.carts.clear(user.id)
    self.db.flush()
    intent = self.payments.create_payment_intent(amount=total, currency=self.currency,
                                                 metadata={"order_id": str(order.id)})
    order.payment_intent_id = intent.id
    self.db.commit()
except Exception:
    self.db.rollback()
    raise` }],
      output: `carol adds 2 headphones -> 200
dave adds 2 headphones -> 200
carol checkout -> 201 pending_payment
dave checkout -> 409 Not enough stock for 'Noise-cancelling Headphones'
stock left: 1`,
    },
    {
      id: 'payments',
      title: '10. Payments: intents and signed webhooks (Stripe-style)',
      body: 'Real payment providers (Stripe, Adyen, PayPal…) work in two phases:\n\n1. **Payment intent.** At checkout, the backend asks the provider to prepare a payment for an amount (in cents). The provider returns an `id` and a `client_secret`. The frontend uses the secret with the provider\'s JavaScript SDK to collect the card — card numbers never touch your server, which keeps you out of most PCI compliance scope.\n2. **Webhook.** When the bank approves (seconds or minutes later, maybe after 3-D Secure), the provider sends an HTTP POST to your `/payments/webhook`. You **must verify its signature** — otherwise anyone could POST "payment succeeded" and get free goods.\n\nWebhooks can arrive **more than once** or out of order, so the handler is **idempotent**: only a `pending_payment` order changes state.\n\n`PaymentProvider` is a `Protocol` (an interface). `FakePaymentProvider` implements it with no network calls, so development and tests run offline. A `StripePaymentProvider` would implement the same two methods with the official `stripe` SDK (`stripe.PaymentIntent.create(...)` and `stripe.Webhook.construct_event(...)`) — this project deliberately calls no real API.',
      code: [
        { language: 'python', filename: 'app/services/payments.py', code: `class PaymentProvider(Protocol):
    def create_payment_intent(self, amount: Decimal, currency: str, metadata: dict[str, str]) -> PaymentIntent: ...
    def parse_webhook(self, payload: bytes, signature: str) -> dict[str, Any]: ...

class FakePaymentProvider:
    def sign(self, payload: bytes) -> str:
        return hmac.new(self.webhook_secret.encode(), payload, hashlib.sha256).hexdigest()

    def parse_webhook(self, payload: bytes, signature: str) -> dict[str, Any]:
        if not hmac.compare_digest(self.sign(payload), signature):
            raise InvalidSignatureError("Invalid webhook signature")
        return json.loads(payload)` },
        { language: 'python', filename: 'simulate the provider calling us', code: `payload = json.dumps({"type": "payment_intent.succeeded", "data": {"id": intent_id}}).encode()
sig = hmac.new(b"whsec_change_me", payload, hashlib.sha256).hexdigest()
httpx.post(f"{BASE}/payments/webhook", content=payload, headers={"X-Signature": sig})` },
      ],
      output: `bad signature  -> 400 {"detail": "Invalid signature"}
good signature -> 200 {"received": true, "order_id": 1, "status": "paid"}`,
    },
    {
      id: 'admin',
      title: '11. Admin endpoints',
      body: 'Admins manage the catalog: create categories and products (tags are created on the fly and lower-cased), update prices/stock, hide products with `is_active=false`, and see every order. Customers get **403**, anonymous callers **401**. Products are never deleted — order items still reference them — they are deactivated instead.',
      code: [{ language: 'bash', code: `curl -X POST http://localhost:8000/admin/products -H "Authorization: Bearer $ADMIN_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"name": "Python Stickers", "description": "Pack of 10", "price": "4.50", "stock": 100, "category_id": 2, "tags": ["Python", "swag"]}'` }],
      output: `{
  "id": 6,
  "name": "Python Stickers",
  "description": "Pack of 10",
  "price": "4.50",
  "stock": 100,
  "is_active": true,
  "category": {"id": 2, "name": "Electronics", "slug": "electronics"},
  "tags": ["python", "swag"],
  "created_at": "2026-12-05T20:09:59.906768Z"
}`,
    },
    {
      id: 'tests',
      title: '12. Test the business rules',
      body: 'Fixtures build a realistic world in a few lines: an admin, two customers and a catalog created **through the admin API**. The most valuable tests check rules that are easy to break later:\n\n- **All-or-nothing:** the second cart line fails → the first line\'s stock is unchanged, the cart is intact, no order exists.\n- **Snapshots:** raising a product\'s price does not change an existing order\'s total.\n- **Webhooks:** wrong signature → 400 and order still pending; duplicate/late events don\'t flip a paid order; a failed payment restocks.',
      code: [
        { language: 'python', filename: 'tests/test_cart_orders.py', code: `def test_checkout_is_all_or_nothing(client, admin, customer, catalog):
    book, apps = catalog["Fluent Python"], catalog["Data-Intensive Apps"]
    add(client, customer, book, 1)
    add(client, customer, apps, 5)
    client.patch(f"/admin/products/{apps['id']}", json={"stock": 2}, headers=admin)

    r = client.post("/orders", headers=customer)
    assert r.status_code == 409
    assert stock_of(book["id"]) == 12                       # rolled back
    assert len(client.get("/cart", headers=customer).json()["items"]) == 2` },
        { language: 'bash', code: 'pytest -q' },
      ],
      output: `...............................                                          [100%]
31 passed in 10.71s`,
    },
    {
      id: 'docker',
      title: '13. Run on PostgreSQL with Docker Compose',
      body: 'The compose file starts PostgreSQL 17 and the API; the API seeds demo data (only if the database is empty) and then starts. Every response shown on this page was captured from this stack.',
      code: [
        { language: 'yaml', filename: 'docker-compose.yml', code: composeYml },
        { language: 'bash', code: 'docker compose up --build -d\ndocker compose logs api' },
      ],
      output: `api-1  | Seeded 5 products and admin@shop.dev / admin-pass-123
api-1  |
api-1  |  ⚡️ Starting FastAPI in production mode
api-1  |  🐍 Using import string: app.main:app
api-1  |  🌐 Server started at http://0.0.0.0:8000
api-1  |     Documentation at http://0.0.0.0:8000/docs
api-1  | INFO:     Started server process [105]
api-1  | INFO:     Waiting for application startup.
api-1  | INFO:     Application startup complete.
api-1  | INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)`,
    },
  ],
  files: [
    { path: 'app/main.py', language: 'python', code: mainPy, explanation: 'Creates the app, registers the domain-error handler once, and includes all routers. Importing `app.models` makes sure every table is registered before `create_all`.' },
    { path: 'app/dependencies.py', language: 'python', code: dependenciesPy, explanation: 'Composition root: builds per-request services that share one Session, resolves the current user/admin, provides the payment provider, and reads the raw request body for webhook signature checks.' },
    { path: 'app/core/config.py', language: 'python', code: configPy, explanation: 'All settings, overridable by environment variables: database URL, JWT secret, webhook secret, currency.' },
    { path: 'app/core/database.py', language: 'python', code: databasePy, explanation: 'Engine for SQLite or PostgreSQL, session factory, declarative Base and the `get_db` dependency.' },
    { path: 'app/core/security.py', language: 'python', code: securityPy, explanation: 'The auth pattern from the Authentication System project, condensed: Argon2 hashing and access-token JWTs.' },
    { path: 'app/core/exceptions.py', language: 'python', code: exceptionsPy, explanation: 'Domain exceptions with a status code each, and the single handler that turns them into `{"detail": ...}` responses.' },
    { path: 'app/models/__init__.py', language: 'python', code: modelsInitPy, explanation: 'Imports every model so `Base.metadata` contains all tables.' },
    { path: 'app/models/types.py', language: 'python', code: modelTypesPy, explanation: 'A `TypeDecorator` that guarantees timezone-aware UTC datetimes on both PostgreSQL and SQLite, so `created_at` is always serialized with a `Z`.' },
    { path: 'app/models/user.py', language: 'python', code: modelUserPy, explanation: 'Customer/admin accounts (`is_admin` flag).' },
    { path: 'app/models/catalog.py', language: 'python', code: modelCatalogPy, explanation: 'Category (one-to-many to products), Tag and the `product_tags` association table (many-to-many), Product with exact `Numeric` price and database CHECK constraints.' },
    { path: 'app/models/cart.py', language: 'python', code: modelCartPy, explanation: 'Cart lines with a unique (user, product) pair and a positive-quantity constraint.' },
    { path: 'app/models/order.py', language: 'python', code: modelOrderPy, explanation: 'Order with a status enum and unique payment intent id; OrderItem stores a snapshot of name and price. Items cascade with their order.' },
    { path: 'app/schemas/common.py', language: 'python', code: schemaCommonPy, explanation: 'The generic `Page[T]` envelope used by every list endpoint.' },
    { path: 'app/schemas/user.py', language: 'python', code: schemaUserPy, explanation: 'Registration input, public user output and the token response.' },
    { path: 'app/schemas/catalog.py', language: 'python', code: schemaCatalogPy, explanation: 'The reusable `Money` type, product create/update inputs, and `ProductRead`, whose validator turns Tag objects into plain names.' },
    { path: 'app/schemas/cart.py', language: 'python', code: schemaCartPy, explanation: 'Cart inputs (quantity 1–100) and the computed cart view.' },
    { path: 'app/schemas/order.py', language: 'python', code: schemaOrderPy, explanation: 'Order output, the payment intent returned at checkout, and the webhook acknowledgement.' },
    { path: 'app/repositories/users.py', language: 'python', code: repoUsersPy, explanation: 'User lookups.' },
    { path: 'app/repositories/catalog.py', language: 'python', code: repoCatalogPy, explanation: 'Product listing with optional filters, total count, eager loading and stable sorting; the atomic `decrement_stock`; tag get-or-create.' },
    { path: 'app/repositories/carts.py', language: 'python', code: repoCartsPy, explanation: 'Cart queries, including one bulk `DELETE` to clear a cart.' },
    { path: 'app/repositories/orders.py', language: 'python', code: repoOrdersPy, explanation: 'Order lookups by id or payment intent, and paginated listing (per user or all).' },
    { path: 'app/services/auth.py', language: 'python', code: svcAuthPy, explanation: 'Registration (409 on duplicate email) and timing-safe login.' },
    { path: 'app/services/catalog.py', language: 'python', code: svcCatalogPy, explanation: 'Category and product rules: unique slugs, category must exist, partial updates, inactive products hidden from the public.' },
    { path: 'app/services/cart.py', language: 'python', code: svcCartPy, explanation: 'Builds the cart view with Decimal totals and enforces stock/availability when adding or changing items.' },
    { path: 'app/services/orders.py', language: 'python', code: svcOrdersPy, explanation: 'Checkout as one transaction with rollback, order access rules (owner or admin), and idempotent webhook handling that restocks on failed payments.' },
    { path: 'app/services/payments.py', language: 'python', code: svcPaymentsPy, explanation: 'The `PaymentProvider` protocol, `to_minor_units`, and `FakePaymentProvider` with HMAC-SHA256 webhook signing and constant-time verification.' },
    { path: 'app/routers/auth.py', language: 'python', code: routerAuthPy, explanation: 'Register, login (email goes in the OAuth2 `username` field) and `/users/me`.' },
    { path: 'app/routers/catalog.py', language: 'python', code: routerCatalogPy, explanation: 'Public catalog: categories, product list with validated query parameters, product detail.' },
    { path: 'app/routers/cart.py', language: 'python', code: routerCartPy, explanation: 'Cart CRUD for the logged-in user; every endpoint returns the updated cart.' },
    { path: 'app/routers/orders.py', language: 'python', code: routerOrdersPy, explanation: 'Checkout, order history, order detail and the provider webhook (authenticated by signature, not JWT).' },
    { path: 'app/routers/admin.py', language: 'python', code: routerAdminPy, explanation: 'Admin-only routes, all protected by one router-level dependency.' },
    { path: 'app/seed.py', language: 'python', code: seedPy, explanation: 'Idempotent demo-data script: admin account, two categories, five products with tags.' },
    { path: 'tests/conftest.py', language: 'python', code: conftestPy, explanation: 'Test environment variables, a fresh in-memory database per test, and fixtures for admin/customer tokens, a sample catalog and the fake payment provider.' },
    { path: 'tests/test_auth.py', language: 'python', code: testAuthPy, explanation: 'Registration, duplicate email and wrong password.' },
    { path: 'tests/test_catalog.py', language: 'python', code: testCatalogPy, explanation: 'Admin permissions, price validation, pagination totals, every filter and sort, hidden products, partial updates and UTC datetimes.' },
    { path: 'tests/test_cart_orders.py', language: 'python', code: testCartOrdersPy, explanation: 'Cart math, stock limits, checkout success, all-or-nothing rollback, ownership (403), price snapshots and the admin order view.' },
    { path: 'tests/test_payments.py', language: 'python', code: testPaymentsPy, explanation: 'Cents conversion and the webhook lifecycle: success, idempotency, failure + restock, bad signature, unknown intent.' },
    { path: 'requirements.txt', language: 'text', code: requirementsTxt, explanation: 'Dependencies (no payment SDK is needed for the fake provider).' },
    { path: '.env.example', language: 'bash', code: envExample, explanation: 'Settings template including the webhook secret.' },
    { path: 'Dockerfile', language: 'dockerfile', code: dockerfile, explanation: 'Slim Python image serving the app with `fastapi run`.' },
    { path: 'docker-compose.yml', language: 'yaml', code: composeYml, explanation: 'PostgreSQL 17 with a healthcheck, and the API which seeds then starts.' },
  ],
  endpoints: [
    { method: 'POST', path: '/auth/register', description: 'Create a customer account.', request: '{"email": "ann@example.com", "full_name": "Ann", "password": "ann-pass-123"}', response: `201 Created
{"id": 2, "email": "ann@example.com", "full_name": "Ann", "is_admin": false}` },
    { method: 'POST', path: '/auth/token', description: 'Login with form data (`username` = email, `password`). Returns a bearer token.', request: 'username=ann@example.com&password=ann-pass-123', response: '{"access_token": "eyJhbGciOiJIUzI1NiIs...", "token_type": "bearer"}' },
    { method: 'GET', path: '/categories', description: 'All categories.', response: `[
  {"id": 1, "name": "Books", "slug": "books"},
  {"id": 2, "name": "Electronics", "slug": "electronics"}
]` },
    { method: 'GET', path: '/products', description: 'Paginated, filterable, sortable product list. Query: `q`, `category`, `tag`, `min_price`, `max_price`, `in_stock`, `sort` (newest|price|-price|name|-name), `limit` (1–100), `offset`.', request: 'GET /products?category=electronics&in_stock=true&sort=-price', response: `200 OK
{
  "items": [
    {
      "id": 5,
      "name": "Noise-cancelling Headphones",
      "description": "",
      "price": "149.00",
      "stock": 3,
      "is_active": true,
      "category": {"id": 2, "name": "Electronics", "slug": "electronics"},
      "tags": ["audio", "bestseller"],
      "created_at": "2026-12-05T20:09:53.650062Z"
    },
    {
      "id": 3,
      "name": "Mechanical Keyboard",
      "description": "",
      "price": "89.00",
      "stock": 8,
      "is_active": true,
      "category": {"id": 2, "name": "Electronics", "slug": "electronics"},
      "tags": ["keyboard"],
      "created_at": "2026-12-05T20:09:53.643395Z"
    }
  ],
  "total": 2,
  "limit": 20,
  "offset": 0
}` },
    { method: 'GET', path: '/products', description: 'Invalid sort values are rejected by the `Literal` type.', request: 'GET /products?sort=cheapest', response: `422 Unprocessable Content
{"detail": [{"type": "literal_error", "loc": ["query", "sort"], "msg": "Input should be 'newest', 'price', '-price', 'name' or '-name'", "input": "cheapest", "ctx": {"expected": "'newest', 'price', '-price', 'name' or '-name'"}}]}` },
    { method: 'GET', path: '/products/{product_id}', description: 'One active product (404 if missing or hidden).', request: 'GET /products/1', response: `{"id": 1, "name": "Fluent Python", "description": "", "price": "29.99", "stock": 10, "is_active": true, "category": {"id": 1, "name": "Books", "slug": "books"}, "tags": ["bestseller", "python"], "created_at": "2026-12-05T20:09:53.632840Z"}` },
    { method: 'GET', path: '/cart', description: 'The current user\'s cart with totals.', auth: true, response: '{"items": [], "item_count": 0, "total": "0.00"}' },
    { method: 'POST', path: '/cart/items', description: 'Add a product (or increase its quantity). 409 if not enough stock.', auth: true, request: '{"product_id": 3, "quantity": 1}', response: `200 OK
{"items": [{"product_id": 1, "name": "Fluent Python", "unit_price": "29.99", "quantity": 2, "line_total": "59.98"}, {"product_id": 3, "name": "Mechanical Keyboard", "unit_price": "89.00", "quantity": 1, "line_total": "89.00"}], "item_count": 3, "total": "148.98"}

{"product_id": 5, "quantity": 4} -> 409 {"detail": "Only 3 of 'Noise-cancelling Headphones' in stock"}` },
    { method: 'PATCH', path: '/cart/items/{product_id}', description: 'Set the quantity of a cart line.', auth: true, request: '{"quantity": 4}', response: 'The updated cart (same shape as GET /cart).' },
    { method: 'DELETE', path: '/cart/items/{product_id}', description: 'Remove a line from the cart.', auth: true, response: 'The updated cart (same shape as GET /cart).' },
    { method: 'POST', path: '/orders', description: 'Checkout: create an order from the cart in one transaction and create a payment intent. 400 for an empty cart, 409 if stock ran out.', auth: true, response: `201 Created
{
  "order": {
    "id": 1,
    "status": "pending_payment",
    "total": "148.98",
    "payment_intent_id": "pi_fake_a79a48ac13129c81",
    "created_at": "2026-12-05T20:09:59.966858Z",
    "items": [
      {"product_id": 1, "product_name": "Fluent Python", "unit_price": "29.99", "quantity": 2, "line_total": "59.98"},
      {"product_id": 3, "product_name": "Mechanical Keyboard", "unit_price": "89.00", "quantity": 1, "line_total": "89.00"}
    ]
  },
  "payment": {
    "id": "pi_fake_a79a48ac13129c81",
    "client_secret": "pi_fake_a79a48ac13129c81_secret_f9ceb074591d6191",
    "amount": 14898,
    "currency": "usd",
    "status": "requires_payment_method"
  }
}

Empty cart -> 400 {"detail": "Your cart is empty"}` },
    { method: 'GET', path: '/orders', description: 'The current user\'s orders, newest first, paginated.', auth: true, request: 'GET /orders?limit=20&offset=0', response: `{"items": [{"id": 1, "status": "paid", "total": "148.98", "payment_intent_id": "pi_fake_a79a48ac13129c81", "created_at": "2026-12-05T20:09:59.966858Z", "items": [...]}], "total": 1, "limit": 20, "offset": 0}` },
    { method: 'GET', path: '/orders/{order_id}', description: 'One order. 403 if it belongs to someone else (admins may see all), 404 if missing.', auth: true, response: 'Same shape as an item of GET /orders.' },
    { method: 'POST', path: '/payments/webhook', description: 'Called by the payment provider. Authenticated by the `X-Signature` HMAC header, not by JWT.', request: `X-Signature: <hex HMAC-SHA256 of the raw body>

{"type": "payment_intent.succeeded", "data": {"id": "pi_fake_a79a48ac13129c81"}}`, response: `200 OK
{"received": true, "order_id": 1, "status": "paid"}

Wrong signature -> 400 {"detail": "Invalid signature"}` },
    { method: 'POST', path: '/admin/categories', description: 'Admin: create a category (slug generated). 409 if it exists.', auth: true, request: '{"name": "Books"}', response: '201 Created\n{"id": 1, "name": "Books", "slug": "books"}' },
    { method: 'POST', path: '/admin/products', description: 'Admin: create a product. Customers get 403.', auth: true, request: '{"name": "Python Stickers", "description": "Pack of 10", "price": "4.50", "stock": 100, "category_id": 2, "tags": ["Python", "swag"]}', response: `201 Created
{"id": 6, "name": "Python Stickers", "description": "Pack of 10", "price": "4.50", "stock": 100, "is_active": true, "category": {"id": 2, "name": "Electronics", "slug": "electronics"}, "tags": ["python", "swag"], "created_at": "2026-12-05T20:09:59.906768Z"}

As a customer -> 403 {"detail": "Admin privileges required"}` },
    { method: 'PATCH', path: '/admin/products/{product_id}', description: 'Admin: partial update (price, stock, tags, is_active…).', auth: true, request: '{"stock": 20, "price": "19.90"}', response: `{"id": 4, "name": "USB-C Hub", "description": "", "price": "19.90", "stock": 20, "is_active": true, "category": {"id": 2, "name": "Electronics", "slug": "electronics"}, "tags": ["accessories"], "created_at": "2026-12-05T20:09:53.648579Z"}` },
    { method: 'GET', path: '/admin/products', description: 'Admin: all products including inactive ones.', auth: true, response: 'Page[ProductRead]' },
    { method: 'GET', path: '/admin/orders', description: 'Admin: every customer\'s orders, paginated.', auth: true, response: 'Page[OrderRead]' },
  ],
  testing: `\`\`\`bash
pytest -q
\`\`\`

Real output:

\`\`\`text
...............................                                          [100%]
31 passed in 10.71s
\`\`\`

**What each file proves:**
- \`test_auth.py\` (3): register → login → \`/users/me\`; duplicate email 409; wrong password 401.
- \`test_catalog.py\` (11): 401/403 on admin routes, price validation (\`0\`, \`-5\`, \`10.999\` → 422), \`total\` + pages, every filter and sort, hidden products, partial update, UTC datetimes.
- \`test_cart_orders.py\` (11): Decimal totals (\`3 × 29.99 = "89.97"\`), stock limits, checkout creates order + intent and reserves stock, **all-or-nothing rollback**, ownership 403, price snapshot, admin sees all orders.
- \`test_payments.py\` (6): cents conversion, paid on success, idempotent webhooks, cancel + restock on failure, bad signature rejected, unknown intent acknowledged.

Tests run on in-memory SQLite. In addition, the full flow (every response on this page) and a **concurrent checkout race** were run by hand against PostgreSQL 17 in Docker Compose: of two simultaneous buyers for the last items, exactly one got 201 and the other 409, and stock never went negative.

> Most of the ~10 s is Argon2 password hashing in the fixtures — slow on purpose. In a big suite you could override the hasher with a fast one in tests.`,
  commonErrors: [
    {
      mistake: 'Totals like `"148.97999999999999"` or `0.30000000000000004`',
      why: 'Money was stored or calculated as `float` somewhere (a `Float` column, `float(price)`, or a JSON number parsed as float on the client).',
      fix: 'Use `Decimal` in Python, `Numeric(10, 2)` in the database, strings in JSON and integer cents for payment providers. Create Decimals from strings: `Decimal("29.99")`, never `Decimal(29.99)`.',
    },
    {
      mistake: 'Stock goes negative or two customers buy the last item',
      why: 'The code reads `product.stock`, checks it in Python, then writes `product.stock -= qty`. Between the read and the write another request did the same (a race condition).',
      fix: 'Let the database do check-and-change in one statement: `UPDATE ... SET stock = stock - :q WHERE id = :id AND stock >= :q` and check `rowcount`. Keep a `CHECK (stock >= 0)` constraint as a safety net.',
    },
    {
      mistake: 'Half an order is saved after an error (stock reduced but no order)',
      why: 'The code committed after each step, or a repository committed by itself, so a later failure could not undo earlier changes.',
      fix: 'Repositories never commit. The service does all steps, then one `commit()`; on any exception it calls `rollback()`.',
    },
    {
      mistake: 'Product list takes hundreds of queries (slow page, many SQL lines in the log)',
      why: 'The N+1 problem: one query for 20 products, then one more query *per product* for its category and another for its tags when Pydantic reads them.',
      fix: 'Eager-load relationships: `.options(joinedload(Product.category), selectinload(Product.tags))`. Turn on `echo=True` on the engine to see the queries.',
    },
    {
      mistake: 'Webhook signature never matches',
      why: 'The signature is computed over the *exact raw bytes*. Parsing the JSON first (e.g. receiving it as a Pydantic model or `request.json()`) and re-serializing changes spacing/key order.',
      fix: 'Read `await request.body()` (the `RawBody` dependency) and verify before parsing. Make sure you use the right secret for the right environment.',
    },
    {
      mistake: 'Orders marked paid twice / cancelled after being paid',
      why: 'Providers retry webhooks and may deliver them out of order. A handler that blindly applies every event is not idempotent.',
      fix: 'Only act when the order is in the expected state (`pending_payment`), store the provider event id if you need full deduplication, and always return 2xx for events you have already processed.',
    },
    {
      mistake: '`SyntaxError` at `class Page[T](BaseModel):`',
      why: 'The `class Name[T]` generic syntax (PEP 695) needs Python 3.12 or newer.',
      fix: 'Use Python 3.12+ (the Dockerfile does), or on older versions write `T = TypeVar("T")` and `class Page(BaseModel, Generic[T])`.',
    },
    {
      mistake: '`sqlalchemy.exc.IntegrityError: UNIQUE constraint failed: tags.name`',
      why: 'With `autoflush=False`, a new Tag added to the session is not yet in the database, so a second lookup for the same name doesn\'t find it and creates a duplicate.',
      fix: 'Flush after creating new tags (as `TagRepository.get_or_create_many` does) — flush sends the INSERT without committing.',
    },
  ],
  deployment: `### Docker Compose (API + PostgreSQL)

\`\`\`bash
export SECRET_KEY=$(python -c "import secrets; print(secrets.token_hex(32))")
export PAYMENT_WEBHOOK_SECRET=whsec_$(python -c "import secrets; print(secrets.token_hex(16))")
docker compose up --build -d
open http://localhost:8000/docs      # admin@shop.dev / admin-pass-123 (change it!)
\`\`\`

### Render / Railway

1. Create a managed PostgreSQL database; copy its URL and change the prefix to \`postgresql+psycopg://\`.
2. Create a Web Service from the repository using the Dockerfile.
3. Environment variables: \`DATABASE_URL\`, \`SECRET_KEY\`, \`PAYMENT_WEBHOOK_SECRET\`, \`CURRENCY\`.
4. Run \`python -m app.seed\` once from the platform shell if you want demo data.
5. Check current pricing for the web service and the database.

### Going live with a real payment provider
- Implement \`StripePaymentProvider\` (same two methods) with the official SDK, and return it from \`get_payment_provider\`.
- Register \`https://<your-domain>/payments/webhook\` in the provider dashboard and put its signing secret in \`PAYMENT_WEBHOOK_SECRET\`.
- Use the provider's **test mode** keys until everything works end to end.
- Replace \`create_all\` with Alembic migrations, and add a scheduled job that cancels \`pending_payment\` orders older than e.g. 30 minutes (releasing their stock).`,
  sourcePath: 'examples/projects/ecommerce-api',
  scopeNote:
    'Fully implemented and tested: auth, catalog with relationships, filtering/sorting/pagination, cart, transactional checkout with atomic stock, Decimal money, admin endpoints and the complete intent + webhook flow with a fake provider. Verified on PostgreSQL 17 via Docker Compose, including a concurrent checkout race. Described only (not implemented): a real Stripe integration (no real payment API is called), refunds, shipping/taxes, expiring unpaid orders, and Alembic migrations (see Production-Ready Backend).',
};

export default project;
