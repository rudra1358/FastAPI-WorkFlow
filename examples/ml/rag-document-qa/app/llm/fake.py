"""A fake LLM for tests: records the prompt it received and returns a fixed answer."""
from collections.abc import AsyncGenerator

from app.llm.base import ChatMessage, LLMProvider


class FakeLLM(LLMProvider):
    model = "fake-llm"

    def __init__(self, answer: str = "Employees get 25 vacation days per year [1]."):
        self.answer = answer
        self.calls: list[list[ChatMessage]] = []

    async def complete(self, messages: list[ChatMessage]) -> str:
        self.calls.append(messages)
        return self.answer

    async def stream(self, messages: list[ChatMessage]) -> AsyncGenerator[str]:
        self.calls.append(messages)
        for word in self.answer.split(" "):
            yield word + " "
