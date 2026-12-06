"""Typed configuration, loaded per environment.

Precedence (highest wins):  real environment variables  >  .env.<APP_ENV>  >  .env  >  defaults.
So a developer keeps local values in .env.development, CI sets env vars, and production
gets its values from the platform's secret store - the code never changes.
"""

import os
from functools import lru_cache
from typing import Literal

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

Environment = Literal["development", "test", "production"]
APP_ENV = os.getenv("APP_ENV", "development")


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(".env", f".env.{APP_ENV}"),  # later files override earlier ones
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Production Backend"
    version: str = "1.0.0"
    app_env: Environment = "development"
    debug: bool = False

    database_url: str = "sqlite+aiosqlite:///./dev.db"
    redis_url: str = "redis://localhost:6379/0"
    secret_key: str = "change-me"

    log_level: str = "INFO"
    log_json: bool = True

    rate_limit_requests: int = 60
    rate_limit_window_seconds: int = 60
    cache_ttl_seconds: int = 30
    cors_origins: list[str] = []

    @property
    def docs_enabled(self) -> bool:
        return self.app_env != "production"

    @model_validator(mode="after")
    def check_production_safety(self) -> "Settings":
        # Fail fast at startup instead of running production with unsafe defaults.
        if self.app_env == "production":
            if self.debug:
                raise ValueError("DEBUG must be false in production")
            if self.secret_key == "change-me" or len(self.secret_key) < 32:
                raise ValueError("SECRET_KEY must be set to a strong value (32+ chars) in production")
            if self.database_url.startswith("sqlite"):
                raise ValueError("Use PostgreSQL in production, not SQLite")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
