from functools import lru_cache
from pathlib import Path
from typing import Annotated, Literal

from pydantic import SecretStr, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # NoDecode: read "key1,key2" as a plain string; the validator below splits it.
    api_keys: Annotated[list[str], NoDecode] = ["dev-secret-key"]
    data_dir: Path = Path("data")
    max_upload_bytes: int = 5_000_000

    chunk_size_words: int = 120
    chunk_overlap_words: int = 30
    top_k: int = 4
    min_score: float = 0.05  # cosine similarity below this = "not relevant"

    embedder: Literal["hashing", "sentence-transformers"] = "hashing"
    vector_store: Literal["numpy", "qdrant"] = "numpy"
    qdrant_url: str = "http://localhost:6333"

    llm_provider: Literal["none", "openai"] = "none"
    llm_base_url: str = "http://localhost:11434/v1"
    llm_model: str = "llama3.2:3b"
    llm_api_key: SecretStr = SecretStr("")
    llm_timeout_seconds: float = 60.0

    @model_validator(mode="before")
    @classmethod
    def split_api_keys(cls, data: dict) -> dict:
        keys = data.get("api_keys")
        if isinstance(keys, str):
            data["api_keys"] = [k.strip() for k in keys.split(",") if k.strip()]
        return data

    @model_validator(mode="after")
    def check_chunking(self) -> "Settings":
        if not 0 <= self.chunk_overlap_words < self.chunk_size_words:
            raise ValueError("CHUNK_OVERLAP_WORDS must be >= 0 and smaller than CHUNK_SIZE_WORDS")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
