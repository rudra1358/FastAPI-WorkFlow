"""Same provider pattern as the ai-chatbot-backend project, reduced to what RAG needs."""
from abc import ABC, abstractmethod
from collections.abc import AsyncGenerator

ChatMessage = dict[str, str]


class LLMError(Exception):
    status_code = 502


class LLMTimeoutError(LLMError):
    status_code = 504


class LLMProvider(ABC):
    model: str

    @abstractmethod
    async def complete(self, messages: list[ChatMessage]) -> str: ...

    @abstractmethod
    def stream(self, messages: list[ChatMessage]) -> AsyncGenerator[str]: ...

    async def aclose(self) -> None:
        return None
