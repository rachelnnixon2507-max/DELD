"""Application configuration loaded strictly from environment variables."""

from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "CircuitMind AI — LiveLab API"
    APP_VERSION: str = "0.1.0"
    APP_ENV: str = "development"
    DEBUG: bool = True
    API_V1_PREFIX: str = "/api/v1"

    DATABASE_URL: str = "postgresql+asyncpg://circuitmind:circuitmind_dev@localhost:5432/circuitmind"
    SYNC_DATABASE_URL: str = "postgresql://circuitmind:circuitmind_dev@localhost:5432/circuitmind"

    SECRET_KEY: str = "dev-only-change-before-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 120

    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    # AI Integration (server-side only)
    LLM_PROVIDER: str = "openai"
    LLM_API_KEY: str = ""
    LLM_MODEL: str = "gpt-4o-mini"
    VISION_MODEL: str = "gpt-4o"

    # Storage & Hardware
    UPLOAD_DIR: str = "./uploads"
    PROBE_SERIAL_PORT: str = ""
    PROBE_BAUD_RATE: int = 115200
    PROBE_ALLOW_DEMO_MODE: bool = True

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
