from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    model_dir: Path = Path("models/heart_risk/1.0.0")
    database_url: str = "sqlite:///./health.db"
    cors_origins: list[str] = ["http://localhost:5500", "http://127.0.0.1:5500"]
