"""Application configuration loaded from environment variables / .env."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv
from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime settings.

    Every value can be overridden with an environment variable of the same name
    (case-insensitive), which keeps credentials out of the source tree.
    """

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Application
    app_name: str = "Council of Minds API"
    app_version: str = "1.0.0"
    app_env: str = "development"
    debug: bool = False
    api_prefix: str = "/api"
    log_level: str = "INFO"

    # CORS
    cors_origins: str = "http://localhost:3000,http://localhost:5173"
    cors_allow_credentials: bool = False

    # Rate limiting (in-process, per client IP)
    rate_limit_enabled: bool = True
    rate_limit_requests: int = Field(default=60, ge=1)
    rate_limit_debate_requests: int = Field(default=10, ge=1)
    rate_limit_window_seconds: float = Field(default=60.0, gt=0)

    # AI engine (Member 1's package lives in backend/app/ai_engine/)
    ai_engine_module: str = "app.ai_engine"
    ai_engine_attr: str = "run_council"
    ai_timeout_seconds: float = Field(default=120.0, gt=0)

    # Persistence (optional)
    supabase_url: str | None = None
    supabase_key: str | None = None
    supabase_table: str = "council_sessions"
    persistence_enabled: bool = True

    @field_validator("api_prefix")
    @classmethod
    def _normalise_prefix(cls, value: str) -> str:
        value = value.strip()
        if not value or value == "/":
            return ""
        return "/" + value.strip("/")

    @field_validator("log_level")
    @classmethod
    def _normalise_log_level(cls, value: str) -> str:
        return value.strip().upper() or "INFO"

    @property
    def cors_origin_list(self) -> list[str]:
        origins = [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]
        return origins or ["http://localhost:5173"]

    @property
    def supabase_configured(self) -> bool:
        return bool(self.supabase_url and self.supabase_key)


@lru_cache
def get_settings() -> Settings:
    """Return the process-wide settings instance."""

    return Settings()


def load_env_file(env_file: str | Path | None = None) -> None:
    """Load ``.env`` values into ``os.environ`` for components that read it.

    pydantic-settings parses ``.env`` into :class:`Settings` but does not
    populate the process environment. The AI engine reads ``GEMINI_*`` and
    ``COUNCIL_*`` through ``os.environ``, so the same file is loaded here.
    Real environment variables always win (``override=False``).
    """

    path = Path(env_file or ".env")
    if path.is_file():
        load_dotenv(path, override=False)
