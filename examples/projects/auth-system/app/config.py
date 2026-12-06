"""Settings are read from environment variables (and an optional .env file)."""
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "Auth System"
    # SQLite by default so the project runs with zero setup.
    # For PostgreSQL: postgresql+psycopg://user:password@host:5432/dbname
    database_url: str = "sqlite:///./auth.db"

    # The key that signs JWTs. Anyone who knows it can forge tokens -> keep it secret.
    secret_key: str = "dev-only-insecure-secret-key-change-me-0123456789"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 15
    refresh_token_expire_days: int = 7


@lru_cache  # read the environment once, reuse the same object everywhere
def get_settings() -> Settings:
    return Settings()
