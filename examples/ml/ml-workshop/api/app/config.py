from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    model_dir: Path = Path("models/loan_approval/1.0.0")
    cors_origins: list[str] = ["http://localhost:5500", "http://127.0.0.1:5500"]
    log_level: str = "INFO"
