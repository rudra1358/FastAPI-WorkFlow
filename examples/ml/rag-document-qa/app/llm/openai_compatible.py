"""Works with Ollama (http://localhost:11434/v1), OpenRouter, Groq, OpenAI, ..."""
import json
from collections.abc import AsyncGenerator

import httpx

from app.llm.base import ChatMessage, LLMError, LLMProvider, LLMTimeoutError


class OpenAICompatibleProvider(LLMProvider):
    def __init__(self, base_url: str, model: str, api_key: str = "", timeout_seconds: float = 60.0, transport=None):
        self.model = model
        self.client = httpx.AsyncClient(
            base_url=base_url,
            headers={"Authorization": f"Bearer {api_key}"} if api_key else {},
            timeout=httpx.Timeout(timeout_seconds, connect=10.0),
            transport=transport,
        )

    def _payload(self, messages: list[ChatMessage], stream: bool) -> dict:
        # temperature 0: as deterministic as possible - we want facts from the context, not creativity.
        return {"model": self.model, "messages": messages, "temperature": 0, "stream": stream}

    async def complete(self, messages: list[ChatMessage]) -> str:
        try:
            response = await self.client.post("/chat/completions", json=self._payload(messages, stream=False))
        except httpx.TimeoutException as exc:
            raise LLMTimeoutError("The LLM provider timed out.") from exc
        except httpx.HTTPError as exc:
            raise LLMError(f"Could not reach the LLM provider ({type(exc).__name__}).") from exc
        if response.status_code >= 400:
            raise LLMError(f"LLM provider returned HTTP {response.status_code}.")
        try:
            return response.json()["choices"][0]["message"]["content"] or ""
        except (ValueError, KeyError, IndexError) as exc:
            raise LLMError("Unexpected response from the LLM provider.") from exc

    async def stream(self, messages: list[ChatMessage]) -> AsyncGenerator[str]:
        try:
            async with self.client.stream("POST", "/chat/completions", json=self._payload(messages, stream=True)) as r:
                if r.status_code >= 400:
                    raise LLMError(f"LLM provider returned HTTP {r.status_code}.")
                async for line in r.aiter_lines():
                    if not line.startswith("data:"):
                        continue
                    data = line.removeprefix("data:").strip()
                    if data == "[DONE]":
                        break
                    choices = json.loads(data).get("choices") or []
                    delta = (choices[0].get("delta") or {}).get("content") if choices else None
                    if delta:
                        yield delta
        except httpx.TimeoutException as exc:
            raise LLMTimeoutError("The LLM provider timed out.") from exc
        except httpx.HTTPError as exc:
            raise LLMError(f"Could not reach the LLM provider ({type(exc).__name__}).") from exc

    async def aclose(self) -> None:
        await self.client.aclose()
