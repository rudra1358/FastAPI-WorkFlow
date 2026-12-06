from app.rate_limit import SlidingWindowRateLimiter


def test_limiter_allows_then_blocks_then_recovers():
    now = [0.0]
    limiter = SlidingWindowRateLimiter(max_requests=2, window_seconds=10, clock=lambda: now[0])
    assert limiter.check("u1") is None
    assert limiter.check("u1") is None
    assert limiter.check("u1") == 10  # must wait until the first hit leaves the window
    assert limiter.check("u2") is None  # other users are unaffected
    now[0] = 10.5
    assert limiter.check("u1") is None


def test_api_returns_429_with_retry_after(client, auth_headers, conversation_id):
    url = f"/conversations/{conversation_id}/messages"
    codes = [client.post(url, json={"content": "hi"}, headers=auth_headers).status_code for _ in range(6)]
    assert codes == [200, 200, 200, 200, 200, 429]  # limit is 5/minute in the test settings
    r = client.post(url, json={"content": "hi"}, headers=auth_headers)
    assert r.status_code == 429
    assert int(r.headers["Retry-After"]) > 0
