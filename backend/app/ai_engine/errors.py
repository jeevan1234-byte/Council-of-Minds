"""Error types raised by the Council of Minds AI engine.

The backend integration layer translates any engine exception into the shared
API error envelope (``502 ai_failure``), while an overall execution timeout
controlled by ``AI_TIMEOUT_SECONDS`` becomes ``504 ai_timeout``. Keeping
specific exception types inside the engine makes failures easy to test and
diagnose in logs without exposing API keys or raw provider payloads to clients.
"""

from __future__ import annotations


class AIEngineError(Exception):
    """Base class for all expected engine failures."""


class EngineConfigurationError(AIEngineError):
    """The engine is misconfigured (missing key, invalid env var, missing SDK)."""


class EngineInputError(AIEngineError, ValueError):
    """The caller supplied an invalid or unsupported council input."""


class LLMError(AIEngineError):
    """The language model provider call failed."""


class LLMTimeoutError(LLMError):
    """The language model provider call timed out."""


class LLMResponseError(LLMError):
    """The provider returned empty, blocked or unparseable JSON output."""


class ResponseValidationError(AIEngineError):
    """Model output remained invalid after the repair attempt."""
