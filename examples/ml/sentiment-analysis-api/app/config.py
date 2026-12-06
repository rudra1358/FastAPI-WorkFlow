from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    sentiment_backend: Literal["sklearn", "transformers"] = "sklearn"
    model_path: Path = BASE_DIR / "artifacts" / "sentiment_model.joblib"
    transformers_model: str = "distilbert-base-uncased-finetuned-sst-2-english"


@lru_cache
def get_settings() -> Settings:
    return Settings()
