import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'external-api-integrations',
    moduleId: 'm14',
    groupId: 'm14-integrations',
    title: 'External API Integrations (httpx)',
    summary: 'Call other services reliably: one shared httpx.AsyncClient from lifespan, timeouts, retries with back-off, and clean error mapping.',
    kind: 'practice',
    difficulty: 'advanced',
    estimatedMinutes: 30,
    prerequisites: ['startup-shutdown-management', 'async-endpoints', 'http-status-codes'],
    related: ['mocking-in-tests', 'caching-redis', 'webhook-handling', 'sending-emails'],
    keywords: ['httpx', 'AsyncClient', 'timeout', 'retry', 'backoff', 'third-party api', 'MockTransport', '502', '503', 'circuit breaker'],
    learningObjectives: [
      'Share one httpx.AsyncClient created in lifespan',
      'Set timeouts and understand connect vs read timeouts',
      'Retry only safe failures with exponential back-off',
      'Translate upstream failures into meaningful API errors (502/503/504)',
      'Fake the external service in tests with httpx.MockTransport',
    ],
    what:
      'An **external API integration** is your backend calling someone else\'s HTTP API: a payment provider, a weather service, a CRM, an LLM provider.\n\n**httpx** is the modern Python HTTP client with both sync and **async** APIs (`httpx.AsyncClient`), so FastAPI can wait for the other service without blocking other requests.',
    why:
      'Other services are slow sometimes, fail sometimes, and rate-limit you. Without care, one slow partner API makes *your* API hang (no timeout), a short network blip becomes a user-facing error (no retry), and opening a new connection per call wastes 50–200 ms each time (no shared client).',
    how:
      '1. **Create one client in lifespan** with a `base_url`, default headers and timeouts; it keeps a connection pool (reuses TCP/TLS connections).\n2. **Inject it** via a dependency.\n3. **Timeouts**: `httpx.Timeout(5.0, connect=2.0)` — give up after 2 s connecting or 5 s waiting for data.\n4. **Retries**: `AsyncHTTPTransport(retries=2)` retries failed *connection attempts* only. For 5xx responses or read timeouts write a small retry loop with back-off (0.1 s, 0.2 s, 0.4 s…), or use the `tenacity` library. Only retry idempotent requests (GET, or POST with an idempotency key).\n5. **Map errors**: upstream down → `503`/`502`; upstream 404 → your own 404; never leak raw stack traces.\n6. **Test** with `httpx.MockTransport` or `respx` so tests never hit the real service.',
    when:
      'Any outgoing HTTP call from your API.',
    whenNot:
      'Do not use `requests` (sync) inside `async def` endpoints — it blocks the event loop. If the call is slow and the user does not need the result immediately, do it in a background job instead.',
    where:
      'Payment (Stripe, Adyen), maps/geocoding, email/SMS providers, LLM APIs, internal microservices, data enrichment services.',
    analogy:
      'Calling a supplier on the phone. Keep their number saved (shared client), hang up if nobody answers within a few rings (timeout), redial once or twice if the line was busy (retry with back-off), and tell your customer "supplier unavailable, try later" instead of standing silently forever.',
    explanation: [
      {
        heading: 'Which status code when the partner fails?',
        body: '- **502 Bad Gateway**: the upstream answered with an error/invalid response.\n- **503 Service Unavailable**: you could not reach it (or you are deliberately shedding load).\n- **504 Gateway Timeout**: the upstream did not answer in time.\n\nThese tell clients the problem is not their request (unlike 4xx).',
      },
      {
        heading: 'Retry safely',
        body: 'Retry: connection errors, timeouts, 502/503/504, 429 (respect `Retry-After`). Do not retry: 400/401/403/404/422 — they will fail again. Add **jitter** (randomness) to back-off so many clients do not retry in sync. For non-idempotent POSTs (payments) send an **idempotency key** header so the provider ignores duplicates.',
      },
      {
        heading: 'Circuit breakers and caching',
        body: 'If a partner is down, every request still waits for timeouts. A **circuit breaker** (e.g. `aiobreaker`, `purgatory`) stops calling it for a while after many failures and fails fast. Caching good responses (see Caching) also keeps features working during short outages.',
      },
      {
        heading: 'Secrets',
        body: 'Put API keys in environment variables and send them in headers (`Authorization: Bearer ...`) set on the shared client. Never log full headers.',
      },
    ],
    visual: {
      type: 'sequence',
      title: 'Retry with back-off, then succeed',
      actors: [
        { id: 'client', label: 'Your client', icon: 'Globe', color: 'sky' },
        { id: 'api', label: 'FastAPI', icon: 'Server', color: 'emerald' },
        { id: 'ext', label: 'Weather API', icon: 'CloudSun', color: 'amber' },
      ],
      steps: [
        { from: 'client', to: 'api', label: 'GET /forecast/Flaky', detail: 'Your API needs data from the weather service.' },
        { from: 'api', to: 'ext', label: 'GET /v1/forecast?city=Flaky', detail: 'First attempt using the shared AsyncClient.' },
        { from: 'ext', to: 'api', label: '503', detail: 'The service is temporarily overloaded.', error: true },
        { from: 'api', to: 'ext', label: 'retry after 0.1 s', detail: 'Wait (back-off) and try again.' },
        { from: 'ext', to: 'api', label: '503', detail: 'Still failing.', error: true },
        { from: 'api', to: 'ext', label: 'retry after 0.2 s', detail: 'Wait longer and try once more.' },
        { from: 'ext', to: 'api', label: '200 {"temperature": 18.5}', detail: 'Success on the third attempt.' },
        { from: 'api', to: 'client', label: '200 {"city": "Flaky", "temp_c": 18.5}', detail: 'The user never noticed the hiccup.' },
      ],
    },
    examples: [
      {
        id: 'httpx-shared-client',
        title: 'Shared client, timeouts, retry with back-off, error mapping',
        language: 'python',
        filename: 'external_api.py',
        code: `import asyncio
from contextlib import asynccontextmanager
from typing import Annotated

import httpx
from fastapi import Depends, FastAPI, HTTPException, Request

WEATHER_API = "https://api.weather.example.com"


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.http = httpx.AsyncClient(
        base_url=WEATHER_API,
        timeout=httpx.Timeout(5.0, connect=2.0),  # never wait forever
        transport=httpx.AsyncHTTPTransport(retries=2),  # retries failed *connections*
        headers={"User-Agent": "shop-api/1.0"},
    )
    yield
    await app.state.http.aclose()


app = FastAPI(lifespan=lifespan)


def get_http(request: Request) -> httpx.AsyncClient:
    return request.app.state.http


async def get_with_retry(
    client: httpx.AsyncClient, url: str, params: dict, attempts: int = 3
) -> httpx.Response:
    for attempt in range(1, attempts + 1):
        try:
            response = await client.get(url, params=params)
            if response.status_code < 500:  # 2xx/4xx: don't retry
                return response
        except httpx.TransportError:  # timeout, connection reset...
            if attempt == attempts:
                raise
        await asyncio.sleep(0.1 * 2 ** (attempt - 1))  # backoff: 0.1s, 0.2s, 0.4s
    return response


@app.get("/forecast/{city}")
async def forecast(city: str, http: Annotated[httpx.AsyncClient, Depends(get_http)]):
    try:
        r = await get_with_retry(http, "/v1/forecast", params={"city": city})
    except httpx.TransportError:
        raise HTTPException(503, "Weather service unreachable")
    if r.status_code == 404:
        raise HTTPException(404, f"Unknown city {city}")
    if r.status_code >= 500:
        raise HTTPException(502, "Weather service error")
    data = r.json()
    return {"city": city, "temp_c": data["temperature"]}`,
        lineByLine: [
          { lines: '13-18', text: 'One AsyncClient for the whole app: base URL, timeouts (5 s overall, 2 s to connect), connection retries, default headers.' },
          { lines: '19-20', text: 'Close the connection pool at shutdown.' },
          { lines: '26-27', text: 'Dependency to hand out the client (and to override in tests).' },
          { lines: '30-42', text: 'Retry loop: return immediately for non-5xx answers; on 5xx or transport errors wait 0.1 s, 0.2 s… and try again; re-raise after the last attempt.' },
          { lines: '35', text: '`params=` lets httpx URL-encode the city safely (spaces, `&`, etc.).' },
          { lines: '47-56', text: 'Translate outcomes into your own API errors: unreachable → 503, upstream 5xx → 502, unknown city → 404.' },
        ],
        run: 'fastapi dev external_api.py',
      },
      {
        id: 'httpx-mock-transport-demo',
        title: 'Simulate the external service with httpx.MockTransport',
        language: 'python',
        filename: 'external_demo.py',
        description: 'A fake weather service written as a plain function. It returns 404 for "Atlantis" and fails twice for "Flaky" before succeeding — perfect for checking the retry logic without the network.',
        code: `# Replace the real network with httpx.MockTransport to see the behaviour.
from contextlib import asynccontextmanager

import httpx
from fastapi.testclient import TestClient

import external_api

calls = {"count": 0}


def fake_weather_service(request: httpx.Request) -> httpx.Response:
    calls["count"] += 1
    city = request.url.params["city"]
    if city == "Atlantis":
        return httpx.Response(404)
    if city == "Flaky" and calls["count"] < 3:
        return httpx.Response(503)  # fails twice, then works
    return httpx.Response(200, json={"temperature": 18.5})


@asynccontextmanager
async def test_lifespan(app):
    app.state.http = httpx.AsyncClient(
        base_url=external_api.WEATHER_API, transport=httpx.MockTransport(fake_weather_service)
    )
    yield
    await app.state.http.aclose()


external_api.app.router.lifespan_context = test_lifespan
with TestClient(external_api.app) as c:
    print(c.get("/forecast/Paris").json())
    print(c.get("/forecast/Atlantis").status_code, c.get("/forecast/Atlantis").json())
    calls["count"] = 0
    print(c.get("/forecast/Flaky").json(), "after", calls["count"], "calls")`,
        lineByLine: [
          { lines: '12-19', text: 'MockTransport calls this function instead of using the network. It receives the real httpx.Request, so you can inspect URL, params and headers.' },
          { lines: '22-28', text: 'A lifespan that installs a client using the mock transport.' },
          { lines: '31', text: 'Swap the lifespan (in pytest you would override the `get_http` dependency instead).' },
          { lines: '35-36', text: '"Flaky" fails twice with 503, then succeeds on the third call.' },
        ],
        run: 'python external_demo.py',
        output: `{'city': 'Paris', 'temp_c': 18.5}
404 {'detail': 'Unknown city Atlantis'}
{'city': 'Flaky', 'temp_c': 18.5} after 3 calls`,
        outputNote: 'Real output with httpx 0.29 (no network used).',
      },
    ],
    commonMistakes: [
      {
        mistake: '`async with httpx.AsyncClient() as client:` inside every request.',
        why: 'A new connection pool per request: new TCP/TLS handshakes every time.',
        fix: 'Create one client in lifespan and reuse it.',
      },
      {
        mistake: 'No timeout (`timeout=None`).',
        why: 'A hung partner keeps your requests (and workers) waiting forever.',
        fix: 'Always set timeouts. (httpx defaults to 5 s, but be explicit.)',
      },
      {
        mistake: 'Retrying everything, including 400s and non-idempotent POSTs.',
        why: 'Wasted calls, and possible double charges/orders.',
        fix: 'Retry only transient errors; use idempotency keys for POSTs.',
      },
      {
        mistake: 'Using `requests` in `async def` endpoints.',
        why: 'Blocking I/O freezes the event loop.',
        fix: 'Use `httpx.AsyncClient` (or make the endpoint `def`).',
      },
    ],
    bestPractices: [
      'One shared client per external service, configured in lifespan.',
      'Explicit timeouts, limited retries with exponential back-off + jitter.',
      'Map upstream failures to 502/503/504 and log details server-side.',
      'Cache stable responses; consider a circuit breaker for flaky partners.',
      'Mock external calls in tests (MockTransport / respx).',
    ],
    realWorld:
      'A checkout service calls a tax-calculation API for every order. It shares one AsyncClient with a 3 s timeout, retries 503s twice, caches tax rates per postcode for an hour in Redis, and returns 503 "Tax service unavailable, please retry" if all else fails — instead of hanging the checkout page.',
    quiz: [
      {
        question: 'Why create the httpx.AsyncClient once in lifespan?',
        options: ['It is required by httpx', 'Connection pooling: reuse TCP/TLS connections instead of opening new ones per request', 'To disable timeouts', 'For logging'],
        answer: 1,
        explanation: 'Reusing connections saves a lot of latency.',
      },
      {
        question: 'What does `AsyncHTTPTransport(retries=2)` retry?',
        options: ['All 5xx responses', 'Failed connection attempts only', '4xx responses', 'Everything'],
        answer: 1,
        explanation: 'For 5xx or read timeouts you need your own retry logic or a library like tenacity.',
      },
      {
        question: 'The upstream service is unreachable. Which status should your API return?',
        options: ['200 with empty data', '400', '503 (or 502/504 depending on the failure)', '422'],
        answer: 2,
        explanation: '5xx gateway-style codes say the problem is upstream, not the client\'s request.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'webhook-handling',
    moduleId: 'm14',
    groupId: 'm14-integrations',
    title: 'Webhook Handling (HMAC signatures & idempotency)',
    summary: 'Receive events from other services safely: verify the HMAC signature over the raw body, reject old timestamps, and process each event only once.',
    kind: 'practice',
    difficulty: 'advanced',
    estimatedMinutes: 30,
    prerequisites: ['request-body', 'http-headers', 'external-api-integrations'],
    related: ['background-tasks', 'celery-task-queues', 'api-keys'],
    keywords: ['webhook', 'hmac', 'signature', 'sha256', 'compare_digest', 'idempotency', 'replay attack', 'stripe webhook', 'raw body'],
    learningObjectives: [
      'Explain what a webhook is and why it must be verified',
      'Verify an HMAC-SHA256 signature over the raw request body',
      'Prevent replay attacks with a timestamp tolerance',
      'Make processing idempotent using the event id',
    ],
    what:
      'A **webhook** is an HTTP request that *another* service sends to *your* API when something happens: "payment succeeded", "new commit pushed", "email bounced". Instead of you polling them, they call your URL (e.g. `POST /webhooks/payments`).\n\nBecause anyone on the internet can call that URL, providers **sign** each webhook: they compute an **HMAC** (a keyed hash) of the body with a secret only you and they know, and send it in a header. You recompute it and compare.',
    why:
      'Without verification, an attacker could POST `{"type": "payment.succeeded", "order": 42}` and get goods for free. Providers also **retry** webhooks (network errors, timeouts), so the same event may arrive several times — processing it twice could ship an order twice.',
    how:
      '1. Read the **raw body bytes** with `await request.body()` — not a parsed model. Re-serialising JSON changes spacing/key order and breaks the signature.\n2. Check the **timestamp** header is recent (e.g. within 5 minutes) to stop replay of old captured requests.\n3. Compute `HMAC-SHA256(secret, timestamp + "." + body)` and compare with the header using `hmac.compare_digest` (constant-time, avoids timing attacks).\n4. Parse the JSON, then check the **event id**: if already processed, return 200 and do nothing (**idempotency**).\n5. Record the id, do quick work or enqueue a job, and return **2xx fast** (providers time out after a few seconds and retry).',
    when:
      'Integrating payment providers (Stripe, PayPal), GitHub/GitLab events, Twilio/SendGrid status callbacks, Shopify orders, any "notify me" integration.',
    whenNot:
      'Do not do slow work inside the webhook handler (the provider will time out and retry). Do not trust the payload blindly for critical decisions; for money, you can also fetch the object from the provider\'s API to confirm.',
    where:
      'Stripe `Stripe-Signature`, GitHub `X-Hub-Signature-256`, Shopify `X-Shopify-Hmac-Sha256`, Slack `X-Slack-Signature` — all are variants of this HMAC scheme. Official SDKs (e.g. `stripe.Webhook.construct_event`) implement the check for you.',
    analogy:
      'A sealed letter with a wax stamp only you and the sender know how to make (signature), a postmark date (timestamp), and a reference number you file away so you do not act on a photocopy of the same letter twice (idempotency).',
    explanation: [
      {
        heading: 'HMAC in one paragraph',
        body: 'HMAC = Hash-based Message Authentication Code. `hmac.new(secret, message, hashlib.sha256).hexdigest()` produces a fingerprint that depends on both the message and the secret. Without the secret you cannot produce a valid fingerprint, and changing even one byte of the message changes it completely.',
      },
      {
        heading: 'Why compare_digest?',
        body: 'A normal `==` stops at the first different character, so it takes slightly longer the more characters match. An attacker can measure that to guess a signature byte by byte (a *timing attack*). `hmac.compare_digest` always takes the same time.',
      },
      {
        heading: 'Idempotency in production',
        body: 'Store processed event ids in a database table with a **UNIQUE** constraint and insert the id in the same transaction as your business update. A second delivery then fails the insert → you know it is a duplicate. An in-memory set (as in the demo) forgets ids on restart and is not shared between workers.',
      },
    ],
    visual: {
      type: 'sequence',
      title: 'Verifying a payment webhook',
      actors: [
        { id: 'provider', label: 'Payment provider', icon: 'CreditCard', color: 'violet' },
        { id: 'api', label: 'POST /webhooks/payments', icon: 'Server', color: 'emerald' },
        { id: 'db', label: 'Processed events', icon: 'Database', color: 'orange' },
      ],
      steps: [
        { from: 'provider', to: 'api', label: 'POST + X-Signature + X-Timestamp', detail: 'The provider signs timestamp + body with the shared secret.', payload: '{"id": "evt_001", "type": "payment.succeeded"}' },
        { from: 'api', to: 'api', label: 'check timestamp ≤ 5 min old', detail: 'Old requests are rejected (replay protection).' },
        { from: 'api', to: 'api', label: 'HMAC(secret, ts.body) == X-Signature?', detail: 'Recompute the signature over the raw bytes and compare in constant time.' },
        { from: 'api', to: 'db', label: 'seen evt_001?', detail: 'Idempotency check by event id.' },
        { from: 'api', to: 'provider', label: '200 {"status": "processed"}', detail: 'Answer quickly; heavy work goes to a background job.' },
        { from: 'provider', to: 'api', label: 'retry same event', detail: 'The provider did not get the 200 in time and retries.' },
        { from: 'api', to: 'provider', label: '200 {"status": "already processed"}', detail: 'Duplicate detected; nothing is done twice.' },
      ],
    },
    examples: [
      {
        id: 'webhook-hmac',
        title: 'Signed webhook endpoint with replay protection and idempotency',
        language: 'python',
        filename: 'webhooks.py',
        code: `import hashlib
import hmac
import json
import os
import time
from typing import Annotated

from fastapi import FastAPI, Header, HTTPException, Request

WEBHOOK_SECRET = os.getenv("WEBHOOK_SECRET", "whsec_test_123").encode()
TOLERANCE_SECONDS = 300  # reject events older than 5 minutes (replay attacks)

app = FastAPI()
processed_event_ids: set[str] = set()  # production: a DB table with a UNIQUE column


def compute_signature(timestamp: str, body: bytes) -> str:
    signed_payload = timestamp.encode() + b"." + body
    return hmac.new(WEBHOOK_SECRET, signed_payload, hashlib.sha256).hexdigest()


@app.post("/webhooks/payments")
async def payment_webhook(
    request: Request,
    x_signature: Annotated[str, Header()],
    x_timestamp: Annotated[str, Header()],
):
    body = await request.body()  # RAW bytes: re-encoding JSON would change the signature

    if abs(time.time() - int(x_timestamp)) > TOLERANCE_SECONDS:
        raise HTTPException(400, "Timestamp too old")
    expected = compute_signature(x_timestamp, body)
    if not hmac.compare_digest(expected, x_signature):  # constant-time compare
        raise HTTPException(401, "Invalid signature")

    event = json.loads(body)
    if event["id"] in processed_event_ids:  # idempotency: same event twice?
        return {"status": "already processed"}
    processed_event_ids.add(event["id"])

    if event["type"] == "payment.succeeded":
        pass  # mark the order as paid, send receipt (ideally in a background job)
    return {"status": "processed"}`,
        lineByLine: [
          { lines: '10', text: 'The shared secret from the provider dashboard, read from the environment, as bytes.' },
          { lines: '17-19', text: 'Sign `timestamp.body` with HMAC-SHA256, the same way the provider does.' },
          { lines: '25-26', text: '`x_signature` / `x_timestamp` read the `X-Signature` and `X-Timestamp` headers (underscores → hyphens).' },
          { lines: '28', text: 'Raw bytes exactly as received — the only correct input for signature checks.' },
          { lines: '30-31', text: 'Replay protection: reject timestamps more than 5 minutes away from now.' },
          { lines: '32-34', text: 'Recompute and compare in constant time; mismatch → 401.' },
          { lines: '36-39', text: 'Only after verification parse the JSON, then skip events already processed.' },
        ],
        executionSteps: [
          'The provider POSTs the event with signature and timestamp headers.',
          'FastAPI reads the headers; the endpoint reads the raw body.',
          'Timestamp and signature are checked; any failure returns 400/401 before the body is trusted.',
          'The event id is checked against processed ids; duplicates return "already processed".',
          'The event is recorded and handled; the endpoint returns 200 quickly.',
        ],
      },
      {
        id: 'webhook-demo',
        title: 'Proving it works: valid, duplicate, forged and replayed events',
        language: 'python',
        filename: 'webhook_demo.py',
        description: 'Simulates the provider: signs events with the real secret, a wrong secret, and an old timestamp.',
        code: `import hashlib
import hmac
import json
import time

from fastapi.testclient import TestClient

from webhooks import app

SECRET = b"whsec_test_123"  # the provider and you share this secret
client = TestClient(app)


def provider_sends(event: dict, secret: bytes = SECRET, ts: int | None = None):
    """Simulates the payment provider signing and POSTing an event."""
    body = json.dumps(event).encode()
    timestamp = str(ts or int(time.time()))
    sig = hmac.new(secret, timestamp.encode() + b"." + body, hashlib.sha256).hexdigest()
    return client.post(
        "/webhooks/payments",
        content=body,
        headers={"X-Signature": sig, "X-Timestamp": timestamp, "Content-Type": "application/json"},
    )


event = {"id": "evt_001", "type": "payment.succeeded", "amount": 4999}
print("valid          ->", provider_sends(event).json())
print("same again     ->", provider_sends(event).json())
r = provider_sends({"id": "evt_002", "type": "payment.succeeded"}, secret=b"attacker-guess")
print("wrong secret   ->", r.status_code, r.json())
r = provider_sends({"id": "evt_003", "type": "payment.succeeded"}, ts=int(time.time()) - 3600)
print("1 hour old     ->", r.status_code, r.json())`,
        lineByLine: [
          { lines: '14-23', text: 'Sign exactly like a provider: HMAC over `timestamp.body`, sent as raw bytes with `content=`.' },
          { lines: '27-28', text: 'The same event twice: processed once, then recognised as a duplicate.' },
          { lines: '29-30', text: 'An attacker without the secret produces a wrong signature → 401.' },
          { lines: '31-32', text: 'A correctly signed but old request (replay) → 400.' },
        ],
        run: 'python webhook_demo.py',
        output: `valid          -> {'status': 'processed'}
same again     -> {'status': 'already processed'}
wrong secret   -> 401 {'detail': 'Invalid signature'}
1 hour old     -> 400 {'detail': 'Timestamp too old'}`,
        outputNote: 'Real output from FastAPI 0.165.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Declaring the body as a Pydantic model and signing `model.model_dump_json()`.',
        why: 'Re-serialised JSON differs from the original bytes (spaces, key order), so valid signatures fail — or you are tempted to skip the check.',
        fix: 'Verify over `await request.body()`; parse afterwards.',
      },
      {
        mistake: 'Comparing signatures with `==`.',
        why: 'Timing attacks can leak the expected signature.',
        fix: '`hmac.compare_digest(a, b)`.',
      },
      {
        mistake: 'No idempotency.',
        why: 'Providers retry; you process the same payment twice.',
        fix: 'Store event ids with a UNIQUE constraint; skip duplicates.',
      },
      {
        mistake: 'Slow processing before returning.',
        why: 'The provider times out and retries, causing more duplicates.',
        fix: 'Verify, record, enqueue work, return 2xx quickly.',
      },
    ],
    bestPractices: [
      'Use the provider\'s official verification helper when available.',
      'Keep webhook secrets in env vars; rotate them if leaked.',
      'Return 2xx only after the event is safely recorded.',
      'Log event ids and outcomes for debugging; never log secrets.',
    ],
    realWorld:
      'An online shop receives Stripe `checkout.session.completed` webhooks. The handler verifies `Stripe-Signature` with `stripe.Webhook.construct_event(raw_body, header, secret)`, inserts the event id into a `processed_webhooks` table (UNIQUE), marks the order paid in the same transaction, and enqueues the "send receipt" job. Stripe retries are harmless.',
    quiz: [
      {
        question: 'Why must the signature be computed over the raw request body?',
        options: ['It is faster', 'Any re-serialisation changes the bytes and the HMAC', 'JSON cannot be hashed', 'FastAPI requires it'],
        answer: 1,
        explanation: 'HMAC is byte-exact; formatting changes break it.',
      },
      {
        question: 'What does the timestamp tolerance protect against?',
        options: ['Slow networks', 'Replay of an old, captured, validly signed request', 'SQL injection', 'Large bodies'],
        answer: 1,
        explanation: 'Old requests are rejected even if their signature is valid.',
      },
      {
        question: 'A provider sends the same event three times. What should your endpoint do the 2nd and 3rd time?',
        options: ['Process it again', 'Return 500', 'Return 2xx without processing again (idempotency)', 'Return 409 forever'],
        answer: 2,
        explanation: 'Acknowledge so retries stop, but do not repeat side effects.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'graphql-overview',
    moduleId: 'm14',
    groupId: 'm14-integrations',
    title: 'GraphQL Integration (Strawberry) — Overview',
    summary: 'Expose a GraphQL endpoint next to your REST API with Strawberry, and understand when GraphQL is worth it.',
    kind: 'decision',
    difficulty: 'advanced',
    estimatedMinutes: 25,
    prerequisites: ['rest-api', 'apirouter', 'python-type-hints'],
    related: ['api-versioning', 'custom-openapi-docs'],
    keywords: ['graphql', 'strawberry', 'schema', 'query', 'mutation', 'resolver', 'GraphQLRouter', 'graphiql', 'n+1'],
    learningObjectives: [
      'Explain how GraphQL differs from REST',
      'Define types, queries and mutations with Strawberry',
      'Mount a GraphQLRouter in FastAPI and query it',
      'Weigh the pros and cons of GraphQL',
    ],
    what:
      '**GraphQL** is a query language for APIs. Instead of many REST endpoints that each return a fixed shape, there is usually **one endpoint** (`POST /graphql`) and the client sends a query describing **exactly the fields it wants**:\n\n```text\n{ books { title year } }\n```\n\nThe server has a typed **schema** (types, queries for reading, mutations for writing) and **resolvers** (functions that fetch each field).\n\n**Strawberry** is a modern Python GraphQL library that uses type hints and dataclass-like classes, and integrates with FastAPI through `GraphQLRouter`.',
    why:
      'Frontends with many screens often need slightly different data. With REST they either **over-fetch** (get fields they do not need) or **under-fetch** (need several requests). GraphQL lets each screen ask for exactly what it needs in one round trip, and the typed schema doubles as documentation.',
    how:
      '1. Define types with `@strawberry.type` and Python type hints.\n2. Define a `Query` class whose `@strawberry.field` methods are resolvers; a `Mutation` class with `@strawberry.mutation` for writes.\n3. Build `strawberry.Schema(query=Query, mutation=Mutation)`.\n4. `app.include_router(GraphQLRouter(schema), prefix="/graphql")`.\n5. Clients POST `{"query": "..."}`; Strawberry validates the query against the schema, calls the needed resolvers, and returns `{"data": ...}` or `{"errors": [...]}`. Opening `/graphql` in a browser shows the **GraphiQL** explorer.',
    when:
      'Many different clients/screens with different data needs, deeply nested related data, a public API where consumers want flexibility, or a "backend for frontend" aggregating several services.',
    whenNot:
      'Simple CRUD APIs, file uploads/downloads, heavy HTTP caching needs (everything is POST to one URL, so CDN caching is harder), or teams new to backends — REST with FastAPI is simpler, and you get OpenAPI docs for free.',
    where:
      'GitHub API v4, Shopify Storefront API, many mobile/web backends at larger companies.',
    analogy:
      'REST is a set menu: each dish (endpoint) comes as the kitchen decided. GraphQL is ordering à la carte: you list exactly the items you want on one order slip.',
    explanation: [
      {
        heading: 'REST vs GraphQL at a glance',
        body: '- **Endpoints**: many URLs vs usually one `/graphql`.\n- **Response shape**: fixed by server vs chosen by client.\n- **Docs**: OpenAPI/Swagger vs schema introspection/GraphiQL.\n- **Caching**: easy HTTP caching vs needs extra tooling.\n- **Errors**: HTTP status codes vs mostly `200` with an `errors` array.\n- **Versioning**: `/v1`, `/v2` vs evolve the schema, deprecate fields.',
      },
      {
        heading: 'The N+1 problem',
        body: 'A query for 100 books with their authors may call the "author" resolver 100 times → 101 database queries. Use **DataLoaders** (Strawberry has `strawberry.dataloader.DataLoader`) to batch those lookups into one query.',
      },
      {
        heading: 'Installation note',
        body: '`pip install strawberry-graphql`. While verifying this example we found that Strawberry 0.345 requires `graphql-core>=3.3`; an environment that also had Graphene installed was pinned to graphql-core 3.2 and Strawberry failed to import (`ImportError: cannot import name \'InitialIncrementalExecutionResult\'`). Use a fresh virtual environment, or upgrade graphql-core, to avoid that conflict.',
      },
    ],
    examples: [
      {
        id: 'strawberry-fastapi',
        title: 'Books GraphQL API with a query, a parameterised query and a mutation',
        language: 'python',
        filename: 'gql.py',
        code: `import strawberry
from fastapi import FastAPI
from strawberry.fastapi import GraphQLRouter

BOOKS = [
    {"id": 1, "title": "Clean Code", "author": "Robert Martin", "year": 2008},
    {"id": 2, "title": "Fluent Python", "author": "Luciano Ramalho", "year": 2015},
]


@strawberry.type
class Book:
    id: int
    title: str
    author: str
    year: int


@strawberry.type
class Query:
    @strawberry.field
    def books(self) -> list[Book]:
        return [Book(**b) for b in BOOKS]

    @strawberry.field
    def book(self, id: int) -> Book | None:
        return next((Book(**b) for b in BOOKS if b["id"] == id), None)


@strawberry.type
class Mutation:
    @strawberry.mutation
    def add_book(self, title: str, author: str, year: int) -> Book:
        book = {"id": len(BOOKS) + 1, "title": title, "author": author, "year": year}
        BOOKS.append(book)
        return Book(**book)


schema = strawberry.Schema(query=Query, mutation=Mutation)
app = FastAPI()
app.include_router(GraphQLRouter(schema), prefix="/graphql")


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    c = TestClient(app)
    q = "{ books { title year } }"
    print(c.post("/graphql", json={"query": q}).json())
    q = "query { book(id: 2) { title author } }"
    print(c.post("/graphql", json={"query": q}).json())
    m = 'mutation { addBook(title: "Dune", author: "Frank Herbert", year: 1965) { id title } }'
    print(c.post("/graphql", json={"query": m}).json())
    print(c.post("/graphql", json={"query": "{ books { isbn } }"}).json())`,
        lineByLine: [
          { lines: '11-16', text: 'A GraphQL type defined with type hints; Strawberry turns it into `type Book { id: Int! title: String! ... }`.' },
          { lines: '19-27', text: 'Query resolvers: `books` returns all; `book(id)` takes an argument and may return null (`Book | None`).' },
          { lines: '30-36', text: 'A mutation. Python `add_book` is exposed as `addBook` (Strawberry converts to camelCase).' },
          { lines: '39-41', text: 'Build the schema and mount it as a router at /graphql.' },
          { lines: '46-53', text: 'Send queries as JSON `{"query": ...}`. The last one asks for a field that does not exist.' },
        ],
        executionSteps: [
          'The client POSTs `{"query": "{ books { title year } }"}` to /graphql.',
          'Strawberry parses and validates the query against the schema.',
          'It calls the `books` resolver and keeps only the requested fields (title, year).',
          'It returns `{"data": {...}}`; invalid queries return `{"data": null, "errors": [...]}`.',
        ],
        run: 'pip install strawberry-graphql && python gql.py',
        output: `{'data': {'books': [{'title': 'Clean Code', 'year': 2008}, {'title': 'Fluent Python', 'year': 2015}]}}
{'data': {'book': {'title': 'Fluent Python', 'author': 'Luciano Ramalho'}}}
{'data': {'addBook': {'id': 3, 'title': 'Dune'}}}
{'data': None, 'errors': [{'message': "Cannot query field 'isbn' on type 'Book'.", 'locations': [{'line': 1, 'column': 11}]}]}`,
        outputNote: 'Real output with strawberry-graphql 0.345 and graphql-core 3.3.2 (Strawberry also logs the validation error to the console).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Adding GraphQL to a simple CRUD API "because it is modern".',
        why: 'More complexity (schema, resolvers, caching, auth per field) with little benefit.',
        fix: 'Start with REST; add GraphQL when clients clearly need flexible queries.',
      },
      {
        mistake: 'Ignoring N+1 queries in nested resolvers.',
        why: 'One GraphQL request can trigger hundreds of DB queries.',
        fix: 'Use DataLoaders to batch lookups.',
      },
      {
        mistake: 'No query depth/complexity limits on a public endpoint.',
        why: 'Deeply nested queries can overload the server (a denial-of-service vector).',
        fix: 'Use Strawberry extensions such as `QueryDepthLimiter`, and rate limiting.',
      },
    ],
    bestPractices: [
      'Keep business logic in services shared by REST and GraphQL.',
      'Use DataLoaders for related data.',
      'Limit query depth and complexity; authenticate via context (`get_context`).',
      'Deprecate fields instead of versioning the whole API.',
    ],
    realWorld:
      'A marketplace keeps its REST API for partners (OpenAPI, easy caching) and adds a Strawberry GraphQL endpoint for its own React and mobile apps. The product page fetches product, seller, reviews and shipping options in one query, cutting mobile load time.',
    quiz: [
      {
        question: 'What is the main benefit of GraphQL over REST?',
        options: ['It is always faster', 'Clients request exactly the fields they need in one request', 'No schema is needed', 'Better HTTP caching'],
        answer: 1,
        explanation: 'It reduces over- and under-fetching; HTTP caching is actually harder.',
      },
      {
        question: 'How do you mount Strawberry in FastAPI?',
        options: ['app.mount(StaticFiles)', 'app.include_router(GraphQLRouter(schema), prefix="/graphql")', '@app.graphql', 'It is built into FastAPI'],
        answer: 1,
        explanation: 'GraphQLRouter is an APIRouter subclass.',
      },
      {
        question: 'What does a GraphQL server usually return for an invalid field?',
        options: ['404', 'A response with "data": null and an "errors" array', 'An empty body', '500'],
        answer: 1,
        explanation: 'Errors are reported inside the JSON body.',
      },
    ],
  },
];
