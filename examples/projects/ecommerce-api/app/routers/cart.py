from fastapi import APIRouter

from app.dependencies import CartSvc, CurrentUser
from app.schemas.cart import CartItemAdd, CartItemUpdate, CartRead

router = APIRouter(prefix="/cart", tags=["cart"])


@router.get("", response_model=CartRead)
def get_cart(user: CurrentUser, service: CartSvc):
    return service.get_cart(user)


@router.post("/items", response_model=CartRead)
def add_item(data: CartItemAdd, user: CurrentUser, service: CartSvc):
    return service.add_item(user, data)


@router.patch("/items/{product_id}", response_model=CartRead)
def update_item(product_id: int, data: CartItemUpdate, user: CurrentUser, service: CartSvc):
    return service.update_item(user, product_id, data)


@router.delete("/items/{product_id}", response_model=CartRead)
def remove_item(product_id: int, user: CurrentUser, service: CartSvc):
    return service.remove_item(user, product_id)
