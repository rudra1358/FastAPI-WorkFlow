from sqlalchemy import delete, select
from sqlalchemy.orm import Session, joinedload

from app.models import CartItem


class CartRepository:
    def __init__(self, db: Session):
        self.db = db

    def items_for_user(self, user_id: int) -> list[CartItem]:
        stmt = (
            select(CartItem)
            .where(CartItem.user_id == user_id)
            .options(joinedload(CartItem.product))
            .order_by(CartItem.id)
        )
        return list(self.db.scalars(stmt))

    def get_item(self, user_id: int, product_id: int) -> CartItem | None:
        return self.db.scalar(
            select(CartItem).where(CartItem.user_id == user_id, CartItem.product_id == product_id)
        )

    def add(self, item: CartItem) -> CartItem:
        self.db.add(item)
        return item

    def delete(self, item: CartItem) -> None:
        self.db.delete(item)

    def clear(self, user_id: int) -> None:
        self.db.execute(delete(CartItem).where(CartItem.user_id == user_id))
