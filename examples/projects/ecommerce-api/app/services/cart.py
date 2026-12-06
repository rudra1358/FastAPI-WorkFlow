from decimal import Decimal

from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError, OutOfStockError
from app.models import CartItem, User
from app.repositories.carts import CartRepository
from app.repositories.catalog import ProductRepository
from app.schemas.cart import CartItemAdd, CartItemRead, CartItemUpdate, CartRead


class CartService:
    def __init__(self, db: Session):
        self.db = db
        self.carts = CartRepository(db)
        self.products = ProductRepository(db)

    def get_cart(self, user: User) -> CartRead:
        items = [
            CartItemRead(
                product_id=ci.product_id,
                name=ci.product.name,
                unit_price=ci.product.price,          # live price: carts are not orders yet
                quantity=ci.quantity,
                line_total=ci.product.price * ci.quantity,
            )
            for ci in self.carts.items_for_user(user.id)
        ]
        return CartRead(
            items=items,
            item_count=sum(i.quantity for i in items),
            total=sum((i.line_total for i in items), Decimal("0.00")),
        )

    def _available_product(self, product_id: int, wanted: int):
        product = self.products.get(product_id)
        if product is None or not product.is_active:
            raise NotFoundError(f"Product {product_id} not found")
        if product.stock < wanted:
            raise OutOfStockError(f"Only {product.stock} of '{product.name}' in stock")
        return product

    def add_item(self, user: User, data: CartItemAdd) -> CartRead:
        item = self.carts.get_item(user.id, data.product_id)
        new_quantity = data.quantity + (item.quantity if item else 0)
        self._available_product(data.product_id, new_quantity)
        if item:
            item.quantity = new_quantity
        else:
            self.carts.add(CartItem(user_id=user.id, product_id=data.product_id, quantity=data.quantity))
        self.db.commit()
        return self.get_cart(user)

    def update_item(self, user: User, product_id: int, data: CartItemUpdate) -> CartRead:
        item = self.carts.get_item(user.id, product_id)
        if item is None:
            raise NotFoundError(f"Product {product_id} is not in your cart")
        self._available_product(product_id, data.quantity)
        item.quantity = data.quantity
        self.db.commit()
        return self.get_cart(user)

    def remove_item(self, user: User, product_id: int) -> CartRead:
        item = self.carts.get_item(user.id, product_id)
        if item is None:
            raise NotFoundError(f"Product {product_id} is not in your cart")
        self.carts.delete(item)
        self.db.commit()
        return self.get_cart(user)
