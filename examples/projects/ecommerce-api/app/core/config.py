from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "E-commerce API"
    database_url: str = "sqlite:///./shop.db"
    secret_key: str = "dev-only-insecure-secret-key-change-me-0123456789"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    payment_webhook_secret: str = "whsec_dev_only_secret"
    currency: str = "usd"


@lru_cache
def get_settings() -> Settings:
    return Settings()
