# E-commerce Backend (advanced project)

A layered FastAPI shop backend: **routers → services → repositories → database**.

- JWT auth (register, login, `/users/me`), admin-only endpoints
- Categories (one-to-many), tags (many-to-many), products with `Decimal` prices
- Product listing with filtering (`q`, `category`, `tag`, `min_price`, `max_price`, `in_stock`),
  sorting (`newest`, `price`, `-price`, `name`, `-name`) and pagination (`limit`/`offset` + `total`)
- Shopping cart with live totals
- Checkout: cart → order in **one transaction**, atomic stock decrement, price snapshots
- Payments: a `PaymentProvider` interface + `FakePaymentProvider` (payment intents and
  HMAC-signed webhooks, Stripe-style). **No real payment API is called.**
- Domain exceptions mapped to HTTP errors in one place

## Run
```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python -m app.seed                 # demo data + admin@shop.dev / admin-pass-123
fastapi dev app/main.py            # http://127.0.0.1:8000/docs
```

With PostgreSQL: `docker compose up --build` (seeds automatically).

## Tests
```bash
pytest -q          # 31 tests, in-memory SQLite
```

## Layers
| Layer | Folder | Knows about |
|-------|--------|-------------|
| Routers | `app/routers/` | HTTP: paths, status codes, query params, auth dependencies |
| Services | `app/services/` | Business rules: stock checks, totals, order lifecycle |
| Repositories | `app/repositories/` | SQL queries via SQLAlchemy; never commit |
| Models | `app/models/` | Tables and relationships |
