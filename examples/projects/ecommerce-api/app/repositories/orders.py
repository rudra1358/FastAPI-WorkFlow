from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.models import Order


class OrderRepository:
    def __init__(self, db: Session):
        self.db = db

    def add(self, order: Order) -> Order:
        self.db.add(order)
        return order

    def get(self, order_id: int) -> Order | None:
        return self.db.scalar(
            select(Order).where(Order.id == order_id).options(selectinload(Order.items))
        )

    def get_by_payment_intent(self, intent_id: str) -> Order | None:
        return self.db.scalar(
            select(Order).where(Order.payment_intent_id == intent_id).options(selectinload(Order.items))
        )

    def list(self, limit: int, offset: int, user_id: int | None = None) -> tuple[list[Order], int]:
        stmt = select(Order)
        if user_id is not None:
            stmt = stmt.where(Order.user_id == user_id)
        total = self.db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
        page = (
            stmt.options(selectinload(Order.items))
            .order_by(Order.created_at.desc(), Order.id.desc())
            .limit(limit)
            .offset(offset)
        )
        return list(self.db.scalars(page)), total
