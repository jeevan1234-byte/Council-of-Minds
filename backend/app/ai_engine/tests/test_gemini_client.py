"""Offline tests for the Gemini SDK adapter using a fake SDK client."""

from __future__ import annotations

import threading
from dataclasses import dataclass, field
from typing import Any

import pytest

from app.ai_engine.config import EngineSettings
from app.ai_engine.errors import (
    EngineConfigurationError,
    LLMError,
    LLMResponseError,
    LLMTimeoutError,
)
from app.ai_engine.llm.client import GeminiClient
from app.ai_engine.models import AgentOpinion


class FakeResponse:
    def __init__(
        self,
        *,
        parsed: Any = None,
        text: str | None = None,
        block_reason: str | None = None,
    ) -> None:
        self.parsed = parsed
        self._text = text
        self.prompt_feedback = (
            type("Feedback", (), {"block_reason": block_reason})()
            if block_reason is not None
            else None
        )
        self.candidates: list[Any] = []

    @property
    def text(self) -> str:
        if self._text is None:
            raise ValueError("response has no text part")
        return self._text


class FakeApiError(Exception):
    def __init__(self, code: int, message: str = "api error") -> None:
        self.code = code
        super().__init__(message)


class FakeModels:
    def __init__(self, outcomes: list[Any]) -> None:
        self.outcomes = list(outcomes)
        self.calls: list[dict[str, Any]] = []
        self._lock = threading.Lock()

    def generate_content(self, *, model: str, contents: str, config: Any) -> Any:
        with self._lock:
            self.calls.append(
                {"model": model, "contents": contents, "config": config}
            )
            outcome = self.outcomes.pop(0)
        if isinstance(outcome, BaseException):
            raise outcome
        return outcome


class FakeSdkClient:
    def __init__(self, outcomes: list[Any]) -> None:
        self.models = FakeModels(outcomes)


def _settings(**overrides: Any) -> EngineSettings:
    values: dict[str, Any] = {
        "gemini_api_key": "secret-test-key",
        "model": "gemini-test-model",
        "temperature": 0.3,
        "llm_timeout_seconds": 2.5,
        "max_retries": 1,
        "retry_backoff_seconds": 0.0,
        "max_concurrency": 5,
        "max_output_tokens": 512,
    }
    values.update(overrides)
    return EngineSettings(**values)


def _opinion_payload() -> dict[str, Any]:
    return {
        "stance": "support",
        "argument": "Worth a small test.",
        "confidence": 0.7,
        "key_points": ["Cheap test"],
    }


@dataclass
class FactoryRecorder:
    outcomes_factory: Any
    sdk_clients: list[FakeSdkClient] = field(default_factory=list)
    thread_ids: list[int] = field(default_factory=list)
    _lock: threading.Lock = field(default_factory=threading.Lock, repr=False)

    def __call__(self) -> FakeSdkClient:
        with self._lock:
            sdk = FakeSdkClient(self.outcomes_factory())
            self.sdk_clients.append(sdk)
            self.thread_ids.append(threading.get_ident())
            return sdk


def test_missing_or_blank_api_key_raises_configuration_error():
    with pytest.raises(EngineConfigurationError, match="GEMINI_API_KEY"):
        GeminiClient(EngineSettings(gemini_api_key=None))
    with pytest.raises(EngineConfigurationError, match="GEMINI_API_KEY"):
        GeminiClient(EngineSettings(gemini_api_key="   "))


def test_generate_json_builds_structured_config_for_official_sdk():
    factory = FactoryRecorder(lambda: [FakeResponse(parsed=dict(_opinion_payload()))])
    client = GeminiClient(_settings(), client_factory=factory)

    result = client.generate_json(
        system_instruction="You are a test agent.",
        prompt="Decide carefully.",
        schema=AgentOpinion,
        temperature=0.15,
    )

    assert result == _opinion_payload()
    assert len(factory.sdk_clients) == 1
    sdk = factory.sdk_clients[0]
    assert len(sdk.models.calls) == 1
    call = sdk.models.calls[0]
    assert call["model"] == "gemini-test-model"
    assert call["contents"] == "Decide carefully."
    config = call["config"]
    assert config.system_instruction == "You are a test agent."
    assert config.response_mime_type == "application/json"
    assert config.response_schema is AgentOpinion
    assert config.temperature == 0.15
    assert config.max_output_tokens == 512
    assert config.http_options.timeout == 2500


def test_generate_json_uses_configured_temperature_and_thread_local_clients():
    factory = FactoryRecorder(
        lambda: [
            FakeResponse(parsed=dict(_opinion_payload())),
            FakeResponse(parsed=dict(_opinion_payload())),
        ]
    )
    client = GeminiClient(_settings(temperature=0.55), client_factory=factory)

    first = client.generate_json(
        system_instruction="sys",
        prompt="first",
        schema=AgentOpinion,
    )
    second = client.generate_json(
        system_instruction="sys",
        prompt="second",
        schema=AgentOpinion,
    )

    assert first == second == _opinion_payload()
    assert len(factory.sdk_clients) == 1  # Reused within the same thread.
    assert [call["contents"] for call in factory.sdk_clients[0].models.calls] == [
        "first",
        "second",
    ]
    assert (
        factory.sdk_clients[0].models.calls[0]["config"].temperature == 0.55
    )


def test_generate_json_parses_pydantic_dict_and_fenced_text_payloads():
    opinion = AgentOpinion(**_opinion_payload())
    sdk = FakeSdkClient(
        [
            FakeResponse(parsed=opinion),
            FakeResponse(parsed=dict(_opinion_payload())),
            FakeResponse(
                parsed=None,
                text="```json\n" + '{"stance": "support", "ok": true}' + "\n```",
            ),
        ]
    )
    client = GeminiClient(_settings(max_retries=0), client_factory=lambda: sdk)

    first = client.generate_json(
        system_instruction="sys", prompt="p1", schema=AgentOpinion
    )
    second = client.generate_json(
        system_instruction="sys", prompt="p2", schema=AgentOpinion
    )
    third = client.generate_json(
        system_instruction="sys", prompt="p3", schema=AgentOpinion
    )

    assert first == _opinion_payload()
    assert second == _opinion_payload()
    assert third == {"stance": "support", "ok": True}
    assert len(sdk.models.calls) == 3


@pytest.mark.parametrize(
    "response",
    [
        FakeResponse(parsed=None, text=None),
        FakeResponse(parsed=None, text="   "),
        FakeResponse(parsed=None, text="this is not json"),
        FakeResponse(parsed=None, text="[1, 2, 3]"),
    ],
)
def test_empty_or_malformed_model_output_raises_response_error(response):
    sdk = FakeSdkClient([response])
    client = GeminiClient(_settings(max_retries=2), client_factory=lambda: sdk)

    with pytest.raises(LLMResponseError):
        client.generate_json(
            system_instruction="sys", prompt="p", schema=AgentOpinion
        )

    # Malformed model output is returned to the validation layer for repair;
    # transport retries are not spent here.
    assert len(sdk.models.calls) == 1


def test_blocked_prompt_reports_block_reason_without_leaking_secret():
    sdk = FakeSdkClient(
        [
            FakeResponse(
                parsed=None,
                text=None,
                block_reason="SAFETY secret-test-key",
            )
        ]
    )
    client = GeminiClient(_settings(max_retries=0), client_factory=lambda: sdk)

    with pytest.raises(LLMResponseError) as exc_info:
        client.generate_json(
            system_instruction="sys", prompt="p", schema=AgentOpinion
        )

    assert "SAFETY" in str(exc_info.value)
    assert "secret-test-key" not in str(exc_info.value)
    assert "[REDACTED]" in str(exc_info.value)


@pytest.mark.parametrize("status_code", [408, 429, 500, 502, 503, 504])
def test_transient_api_errors_are_retried_with_backoff(status_code):
    sdk = FakeSdkClient(
        [
            FakeApiError(status_code, "temporary failure"),
            FakeResponse(parsed=dict(_opinion_payload())),
        ]
    )
    client = GeminiClient(
        _settings(max_retries=1, retry_backoff_seconds=0.0),
        client_factory=lambda: sdk,
    )

    result = client.generate_json(
        system_instruction="sys", prompt="p", schema=AgentOpinion
    )

    assert result == _opinion_payload()
    assert len(sdk.models.calls) == 2


def test_non_retryable_api_error_raises_immediately_and_redacts_secret():
    sdk = FakeSdkClient(
        [FakeApiError(400, "bad request for secret-test-key")]
    )
    client = GeminiClient(
        _settings(max_retries=2, retry_backoff_seconds=0.0),
        client_factory=lambda: sdk,
    )

    with pytest.raises(LLMError) as exc_info:
        client.generate_json(
            system_instruction="sys", prompt="p", schema=AgentOpinion
        )

    message = str(exc_info.value)
    assert "400" in message
    assert "secret-test-key" not in message
    assert "[REDACTED]" in message
    assert len(sdk.models.calls) == 1


def test_exhausted_retries_raise_llm_error():
    sdk = FakeSdkClient(
        [FakeApiError(503, "unavailable"), FakeApiError(503, "still unavailable")]
    )
    client = GeminiClient(
        _settings(max_retries=1, retry_backoff_seconds=0.0),
        client_factory=lambda: sdk,
    )

    with pytest.raises(LLMError, match="503"):
        client.generate_json(
            system_instruction="sys", prompt="p", schema=AgentOpinion
        )

    assert len(sdk.models.calls) == 2


def test_timeouts_are_retried_then_reported_as_timeout_errors():
    sdk = FakeSdkClient(
        [TimeoutError("timed out"), FakeResponse(parsed=dict(_opinion_payload()))]
    )
    client = GeminiClient(
        _settings(max_retries=1, retry_backoff_seconds=0.0),
        client_factory=lambda: sdk,
    )
    result = client.generate_json(
        system_instruction="sys", prompt="p", schema=AgentOpinion
    )
    assert result == _opinion_payload()
    assert len(sdk.models.calls) == 2

    sdk_exhausted = FakeSdkClient(
        [TimeoutError("timed out"), TimeoutError("timed out again")]
    )
    client_exhausted = GeminiClient(
        _settings(max_retries=1, retry_backoff_seconds=0.0),
        client_factory=lambda: sdk_exhausted,
    )
    with pytest.raises(LLMTimeoutError):
        client_exhausted.generate_json(
            system_instruction="sys", prompt="p", schema=AgentOpinion
        )
    assert len(sdk_exhausted.models.calls) == 2


def test_timeout_with_retries_disabled_raises_timeout_error():
    sdk = FakeSdkClient([TimeoutError("timed out")])
    client = GeminiClient(
        _settings(max_retries=0, retry_backoff_seconds=0.0),
        client_factory=lambda: sdk,
    )

    with pytest.raises(LLMTimeoutError):
        client.generate_json(
            system_instruction="sys", prompt="p", schema=AgentOpinion
        )
    assert len(sdk.models.calls) == 1


def test_connection_errors_are_retried():
    sdk = FakeSdkClient(
        [
            ConnectionError("connection reset"),
            FakeResponse(parsed=dict(_opinion_payload())),
        ]
    )
    client = GeminiClient(
        _settings(max_retries=1, retry_backoff_seconds=0.0),
        client_factory=lambda: sdk,
    )

    result = client.generate_json(
        system_instruction="sys", prompt="p", schema=AgentOpinion
    )

    assert result == _opinion_payload()
    assert len(sdk.models.calls) == 2


def test_sdk_clients_are_created_per_worker_thread():
    barrier = threading.Barrier(2, timeout=5.0)
    factory = FactoryRecorder(lambda: [FakeResponse(parsed=dict(_opinion_payload()))])
    client = GeminiClient(_settings(max_retries=0), client_factory=factory)
    results: list[dict[str, Any]] = []
    errors: list[BaseException] = []

    def worker() -> None:
        try:
            barrier.wait()
            results.append(
                client.generate_json(
                    system_instruction="sys", prompt="p", schema=AgentOpinion
                )
            )
        except BaseException as exc:  # pragma: no cover - surfaced below
            errors.append(exc)

    threads = [threading.Thread(target=worker) for _ in range(2)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join(timeout=10)

    assert errors == []
    assert results == [_opinion_payload(), _opinion_payload()]
    assert len(factory.sdk_clients) == 2
    assert len(set(factory.thread_ids)) == 2
