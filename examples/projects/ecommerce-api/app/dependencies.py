"""Wiring: how routers get sessions, services, the payment provider and the current user."""
from typing import Annotated

import jwt
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import decode_access_token
from app.models import User
from app.services.auth import AuthService
from app.services.cart import CartService
from app.services.catalog import CatalogService
from app.services.orders import OrderService
from app.services.payments import FakePaymentProvider, PaymentProvider

DbSession = Annotated[Session, Depends(get_db)]
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/token")


def get_current_user(token: Annotated[str, Depends(oauth2_scheme)], db: DbSession) -> User:
    try:
        user = db.get(User, decode_access_token(token))
    except jwt.InvalidTokenError:
        user = None
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def require_admin(user: CurrentUser) -> User:
    if not user.is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin privileges required")
    return user


AdminUser = Annotated[User, Depends(require_admin)]


def get_payment_provider() -> PaymentProvider:
    # Swap this for a real provider in production (and override it in tests if needed).
    return FakePaymentProvider(get_settings().payment_webhook_secret)


# --- services: one per request, sharing that request's Session ------------------
def get_auth_service(db: DbSession) -> AuthService:
    return AuthService(db)


def get_catalog_service(db: DbSession) -> CatalogService:
    return CatalogService(db)


def get_cart_service(db: DbSession) -> CartService:
    return CartService(db)


def get_order_service(
    db: DbSession, payments: Annotated[PaymentProvider, Depends(get_payment_provider)]
) -> OrderService:
    return OrderService(db, payments, currency=get_settings().currency)


AuthSvc = Annotated[AuthService, Depends(get_auth_service)]
CatalogSvc = Annotated[CatalogService, Depends(get_catalog_service)]
CartSvc = Annotated[CartService, Depends(get_cart_service)]
OrderSvc = Annotated[OrderService, Depends(get_order_service)]
Payments = Annotated[PaymentProvider, Depends(get_payment_provider)]


async def raw_body(request: Request) -> bytes:
    """Webhook signatures are computed over the EXACT bytes, so we need the raw body."""
    return await request.body()


RawBody = Annotated[bytes, Depends(raw_body)]
