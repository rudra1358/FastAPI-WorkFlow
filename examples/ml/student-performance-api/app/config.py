from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Values can be overridden with environment variables, e.g. MODEL_DIR=..."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    model_dir: Path = Path("models/student_score/1.0.0")
    # Where the HTML frontend is served from during development
    cors_origins: list[str] = ["http://localhost:5500", "http://127.0.0.1:5500"]
