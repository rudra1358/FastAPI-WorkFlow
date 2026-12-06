from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict

from app.models.order import OrderStatus


class OrderItemRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    product_id: int
    product_name: str
    unit_price: Decimal
    quantity: int
    line_total: Decimal


class OrderRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    status: OrderStatus
    total: Decimal
    payment_intent_id: str | None
    created_at: datetime
    items: list[OrderItemRead]


class PaymentIntentRead(BaseModel):
    id: str
    client_secret: str
    amount: int          # in the smallest currency unit (cents), like Stripe
    currency: str
    status: str


class CheckoutResponse(BaseModel):
    order: OrderRead
    payment: PaymentIntentRead


class WebhookResult(BaseModel):
    received: bool
    order_id: int | None = None
    status: OrderStatus | None = None
