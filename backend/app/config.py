"""
Application configuration via environment variables.
Uses pydantic-settings for type-safe, validated config.
"""

from typing import Literal
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """All app configuration — driven by .env or environment variables."""

    # Database
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/support_crm"

    # Security
    SECRET_KEY: str = "change-me-in-production-use-64-random-chars"
    ENVIRONMENT: Literal["development", "staging", "production"] = "development"

    # CORS
    CORS_ORIGINS: list[str] = [
        "http://localhost:5173",
        "http://localhost:3000",
    ]

    # Rate Limiting
    RATE_LIMIT_DEFAULT: str = "60/minute"
    RATE_LIMIT_CREATE: str = "10/minute"
    RATE_LIMIT_UPDATE: str = "30/minute"

    # Pagination defaults
    DEFAULT_PAGE_SIZE: int = 20
    MAX_PAGE_SIZE: int = 100

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
    )


# Singleton — import this everywhere
settings = Settings()
