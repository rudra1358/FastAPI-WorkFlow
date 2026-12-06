from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Query

from app.dependencies import CatalogSvc
from app.repositories.catalog import ProductFilters, ProductSort
from app.schemas.catalog import CategoryRead, ProductRead
from app.schemas.common import Page

router = APIRouter(tags=["catalog"])


@router.get("/categories", response_model=list[CategoryRead])
def list_categories(service: CatalogSvc):
    return service.list_categories()


@router.get("/products", response_model=Page[ProductRead])
def list_products(
    service: CatalogSvc,
    q: Annotated[str | None, Query(max_length=100, description="Search in product names")] = None,
    category: Annotated[str | None, Query(description="Category slug, e.g. 'books'")] = None,
    tag: str | None = None,
    min_price: Annotated[Decimal | None, Query(ge=0)] = None,
    max_price: Annotated[Decimal | None, Query(ge=0)] = None,
    in_stock: bool | None = None,
    sort: ProductSort = "newest",
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
):
    filters = ProductFilters(q=q, category=category, tag=tag, min_price=min_price,
                             max_price=max_price, in_stock=in_stock)
    items, total = service.list_products(filters, sort, limit, offset)
    return Page(items=items, total=total, limit=limit, offset=offset)


@router.get("/products/{product_id}", response_model=ProductRead)
def get_product(product_id: int, service: CatalogSvc):
    return service.get_product(product_id)
