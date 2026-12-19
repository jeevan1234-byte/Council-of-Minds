"""Pytest fixtures and import-path setup for AI engine tests.

These tests are fully offline: no real Gemini calls are made. A fake LLM
client exercises the production orchestration and validation code.
"""

from __future__ import annotations

import sys
from pathlib import Path

_BACKEND_DIR = Path(__file__).resolve().parents[3]
if str(_BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(_BACKEND_DIR))

import pytest

from app.ai_engine.config import EngineSettings
from app.ai_engine.tests.fakes import FakeLLMClient


@pytest.fixture
def engine_settings() -> EngineSettings:
    return EngineSettings(
        gemini_api_key="test-key",
        model="gemini-test",
        temperature=0.5,
        llm_timeout_seconds=5.0,
        max_retries=0,
        retry_backoff_seconds=0.0,
        max_concurrency=5,
    )


@pytest.fixture
def fake_llm() -> FakeLLMClient:
    return FakeLLMClient()
