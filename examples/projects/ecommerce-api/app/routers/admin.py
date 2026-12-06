from typing import Annotated

from fastapi import APIRouter, Depends, Query, status

from app.dependencies import CatalogSvc, CurrentUser, OrderSvc, require_admin
from app.repositories.catalog import ProductFilters
from app.schemas.catalog import CategoryCreate, CategoryRead, ProductCreate, ProductRead, ProductUpdate
from app.schemas.common import Page
from app.schemas.order import OrderRead

# dependencies=[...] on the router protects EVERY route below with one line.
router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_admin)])


@router.post("/categories", response_model=CategoryRead, status_code=status.HTTP_201_CREATED)
def create_category(data: CategoryCreate, service: CatalogSvc):
    return service.create_category(data)


@router.post("/products", response_model=ProductRead, status_code=status.HTTP_201_CREATED)
def create_product(data: ProductCreate, service: CatalogSvc):
    return service.create_product(data)


@router.patch("/products/{product_id}", response_model=ProductRead)
def update_product(product_id: int, data: ProductUpdate, service: CatalogSvc):
    return service.update_product(product_id, data)


@router.get("/products", response_model=Page[ProductRead])
def all_products(
    service: CatalogSvc,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
):
    """Like /products but also shows inactive (hidden) products."""
    items, total = service.list_products(ProductFilters(include_inactive=True), "newest", limit, offset)
    return Page(items=items, total=total, limit=limit, offset=offset)


@router.get("/orders", response_model=Page[OrderRead])
def all_orders(
    admin: CurrentUser,
    service: OrderSvc,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
):
    items, total = service.list_orders(admin, limit, offset, all_users=True)
    return Page(items=items, total=total, limit=limit, offset=offset)
