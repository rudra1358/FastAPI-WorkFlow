from functools import lru_cache
from pathlib import Path

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    admin_api_key: SecretStr = SecretStr("change-me-admin-key")
    database_url: str = "sqlite:///./platform.db"
    redis_url: str = ""  # "" = no cache
    cache_ttl_seconds: int = 300
    models_dir: Path = Path("models")
    max_loaded_models: int = 5  # how many models to keep in RAM at once (LRU)
    max_batch_size: int = 100


@lru_cache
def get_settings() -> Settings:
    return Settings()
