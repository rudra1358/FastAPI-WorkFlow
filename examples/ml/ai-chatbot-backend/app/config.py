"""All configuration comes from environment variables (12-factor style). Secrets never live in code."""
from functools import lru_cache
from typing import Literal

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "sqlite:///./chat.db"

    # LLM provider
    llm_provider: Literal["echo", "openai"] = "echo"
    llm_base_url: str = "http://localhost:11434/v1"
    llm_api_key: SecretStr = SecretStr("")  # SecretStr hides the value in logs and repr()
    llm_model: str = "llama3.2:3b"
    llm_timeout_seconds: float = 60.0
    system_prompt: str = "You are a helpful assistant. Answer concisely."
    max_history_messages: int = 20  # how many earlier messages we send back to the model

    # Protection
    rate_limit_requests: int = 20
    rate_limit_window_seconds: int = 60
    allow_registration: bool = True


@lru_cache
def get_settings() -> Settings:
    return Settings()
