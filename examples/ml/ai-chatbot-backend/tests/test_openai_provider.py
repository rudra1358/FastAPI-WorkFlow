"""Test the real HTTP provider WITHOUT a network: httpx.MockTransport fakes the server."""
import json

import httpx
import pytest

from app.llm.base import LLMError, LLMTimeoutError
from app.llm.openai_compatible import OpenAICompatibleProvider

# Run the async tests with AnyIO's pytest plugin (installed together with FastAPI/Starlette).
pytestmark = pytest.mark.anyio

MESSAGES = [{"role": "user", "content": "Hi"}]


def make_provider(handler) -> OpenAICompatibleProvider:
    return OpenAICompatibleProvider(
        base_url="https://llm.example.com/v1", model="test-model", api_key="sk-test", transport=httpx.MockTransport(handler)
    )


async def test_complete_parses_content_and_usage():
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path == "/v1/chat/completions"
        assert request.headers["Authorization"] == "Bearer sk-test"
        assert json.loads(request.content)["messages"] == MESSAGES
        return httpx.Response(
            200,
            json={
                "model": "test-model",
                "choices": [{"index": 0, "message": {"role": "assistant", "content": "Hello!"}}],
                "usage": {"prompt_tokens": 9, "completion_tokens": 2, "total_tokens": 11},
            },
        )

    result = await make_provider(handler).complete(MESSAGES)
    assert result.content == "Hello!"
    assert (result.usage.prompt_tokens, result.usage.completion_tokens, result.usage.estimated) == (9, 2, False)


async def test_stream_parses_sse_chunks_and_final_usage():
    lines = [
        ": keep-alive",
        'data: {"model":"test-model","choices":[{"delta":{"role":"assistant","content":""}}]}',
        'data: {"model":"test-model","choices":[{"delta":{"content":"Hel"}}]}',
        'data: {"model":"test-model","choices":[{"delta":{"content":"lo"}}]}',
        'data: {"model":"test-model","choices":[],"usage":{"prompt_tokens":9,"completion_tokens":2}}',
        "data: [DONE]",
    ]

    def handler(request: httpx.Request) -> httpx.Response:
        assert json.loads(request.content)["stream"] is True
        body = "\n\n".join(lines) + "\n\n"
        return httpx.Response(200, content=body.encode(), headers={"content-type": "text/event-stream"})

    chunks = [c async for c in make_provider(handler).stream(MESSAGES)]
    assert "".join(c.delta for c in chunks) == "Hello"
    assert chunks[-1].usage.completion_tokens == 2


async def test_http_error_becomes_llm_error():
    provider = make_provider(lambda request: httpx.Response(401, json={"error": {"message": "invalid api key"}}))
    with pytest.raises(LLMError, match="HTTP 401"):
        await provider.complete(MESSAGES)


async def test_timeout_becomes_llm_timeout_error():
    def handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ReadTimeout("timed out", request=request)

    with pytest.raises(LLMTimeoutError):
        await make_provider(handler).complete(MESSAGES)
    with pytest.raises(LLMTimeoutError):
        [c async for c in make_provider(handler).stream(MESSAGES)]


async def test_connection_refused_becomes_llm_error():
    def handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("connection refused", request=request)

    with pytest.raises(LLMError, match="ConnectError"):
        await make_provider(handler).complete(MESSAGES)


async def test_missing_usage_is_estimated():
    provider = make_provider(lambda r: httpx.Response(200, json={"choices": [{"message": {"content": "Hey there"}}]}))
    result = await provider.complete(MESSAGES)
    assert result.usage.estimated is True
