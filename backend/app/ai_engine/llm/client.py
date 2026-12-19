"""Official Gemini SDK adapter with JSON-schema output, retries and timeouts."""

from __future__ import annotations

import json
import logging
import threading
import time
from collections.abc import Callable, Mapping
from functools import lru_cache
from typing import Any, Protocol, runtime_checkable

from pydantic import BaseModel

from ..config import EngineSettings
from ..errors import (
    EngineConfigurationError,
    LLMError,
    LLMResponseError,
    LLMTimeoutError,
)

logger = logging.getLogger(__name__)

_RETRYABLE_STATUS_CODES = frozenset({408, 429, 500, 502, 503, 504})
_MAX_ERROR_TEXT = 240


@runtime_checkable
class LLMClient(Protocol):
    """Minimal structured-output interface consumed by the council code.

    Implementations must return a JSON-object mapping for ``schema``. They may
    raise :class:`LLMResponseError` for unparseable output, or other
    :class:`LLMError` subclasses for transport/provider failures.
    """

    def generate_json(
        self,
        *,
        system_instruction: str,
        prompt: str,
        schema: type[BaseModel],
        temperature: float | None = None,
    ) -> dict[str, Any]:
        """Generate a JSON object matching ``schema``."""


def _strip_code_fence(text: str) -> str:
    stripped = text.strip()
    if not stripped.startswith("```"):
        return stripped
    lines = stripped.splitlines()
    if lines and lines[0].strip().startswith("```"):
        lines = lines[1:]
    if lines and lines[-1].strip() == "```":
        lines = lines[:-1]
    return "\n".join(lines).strip()


@lru_cache(maxsize=1)
def _load_genai_sdk() -> tuple[Any, Any]:
    try:
        from google import genai
        from google.genai import types
    except ImportError as exc:  # pragma: no cover - environment-specific
        raise EngineConfigurationError(
            "The official 'google-genai' package is required by the AI engine. "
            "Install it in the backend environment."
        ) from exc
    return genai, types


class GeminiClient:
    """Synchronous Gemini client using the official ``google-genai`` SDK.

    Each worker thread lazily gets its own SDK client instance (the SDK client
    is lightweight, and per-thread instances avoid sharing transport state).
    Requests use JSON response mime type plus the supplied Pydantic schema so
    Gemini returns structured output. Transient provider errors are retried with
    exponential backoff; timeouts and exhausted retries raise typed errors.
    """

    def __init__(
        self,
        settings: EngineSettings,
        *,
        client_factory: Callable[[], Any] | None = None,
    ) -> None:
        self._settings = settings
        configured_key = (settings.gemini_api_key or "").strip() or None
        self._secret: str | None = configured_key
        self._client_factory = client_factory

        if self._client_factory is None:
            if not configured_key:
                raise EngineConfigurationError(
                    "GEMINI_API_KEY is not configured for the AI engine."
                )
            genai, _types = _load_genai_sdk()
            api_key = configured_key
            self._client_factory = lambda: genai.Client(api_key=api_key)

        self._thread_local = threading.local()

    # -- public API --------------------------------------------------------
    def generate_json(
        self,
        *,
        system_instruction: str,
        prompt: str,
        schema: type[BaseModel],
        temperature: float | None = None,
    ) -> dict[str, Any]:
        """Call Gemini and return a validated-shape JSON object payload."""

        _, types = _load_genai_sdk()
        effective_temperature = (
            self._settings.temperature if temperature is None else temperature
        )
        timeout_ms = max(1, int(self._settings.llm_timeout_seconds * 1000))
        config_kwargs: dict[str, Any] = {
            "system_instruction": system_instruction,
            "response_mime_type": "application/json",
            "response_schema": schema,
            "temperature": effective_temperature,
            "http_options": types.HttpOptions(timeout=timeout_ms),
        }
        if self._settings.max_output_tokens is not None:
            config_kwargs["max_output_tokens"] = self._settings.max_output_tokens
        config = types.GenerateContentConfig(**config_kwargs)

        max_attempts = self._settings.max_retries + 1
        response: Any = None
        for attempt in range(1, max_attempts + 1):
            try:
                response = self._sdk_client().models.generate_content(
                    model=self._settings.model,
                    contents=prompt,
                    config=config,
                )
                break
            except Exception as exc:
                retryable = self._is_retryable(exc)
                if not retryable or attempt >= max_attempts:
                    detail = self._describe_error(exc)
                    if self._is_timeout(exc):
                        raise LLMTimeoutError(
                            f"Gemini request timed out after {self._settings.llm_timeout_seconds:g}s "
                            f"({detail})."
                        ) from exc
                    raise LLMError(
                        f"Gemini request failed ({detail})."
                    ) from exc

                delay = self._settings.retry_backoff_seconds * (2 ** (attempt - 1))
                logger.warning(
                    "Gemini request failed on attempt %d/%d (%s); retrying in %.2fs.",
                    attempt,
                    max_attempts,
                    self._describe_error(exc),
                    delay,
                )
                if delay > 0:
                    time.sleep(delay)

        if response is None:  # pragma: no cover - defensive guard
            raise LLMError("Gemini request failed without a response.")
        return self._extract_payload(response, schema)

    # -- SDK plumbing ------------------------------------------------------
    def _sdk_client(self) -> Any:
        client = getattr(self._thread_local, "client", None)
        if client is None:
            assert self._client_factory is not None
            client = self._client_factory()
            self._thread_local.client = client
        return client

    def _extract_payload(
        self, response: Any, schema: type[BaseModel]
    ) -> dict[str, Any]:
        parsed = getattr(response, "parsed", None)
        if isinstance(parsed, BaseModel):
            return parsed.model_dump(mode="json")
        if isinstance(parsed, Mapping):
            return dict(parsed)

        text: Any = None
        text_error: Exception | None = None
        try:
            text = response.text
        except Exception as exc:  # SDK raises when no text part exists
            text_error = exc

        if not isinstance(text, str) or not text.strip():
            reason = self._response_block_reason(response) or (
                str(text_error) if text_error else "empty response"
            )
            raise LLMResponseError(
                f"Gemini returned no usable text for {schema.__name__} "
                f"({self._redact(str(reason))})."
            )

        cleaned = _strip_code_fence(text)
        try:
            data = json.loads(cleaned)
        except json.JSONDecodeError as exc:
            raise LLMResponseError(
                f"Gemini returned JSON that could not be parsed for {schema.__name__}."
            ) from exc
        if not isinstance(data, dict):
            raise LLMResponseError(
                f"Gemini returned a non-object JSON value for {schema.__name__}."
            )
        return data

    @staticmethod
    def _response_block_reason(response: Any) -> str | None:
        feedback = getattr(response, "prompt_feedback", None)
        if feedback is not None:
            block_reason = getattr(feedback, "block_reason", None)
            if block_reason:
                return f"prompt blocked: {block_reason}"
        candidates = getattr(response, "candidates", None) or []
        for candidate in candidates:
            finish_reason = getattr(candidate, "finish_reason", None)
            if finish_reason and str(finish_reason).upper() not in {
                "STOP",
                "FINISH_REASON_STOP",
                "1",
            }:
                return f"finish reason: {finish_reason}"
        return None

    # -- error classification ---------------------------------------------
    @staticmethod
    def _is_timeout(exc: BaseException) -> bool:
        if isinstance(exc, TimeoutError):
            return True
        return any(
            "timeout" in cls.__name__.lower() for cls in type(exc).__mro__
        )

    def _is_retryable(self, exc: BaseException) -> bool:
        code = getattr(exc, "code", None)
        if isinstance(code, int) and not isinstance(code, bool):
            return code in _RETRYABLE_STATUS_CODES
        if self._is_timeout(exc):
            return True
        if isinstance(exc, (ConnectionError, OSError)):
            return True
        return any(
            token in cls.__name__.lower()
            for cls in type(exc).__mro__
            for token in ("transport", "connection", "network")
        )

    def _redact(self, text: str) -> str:
        if self._secret:
            return text.replace(self._secret, "[REDACTED]")
        return text

    def _describe_error(self, exc: BaseException) -> str:
        name = type(exc).__name__
        code = getattr(exc, "code", None)
        try:
            message = str(exc).strip().replace("\r", " ").replace("\n", " ")
        except Exception:  # pragma: no cover - defensive
            message = ""
        message = self._redact(message)
        if len(message) > _MAX_ERROR_TEXT:
            message = message[: _MAX_ERROR_TEXT - 3] + "..."
        parts = [name]
        if code is not None:
            parts.append(f"code={code}")
        if message:
            parts.append(message)
        return " ".join(parts)
