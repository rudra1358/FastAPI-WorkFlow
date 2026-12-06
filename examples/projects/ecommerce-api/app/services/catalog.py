import re

from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, NotFoundError
from app.models import Category, Product
from app.repositories.catalog import (
    CategoryRepository,
    ProductFilters,
    ProductRepository,
    ProductSort,
    TagRepository,
)
from app.schemas.catalog import CategoryCreate, ProductCreate, ProductUpdate


def slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


class CatalogService:
    def __init__(self, db: Session):
        self.db = db
        self.categories = CategoryRepository(db)
        self.products = ProductRepository(db)
        self.tags = TagRepository(db)

    # --- categories -------------------------------------------------------------
    def list_categories(self) -> list[Category]:
        return self.categories.list()

    def create_category(self, data: CategoryCreate) -> Category:
        slug = slugify(data.name)
        if self.categories.get_by_slug(slug):
            raise ConflictError(f"Category '{data.name}' already exists")
        category = self.categories.add(Category(name=data.name, slug=slug))
        self.db.commit()
        return category

    # --- products ---------------------------------------------------------------
    def list_products(self, filters: ProductFilters, sort: ProductSort, limit: int, offset: int):
        return self.products.list(filters, sort, limit, offset)

    def get_product(self, product_id: int, include_inactive: bool = False) -> Product:
        product = self.products.get(product_id)
        if product is None or (not product.is_active and not include_inactive):
            raise NotFoundError(f"Product {product_id} not found")
        return product

    def _check_category(self, category_id: int | None) -> None:
        if category_id is not None and self.categories.get(category_id) is None:
            raise NotFoundError(f"Category {category_id} not found")

    def create_product(self, data: ProductCreate) -> Product:
        self._check_category(data.category_id)
        product = Product(**data.model_dump(exclude={"tags"}))
        product.tags = self.tags.get_or_create_many(data.tags)
        self.products.add(product)
        self.db.commit()
        return product

    def update_product(self, product_id: int, data: ProductUpdate) -> Product:
        product = self.get_product(product_id, include_inactive=True)
        changes = data.model_dump(exclude_unset=True)
        if "category_id" in changes:
            self._check_category(changes["category_id"])
        if "tags" in changes:
            product.tags = self.tags.get_or_create_many(changes.pop("tags") or [])
        for field, value in changes.items():
            setattr(product, field, value)
        self.db.commit()
        return product
