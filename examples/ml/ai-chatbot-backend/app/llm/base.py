"""The provider abstraction: the rest of the app only knows these types.

Any LLM (local Ollama, OpenRouter, Groq, OpenAI, a fake for tests) is plugged in by
implementing `LLMProvider`. Routes never import httpx or a vendor SDK directly.
"""
from abc import ABC, abstractmethod
from collections.abc import AsyncGenerator
from dataclasses import dataclass

# A chat message as LLM APIs expect it: {"role": "system"|"user"|"assistant", "content": "..."}
ChatMessage = dict[str, str]


@dataclass
class Usage:
    prompt_tokens: int
    completion_tokens: int
    estimated: bool = False  # True when we had to guess because the provider sent no usage

    @property
    def total_tokens(self) -> int:
        return self.prompt_tokens + self.completion_tokens


@dataclass
class Completion:
    content: str
    model: str
    usage: Usage


@dataclass
class StreamChunk:
    delta: str = ""  # the next piece of text (may be empty, e.g. in the final usage chunk)
    model: str | None = None
    usage: Usage | None = None  # usually only present in the LAST chunk


class LLMError(Exception):
    """The provider failed (bad key, 5xx, malformed reply...). Mapped to HTTP 502."""

    status_code = 502


class LLMTimeoutError(LLMError):
    """The provider did not answer in time. Mapped to HTTP 504."""

    status_code = 504


def estimate_tokens(text: str) -> int:
    # Rule of thumb for English: ~4 characters per token. Only used as a fallback.
    return max(1, round(len(text) / 4))


def estimate_usage(messages: list[ChatMessage], completion: str) -> Usage:
    prompt = sum(estimate_tokens(m["content"]) for m in messages)
    return Usage(prompt_tokens=prompt, completion_tokens=estimate_tokens(completion), estimated=True)


class LLMProvider(ABC):
    name: str
    model: str

    @abstractmethod
    async def complete(self, messages: list[ChatMessage]) -> Completion:
        """Return the whole answer at once."""

    @abstractmethod
    def stream(self, messages: list[ChatMessage]) -> AsyncGenerator[StreamChunk]:
        """Yield the answer piece by piece as the model generates it."""

    async def aclose(self) -> None:  # release network connections on shutdown
        return None
