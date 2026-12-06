"""Real provider for ANY server that speaks the OpenAI Chat Completions API.

Same code, different base URL:
  Ollama (local, free) ... http://localhost:11434/v1
  OpenRouter ............. https://openrouter.ai/api/v1
  Groq ................... https://api.groq.com/openai/v1
  OpenAI ................. https://api.openai.com/v1
We use plain httpx instead of a vendor SDK so you can see exactly what goes over the wire.
"""
import json
from collections.abc import AsyncGenerator

import httpx

from app.llm.base import (
    ChatMessage,
    Completion,
    LLMError,
    LLMProvider,
    LLMTimeoutError,
    StreamChunk,
    Usage,
    estimate_usage,
)


def _usage_from(data: dict | None) -> Usage | None:
    if not data:
        return None
    return Usage(prompt_tokens=data.get("prompt_tokens", 0), completion_tokens=data.get("completion_tokens", 0))


class OpenAICompatibleProvider(LLMProvider):
    name = "openai-compatible"

    def __init__(
        self,
        base_url: str,
        model: str,
        api_key: str = "",
        timeout_seconds: float = 60.0,
        transport: httpx.AsyncBaseTransport | None = None,  # tests pass httpx.MockTransport here
    ):
        self.model = model
        headers = {"Authorization": f"Bearer {api_key}"} if api_key else {}  # Ollama needs no key
        self.client = httpx.AsyncClient(
            base_url=base_url,
            headers=headers,
            # connect: time to open the TCP connection; read: max silence between bytes.
            timeout=httpx.Timeout(timeout_seconds, connect=10.0),
            transport=transport,
        )

    @staticmethod
    def _raise_for_status(response: httpx.Response, body: bytes) -> None:
        if response.status_code >= 400:
            snippet = body[:200].decode(errors="replace")
            raise LLMError(f"LLM provider returned HTTP {response.status_code}: {snippet}")

    async def complete(self, messages: list[ChatMessage]) -> Completion:
        payload = {"model": self.model, "messages": messages}
        try:
            response = await self.client.post("/chat/completions", json=payload)
        except httpx.TimeoutException as exc:
            raise LLMTimeoutError("The LLM provider timed out.") from exc
        except httpx.HTTPError as exc:  # DNS failure, connection refused, ...
            raise LLMError(f"Could not reach the LLM provider ({type(exc).__name__}).") from exc
        self._raise_for_status(response, response.content)

        try:
            data = response.json()
            content = data["choices"][0]["message"]["content"] or ""
        except (ValueError, KeyError, IndexError) as exc:
            raise LLMError("The LLM provider sent an unexpected response.") from exc
        usage = _usage_from(data.get("usage")) or estimate_usage(messages, content)
        return Completion(content=content, model=data.get("model", self.model), usage=usage)

    async def stream(self, messages: list[ChatMessage]) -> AsyncGenerator[StreamChunk]:
        payload = {
            "model": self.model,
            "messages": messages,
            "stream": True,
            "stream_options": {"include_usage": True},  # ask for token usage in the final chunk
        }
        try:
            async with self.client.stream("POST", "/chat/completions", json=payload) as response:
                if response.status_code >= 400:
                    self._raise_for_status(response, await response.aread())
                # The provider answers with Server-Sent Events: lines like
                #   data: {"choices":[{"delta":{"content":"Hel"}}]}
                #   data: [DONE]
                async for line in response.aiter_lines():
                    if not line.startswith("data:"):
                        continue  # blank separator lines and ": keep-alive" comments
                    data = line.removeprefix("data:").strip()
                    if data == "[DONE]":
                        break
                    try:
                        chunk = json.loads(data)
                    except json.JSONDecodeError as exc:
                        raise LLMError("Malformed stream chunk from the LLM provider.") from exc
                    if "error" in chunk:
                        raise LLMError(f"LLM provider error: {chunk['error']}")
                    choices = chunk.get("choices") or []
                    delta = (choices[0].get("delta") or {}).get("content") if choices else None
                    yield StreamChunk(delta=delta or "", model=chunk.get("model"), usage=_usage_from(chunk.get("usage")))
        except httpx.TimeoutException as exc:
            raise LLMTimeoutError("The LLM provider timed out.") from exc
        except httpx.HTTPError as exc:
            raise LLMError(f"Could not reach the LLM provider ({type(exc).__name__}).") from exc

    async def aclose(self) -> None:
        await self.client.aclose()
