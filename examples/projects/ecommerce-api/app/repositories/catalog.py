"""Repositories only build and run queries. They never commit - the service decides
when a unit of work is complete."""
from dataclasses import dataclass
from decimal import Decimal
from typing import Literal

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session, joinedload, selectinload

from app.models import Category, Product, Tag

ProductSort = Literal["newest", "price", "-price", "name", "-name"]

SORT_COLUMNS = {
    "newest": Product.created_at.desc(),
    "price": Product.price.asc(),
    "-price": Product.price.desc(),
    "name": Product.name.asc(),
    "-name": Product.name.desc(),
}


@dataclass
class ProductFilters:
    q: str | None = None
    category: str | None = None   # category slug
    tag: str | None = None
    min_price: Decimal | None = None
    max_price: Decimal | None = None
    in_stock: bool | None = None
    include_inactive: bool = False


class CategoryRepository:
    def __init__(self, db: Session):
        self.db = db

    def list(self) -> list[Category]:
        return list(self.db.scalars(select(Category).order_by(Category.name)))

    def get(self, category_id: int) -> Category | None:
        return self.db.get(Category, category_id)

    def get_by_slug(self, slug: str) -> Category | None:
        return self.db.scalar(select(Category).where(Category.slug == slug))

    def add(self, category: Category) -> Category:
        self.db.add(category)
        return category


class TagRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_or_create_many(self, names: list[str]) -> list[Tag]:
        clean = sorted({n.strip().lower() for n in names if n.strip()})
        existing = {t.name: t for t in self.db.scalars(select(Tag).where(Tag.name.in_(clean)))}
        new = [Tag(name=n) for n in clean if n not in existing]
        self.db.add_all(new)
        self.db.flush()  # INSERT new tags now (not a commit) so the next lookup can find them
        return [existing.get(n) or next(t for t in new if t.name == n) for n in clean]


class ProductRepository:
    def __init__(self, db: Session):
        self.db = db

    def get(self, product_id: int) -> Product | None:
        return self.db.get(Product, product_id)

    def add(self, product: Product) -> Product:
        self.db.add(product)
        return product

    def list(
        self, filters: ProductFilters, sort: ProductSort, limit: int, offset: int
    ) -> tuple[list[Product], int]:
        stmt = select(Product)
        if not filters.include_inactive:
            stmt = stmt.where(Product.is_active.is_(True))
        if filters.q:
            stmt = stmt.where(Product.name.ilike(f"%{filters.q}%"))
        if filters.category:
            stmt = stmt.join(Product.category).where(Category.slug == filters.category)
        if filters.tag:
            # EXISTS (SELECT 1 FROM product_tags JOIN tags ... WHERE tags.name = :tag)
            stmt = stmt.where(Product.tags.any(Tag.name == filters.tag.lower()))
        if filters.min_price is not None:
            stmt = stmt.where(Product.price >= filters.min_price)
        if filters.max_price is not None:
            stmt = stmt.where(Product.price <= filters.max_price)
        if filters.in_stock:
            stmt = stmt.where(Product.stock > 0)

        # Count ALL matching rows (before limit/offset) so clients can build page links.
        total = self.db.scalar(select(func.count()).select_from(stmt.subquery())) or 0

        page = (
            stmt.options(joinedload(Product.category), selectinload(Product.tags))  # avoid N+1 queries
            .order_by(SORT_COLUMNS[sort], Product.id)  # Product.id = stable tie-breaker
            .limit(limit)
            .offset(offset)
        )
        return list(self.db.scalars(page).unique()), total

    def decrement_stock(self, product_id: int, quantity: int) -> bool:
        """Atomically take `quantity` items out of stock.

        UPDATE products SET stock = stock - :q WHERE id = :id AND stock >= :q
        The check and the change happen in ONE statement inside the database, so two
        customers buying the last item at the same time cannot both succeed.
        Returns False when there was not enough stock.
        """
        result = self.db.execute(
            update(Product)
            .where(Product.id == product_id, Product.stock >= quantity)
            .values(stock=Product.stock - quantity)
        )
        return result.rowcount == 1

    def increment_stock(self, product_id: int, quantity: int) -> None:
        self.db.execute(
            update(Product).where(Product.id == product_id).values(stock=Product.stock + quantity)
        )
