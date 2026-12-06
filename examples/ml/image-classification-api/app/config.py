"""Application settings, read from environment variables (or a .env file)."""
from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Which classifier implementation to load at startup.
    model_backend: Literal["sklearn", "torch"] = "sklearn"
    model_path: Path = BASE_DIR / "artifacts" / "digits_model.joblib"

    # Upload limits - protect the server from huge or malicious files.
    max_upload_bytes: int = 2_000_000  # 2 MB
    max_image_pixels: int = 16_000_000  # width * height
    allowed_content_types: tuple[str, ...] = ("image/png", "image/jpeg", "image/webp")
    default_top_k: int = 3


@lru_cache
def get_settings() -> Settings:
    return Settings()
