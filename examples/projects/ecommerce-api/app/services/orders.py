from decimal import Decimal
from typing import Any

from sqlalchemy.orm import Session

from app.core.exceptions import DomainError, NotFoundError, OutOfStockError, PermissionDeniedError
from app.models import Order, OrderItem, OrderStatus, User
from app.repositories.carts import CartRepository
from app.repositories.catalog import ProductRepository
from app.repositories.orders import OrderRepository
from app.services.payments import PaymentIntent, PaymentProvider


class OrderService:
    def __init__(self, db: Session, payments: PaymentProvider, currency: str):
        self.db = db
        self.payments = payments
        self.currency = currency
        self.carts = CartRepository(db)
        self.products = ProductRepository(db)
        self.orders = OrderRepository(db)

    def checkout(self, user: User) -> tuple[Order, PaymentIntent]:
        """Turn the user's cart into an order - ALL or NOTHING.

        Everything below happens in one database transaction. If any product is out of
        stock (or anything else fails) we roll back: no stock is taken, no order exists,
        and the cart is untouched.
        """
        cart_items = self.carts.items_for_user(user.id)
        if not cart_items:
            raise DomainError("Your cart is empty")

        try:
            order = Order(user_id=user.id, status=OrderStatus.pending_payment, total=Decimal("0.00"))
            total = Decimal("0.00")
            for ci in cart_items:
                product = ci.product
                if not product.is_active or not self.products.decrement_stock(product.id, ci.quantity):
                    raise OutOfStockError(f"Not enough stock for '{product.name}'")
                line_total = product.price * ci.quantity  # Decimal * int = exact Decimal
                order.items.append(
                    OrderItem(
                        product_id=product.id,
                        product_name=product.name,   # snapshot
                        unit_price=product.price,    # snapshot
                        quantity=ci.quantity,
                        line_total=line_total,
                    )
                )
                total += line_total
            order.total = total
            self.orders.add(order)
            self.carts.clear(user.id)
            self.db.flush()  # send INSERTs now so order.id exists (still not committed)

            # Trade-off: this is a network call in a real provider. Doing it before the
            # commit means a provider failure also rolls the order back (simple and safe).
            intent = self.payments.create_payment_intent(
                amount=total, currency=self.currency, metadata={"order_id": str(order.id)}
            )
            order.payment_intent_id = intent.id
            self.db.commit()
        except Exception:
            self.db.rollback()
            raise
        return order, intent

    def list_orders(self, user: User, limit: int, offset: int, all_users: bool = False):
        return self.orders.list(limit, offset, user_id=None if all_users else user.id)

    def get_order(self, user: User, order_id: int) -> Order:
        order = self.orders.get(order_id)
        if order is None:
            raise NotFoundError(f"Order {order_id} not found")
        if order.user_id != user.id and not user.is_admin:
            raise PermissionDeniedError("This order belongs to another customer")
        return order

    def handle_payment_event(self, event: dict[str, Any]) -> Order | None:
        """Apply a verified webhook event. Safe to call twice with the same event
        (providers retry webhooks), because we only act on pending orders."""
        order = self.orders.get_by_payment_intent(event.get("data", {}).get("id", ""))
        if order is None or order.status != OrderStatus.pending_payment:
            return order  # unknown intent or already handled -> nothing to do

        if event.get("type") == "payment_intent.succeeded":
            order.status = OrderStatus.paid
        elif event.get("type") == "payment_intent.payment_failed":
            order.status = OrderStatus.cancelled
            for item in order.items:  # give the reserved stock back
                self.products.increment_stock(item.product_id, item.quantity)
        self.db.commit()
        return order
