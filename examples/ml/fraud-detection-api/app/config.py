from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    model_dir: Path = Path("models/fraud_detector/1.0.0")
    database_url: str = "sqlite:///./fraud.db"
    # None -> use the threshold chosen during training (metadata.json).
    # Set FRAUD_THRESHOLD=0.3 to catch more fraud (more false alarms), 0.7 for fewer alarms.
    fraud_threshold: float | None = Field(default=None, ge=0, le=1)
    cors_origins: list[str] = ["http://localhost:5500", "http://127.0.0.1:5500"]
