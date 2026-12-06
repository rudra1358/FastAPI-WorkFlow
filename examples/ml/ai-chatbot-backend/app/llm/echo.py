"""Offline fake provider: repeats the user's last message. Default for dev and tests."""
import asyncio
from collections.abc import AsyncGenerator

from app.llm.base import ChatMessage, Completion, LLMProvider, StreamChunk, estimate_usage


class EchoProvider(LLMProvider):
    name = "echo"

    def __init__(self, model: str = "echo-1", delay_seconds: float = 0.0):
        self.model = model
        self.delay = delay_seconds  # set >0 to watch streaming happen word by word

    def _reply(self, messages: list[ChatMessage]) -> str:
        last_user = next((m["content"] for m in reversed(messages) if m["role"] == "user"), "")
        return f"Echo: {last_user}"

    async def complete(self, messages: list[ChatMessage]) -> Completion:
        text = self._reply(messages)
        return Completion(content=text, model=self.model, usage=estimate_usage(messages, text))

    async def stream(self, messages: list[ChatMessage]) -> AsyncGenerator[StreamChunk]:
        text = self._reply(messages)
        words = text.split(" ")
        for i, word in enumerate(words):
            await asyncio.sleep(self.delay)
            yield StreamChunk(delta=word if i == 0 else " " + word, model=self.model)
        yield StreamChunk(model=self.model, usage=estimate_usage(messages, text))
