"""Runtime configuration for the AI council engine.

Settings are read from environment variables at engine construction time
(never from committed files). Only the backend process needs access to these
values; no key is ever returned to the frontend.
"""

from __future__ import annotations

import math
import os
from collections.abc import Mapping
from dataclasses import dataclass

from .errors import EngineConfigurationError

DEFAULT_MODEL = "gemini-2.5-flash"
DEFAULT_TEMPERATURE = 0.7
DEFAULT_LLM_TIMEOUT_SECONDS = 20.0
DEFAULT_MAX_RETRIES = 2
DEFAULT_RETRY_BACKOFF_SECONDS = 1.0
DEFAULT_MAX_CONCURRENCY = 5


def _env_text(source: Mapping[str, str], name: str) -> str | None:
    value = source.get(name)
    if value is None:
        return None
    cleaned = value.strip()
    return cleaned or None


def _parse_float(
    source: Mapping[str, str],
    name: str,
    default: float,
) -> float:
    raw = _env_text(source, name)
    if raw is None:
        return default
    try:
        value = float(raw)
    except ValueError as exc:
        raise EngineConfigurationError(
            f"{name} must be a number, got {raw!r}."
        ) from exc
    if not math.isfinite(value):
        raise EngineConfigurationError(f"{name} must be a finite number.")
    return value


def _parse_int(source: Mapping[str, str], name: str, default: int) -> int:
    raw = _env_text(source, name)
    if raw is None:
        return default
    try:
        return int(raw)
    except ValueError as exc:
        raise EngineConfigurationError(
            f"{name} must be an integer, got {raw!r}."
        ) from exc


@dataclass(frozen=True)
class EngineSettings:
    """Configuration for :class:`app.ai_engine.engine.CouncilEngine`.

    Environment variables:
        GEMINI_API_KEY: Gemini API key (required for the real engine).
        GEMINI_MODEL: Gemini model id (default ``gemini-2.5-flash``).
        GEMINI_TEMPERATURE: Sampling temperature, ``0.0``-``2.0`` (default 0.7).
        GEMINI_MAX_OUTPUT_TOKENS: Optional per-response token cap (> 0).
        COUNCIL_LLM_TIMEOUT_SECONDS: Per-request HTTP timeout (> 0, default 20).
        COUNCIL_MAX_RETRIES: Retries for transient provider failures (default 2).
        COUNCIL_RETRY_BACKOFF_SECONDS: Base delay between retries (default 1.0).
        COUNCIL_MAX_CONCURRENCY: Parallel LLM calls in a stage (default 5).
    """

    gemini_api_key: str | None = None
    model: str = DEFAULT_MODEL
    temperature: float = DEFAULT_TEMPERATURE
    llm_timeout_seconds: float = DEFAULT_LLM_TIMEOUT_SECONDS
    max_retries: int = DEFAULT_MAX_RETRIES
    retry_backoff_seconds: float = DEFAULT_RETRY_BACKOFF_SECONDS
    max_concurrency: int = DEFAULT_MAX_CONCURRENCY
    max_output_tokens: int | None = None

    def __post_init__(self) -> None:
        key = self.gemini_api_key
        if key is not None:
            if not isinstance(key, str):
                raise EngineConfigurationError(
                    "GEMINI_API_KEY must be a string when provided."
                )
            key = key.strip() or None
            object.__setattr__(self, "gemini_api_key", key)

        if not isinstance(self.model, str) or not self.model.strip():
            raise EngineConfigurationError("GEMINI_MODEL must not be blank.")
        object.__setattr__(self, "model", self.model.strip())

        if (
            isinstance(self.temperature, bool)
            or not isinstance(self.temperature, (int, float))
            or not math.isfinite(float(self.temperature))
            or not 0.0 <= float(self.temperature) <= 2.0
        ):
            raise EngineConfigurationError(
                "GEMINI_TEMPERATURE must be between 0.0 and 2.0."
            )
        object.__setattr__(self, "temperature", float(self.temperature))

        if (
            isinstance(self.llm_timeout_seconds, bool)
            or not isinstance(self.llm_timeout_seconds, (int, float))
            or not math.isfinite(float(self.llm_timeout_seconds))
            or float(self.llm_timeout_seconds) <= 0
        ):
            raise EngineConfigurationError(
                "COUNCIL_LLM_TIMEOUT_SECONDS must be greater than 0."
            )
        object.__setattr__(
            self, "llm_timeout_seconds", float(self.llm_timeout_seconds)
        )

        if (
            isinstance(self.max_retries, bool)
            or not isinstance(self.max_retries, int)
            or self.max_retries < 0
        ):
            raise EngineConfigurationError(
                "COUNCIL_MAX_RETRIES must be an integer greater than or equal to 0."
            )

        if (
            isinstance(self.retry_backoff_seconds, bool)
            or not isinstance(self.retry_backoff_seconds, (int, float))
            or not math.isfinite(float(self.retry_backoff_seconds))
            or float(self.retry_backoff_seconds) < 0
        ):
            raise EngineConfigurationError(
                "COUNCIL_RETRY_BACKOFF_SECONDS must be a non-negative number."
            )
        object.__setattr__(
            self, "retry_backoff_seconds", float(self.retry_backoff_seconds)
        )

        if (
            isinstance(self.max_concurrency, bool)
            or not isinstance(self.max_concurrency, int)
            or self.max_concurrency < 1
        ):
            raise EngineConfigurationError(
                "COUNCIL_MAX_CONCURRENCY must be an integer greater than or equal to 1."
            )

        if self.max_output_tokens is not None and (
            isinstance(self.max_output_tokens, bool)
            or not isinstance(self.max_output_tokens, int)
            or self.max_output_tokens <= 0
        ):
            raise EngineConfigurationError(
                "GEMINI_MAX_OUTPUT_TOKENS must be a positive integer when set."
            )

    @classmethod
    def from_env(cls, env: Mapping[str, str] | None = None) -> "EngineSettings":
        """Build settings from environment variables (or an explicit mapping)."""

        source: Mapping[str, str] = os.environ if env is None else env
        max_tokens_raw = _env_text(source, "GEMINI_MAX_OUTPUT_TOKENS")
        max_output_tokens: int | None = None
        if max_tokens_raw is not None:
            max_output_tokens = _parse_int(
                source, "GEMINI_MAX_OUTPUT_TOKENS", 0
            )

        return cls(
            gemini_api_key=_env_text(source, "GEMINI_API_KEY"),
            model=_env_text(source, "GEMINI_MODEL") or DEFAULT_MODEL,
            temperature=_parse_float(
                source, "GEMINI_TEMPERATURE", DEFAULT_TEMPERATURE
            ),
            llm_timeout_seconds=_parse_float(
                source, "COUNCIL_LLM_TIMEOUT_SECONDS", DEFAULT_LLM_TIMEOUT_SECONDS
            ),
            max_retries=_parse_int(
                source, "COUNCIL_MAX_RETRIES", DEFAULT_MAX_RETRIES
            ),
            retry_backoff_seconds=_parse_float(
                source,
                "COUNCIL_RETRY_BACKOFF_SECONDS",
                DEFAULT_RETRY_BACKOFF_SECONDS,
            ),
            max_concurrency=_parse_int(
                source, "COUNCIL_MAX_CONCURRENCY", DEFAULT_MAX_CONCURRENCY
            ),
            max_output_tokens=max_output_tokens,
        )
