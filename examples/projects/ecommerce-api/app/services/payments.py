"""Payment provider abstraction.

Real shops use a payment provider (Stripe, Adyen, PayPal, ...). The flow is almost
always the same "payment intent + webhook" pattern:

1. Checkout: the backend asks the provider to create a *payment intent* for an amount.
   The provider returns an id and a `client_secret`.
2. The frontend uses the client_secret with the provider's JS SDK to collect the card
   details. Card numbers go straight to the provider - never through our server.
3. When the payment succeeds or fails, the provider calls OUR server with a *webhook*
   (an HTTP POST) signed with a shared secret. We verify the signature, then mark the
   order as paid (or cancel it).

`PaymentProvider` is the interface; `FakePaymentProvider` implements it without any
network calls so the whole flow can be developed and tested offline. A real
`StripePaymentProvider` would implement the same two methods using the stripe SDK.
"""
import hashlib
import hmac
import json
import secrets
from dataclasses import dataclass
from decimal import ROUND_HALF_UP, Decimal
from typing import Any, Protocol


class InvalidSignatureError(Exception):
    pass


@dataclass(frozen=True)
class PaymentIntent:
    id: str
    client_secret: str
    amount: int  # smallest currency unit, e.g. cents
    currency: str
    status: str


def to_minor_units(amount: Decimal) -> int:
    """Decimal('59.97') -> 5997. Providers take integer cents to avoid float errors."""
    return int((amount * 100).quantize(Decimal("1"), rounding=ROUND_HALF_UP))


class PaymentProvider(Protocol):
    def create_payment_intent(self, amount: Decimal, currency: str, metadata: dict[str, str]) -> PaymentIntent: ...

    def parse_webhook(self, payload: bytes, signature: str) -> dict[str, Any]: ...


class FakePaymentProvider:
    """Behaves like a provider, but everything happens in memory."""

    def __init__(self, webhook_secret: str):
        self.webhook_secret = webhook_secret

    def create_payment_intent(self, amount: Decimal, currency: str, metadata: dict[str, str]) -> PaymentIntent:
        intent_id = f"pi_fake_{secrets.token_hex(8)}"
        return PaymentIntent(
            id=intent_id,
            client_secret=f"{intent_id}_secret_{secrets.token_hex(8)}",
            amount=to_minor_units(amount),
            currency=currency,
            status="requires_payment_method",
        )

    # --- webhooks -------------------------------------------------------------
    def sign(self, payload: bytes) -> str:
        """HMAC-SHA256 of the raw body with the shared secret (what the provider does)."""
        return hmac.new(self.webhook_secret.encode(), payload, hashlib.sha256).hexdigest()

    def parse_webhook(self, payload: bytes, signature: str) -> dict[str, Any]:
        expected = self.sign(payload)
        # compare_digest takes the same time whether the first or last character differs,
        # so attackers cannot guess the signature byte by byte.
        if not hmac.compare_digest(expected, signature):
            raise InvalidSignatureError("Invalid webhook signature")
        return json.loads(payload)

    def build_event(self, event_type: str, intent_id: str) -> tuple[bytes, str]:
        """Helper for tests/demos: a signed event exactly as the provider would send it."""
        payload = json.dumps({"type": event_type, "data": {"id": intent_id}}).encode()
        return payload, self.sign(payload)
