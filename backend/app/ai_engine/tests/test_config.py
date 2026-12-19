"""Tests for environment-driven engine configuration."""

from __future__ import annotations

import pytest

from app.ai_engine.config import (
    DEFAULT_LLM_TIMEOUT_SECONDS,
    DEFAULT_MAX_CONCURRENCY,
    DEFAULT_MAX_RETRIES,
    DEFAULT_MODEL,
    DEFAULT_RETRY_BACKOFF_SECONDS,
    DEFAULT_TEMPERATURE,
    EngineSettings,
)
from app.ai_engine.errors import EngineConfigurationError


def test_defaults_with_empty_environment():
    settings = EngineSettings.from_env({})

    assert settings.gemini_api_key is None
    assert settings.model == DEFAULT_MODEL
    assert settings.temperature == DEFAULT_TEMPERATURE
    assert settings.llm_timeout_seconds == DEFAULT_LLM_TIMEOUT_SECONDS
    assert settings.max_retries == DEFAULT_MAX_RETRIES
    assert settings.retry_backoff_seconds == DEFAULT_RETRY_BACKOFF_SECONDS
    assert settings.max_concurrency == DEFAULT_MAX_CONCURRENCY
    assert settings.max_output_tokens is None


def test_environment_overrides_all_settings():
    settings = EngineSettings.from_env(
        {
            "GEMINI_API_KEY": "  test-key  ",
            "GEMINI_MODEL": "  gemini-custom-model ",
            "GEMINI_TEMPERATURE": "0.25",
            "GEMINI_MAX_OUTPUT_TOKENS": "1024",
            "COUNCIL_LLM_TIMEOUT_SECONDS": "12.5",
            "COUNCIL_MAX_RETRIES": "3",
            "COUNCIL_RETRY_BACKOFF_SECONDS": "0.25",
            "COUNCIL_MAX_CONCURRENCY": "2",
        }
    )

    assert settings.gemini_api_key == "test-key"
    assert settings.model == "gemini-custom-model"
    assert settings.temperature == 0.25
    assert settings.max_output_tokens == 1024
    assert settings.llm_timeout_seconds == 12.5
    assert settings.max_retries == 3
    assert settings.retry_backoff_seconds == 0.25
    assert settings.max_concurrency == 2


def test_blank_optional_environment_values_fall_back_to_defaults():
    settings = EngineSettings.from_env(
        {
            "GEMINI_API_KEY": "   ",
            "GEMINI_MODEL": "   ",
            "GEMINI_TEMPERATURE": " ",
            "GEMINI_MAX_OUTPUT_TOKENS": "",
        }
    )

    assert settings.gemini_api_key is None
    assert settings.model == DEFAULT_MODEL
    assert settings.temperature == DEFAULT_TEMPERATURE
    assert settings.max_output_tokens is None


@pytest.mark.parametrize(
    ("env", "fragment"),
    [
        ({"GEMINI_TEMPERATURE": "warm"}, "GEMINI_TEMPERATURE"),
        ({"GEMINI_TEMPERATURE": "2.5"}, "GEMINI_TEMPERATURE"),
        ({"GEMINI_TEMPERATURE": "-0.1"}, "GEMINI_TEMPERATURE"),
        ({"GEMINI_TEMPERATURE": "nan"}, "GEMINI_TEMPERATURE"),
        ({"COUNCIL_LLM_TIMEOUT_SECONDS": "abc"}, "COUNCIL_LLM_TIMEOUT_SECONDS"),
        ({"COUNCIL_LLM_TIMEOUT_SECONDS": "0"}, "COUNCIL_LLM_TIMEOUT_SECONDS"),
        ({"COUNCIL_LLM_TIMEOUT_SECONDS": "inf"}, "COUNCIL_LLM_TIMEOUT_SECONDS"),
        ({"COUNCIL_MAX_RETRIES": "many"}, "COUNCIL_MAX_RETRIES"),
        ({"COUNCIL_MAX_RETRIES": "-1"}, "COUNCIL_MAX_RETRIES"),
        ({"COUNCIL_RETRY_BACKOFF_SECONDS": "-1"}, "COUNCIL_RETRY_BACKOFF_SECONDS"),
        ({"COUNCIL_RETRY_BACKOFF_SECONDS": "fast"}, "COUNCIL_RETRY_BACKOFF_SECONDS"),
        ({"COUNCIL_MAX_CONCURRENCY": "0"}, "COUNCIL_MAX_CONCURRENCY"),
        ({"COUNCIL_MAX_CONCURRENCY": "five"}, "COUNCIL_MAX_CONCURRENCY"),
        ({"GEMINI_MAX_OUTPUT_TOKENS": "0"}, "GEMINI_MAX_OUTPUT_TOKENS"),
        ({"GEMINI_MAX_OUTPUT_TOKENS": "-5"}, "GEMINI_MAX_OUTPUT_TOKENS"),
        ({"GEMINI_MAX_OUTPUT_TOKENS": "lots"}, "GEMINI_MAX_OUTPUT_TOKENS"),
    ],
)
def test_invalid_environment_values_raise_configuration_error(env, fragment):
    with pytest.raises(EngineConfigurationError) as exc_info:
        EngineSettings.from_env(env)

    assert fragment in str(exc_info.value)


@pytest.mark.parametrize(
    "kwargs",
    [
        {"model": "   "},
        {"temperature": 2.1},
        {"temperature": float("nan")},
        {"llm_timeout_seconds": 0},
        {"max_retries": -1},
        {"retry_backoff_seconds": -0.5},
        {"max_concurrency": 0},
        {"max_output_tokens": 0},
        {"max_concurrency": True},
    ],
)
def test_direct_construction_validates_values(kwargs):
    with pytest.raises(EngineConfigurationError):
        EngineSettings(**kwargs)


def test_settings_are_immutable():
    settings = EngineSettings.from_env({})

    with pytest.raises(Exception):
        settings.model = "changed"  # type: ignore[misc]
