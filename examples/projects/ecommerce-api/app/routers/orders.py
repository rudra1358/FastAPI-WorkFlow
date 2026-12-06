from typing import Annotated

from fastapi import APIRouter, Header, HTTPException, Query, status

from app.dependencies import CurrentUser, OrderSvc, Payments, RawBody
from app.schemas.common import Page
from app.schemas.order import CheckoutResponse, OrderRead, PaymentIntentRead, WebhookResult
from app.services.payments import InvalidSignatureError

router = APIRouter(tags=["orders"])


@router.post("/orders", response_model=CheckoutResponse, status_code=status.HTTP_201_CREATED)
def checkout(user: CurrentUser, service: OrderSvc):
    """Create an order from the cart and start a payment."""
    order, intent = service.checkout(user)
    return CheckoutResponse(
        order=OrderRead.model_validate(order),
        payment=PaymentIntentRead(**intent.__dict__),
    )


@router.get("/orders", response_model=Page[OrderRead])
def my_orders(
    user: CurrentUser,
    service: OrderSvc,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
):
    items, total = service.list_orders(user, limit, offset)
    return Page(items=items, total=total, limit=limit, offset=offset)


@router.get("/orders/{order_id}", response_model=OrderRead)
def get_order(order_id: int, user: CurrentUser, service: OrderSvc):
    return service.get_order(user, order_id)


@router.post("/payments/webhook", response_model=WebhookResult, tags=["payments"])
def payment_webhook(body: RawBody, payments: Payments, service: OrderSvc,
                    x_signature: Annotated[str, Header()] = ""):
    """Called by the payment provider (not by users), so there is no JWT here:
    the HMAC signature proves the request really comes from the provider."""
    try:
        event = payments.parse_webhook(body, x_signature)
    except InvalidSignatureError:
        raise HTTPException(status_code=400, detail="Invalid signature")
    order = service.handle_payment_event(event)
    return WebhookResult(received=True, order_id=order.id if order else None,
                         status=order.status if order else None)
