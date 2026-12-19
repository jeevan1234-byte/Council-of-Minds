"""End-to-end engine tests and shared API contract verification."""

from __future__ import annotations

import asyncio
import json

import pytest

from app.ai_engine import (
    CouncilEngine,
    EngineConfigurationError,
    EngineInputError,
    run_council,
)
from app.ai_engine.config import EngineSettings
from app.ai_engine.engine import _normalise_inputs
from app.ai_engine.errors import LLMError, LLMTimeoutError, ResponseValidationError
from app.ai_engine.tests.fakes import (
    AGENT_NAMES,
    CHALLENGE_TARGETS,
    FakeCall,
    FakeLLMClient,
)

_ENV_NAMES = (
    "GEMINI_API_KEY",
    "GEMINI_MODEL",
    "GEMINI_TEMPERATURE",
    "GEMINI_MAX_OUTPUT_TOKENS",
    "COUNCIL_LLM_TIMEOUT_SECONDS",
    "COUNCIL_MAX_RETRIES",
    "COUNCIL_RETRY_BACKOFF_SECONDS",
    "COUNCIL_MAX_CONCURRENCY",
)

_DECISION = "Should I launch a startup with ₹50,000?"
_CONTEXT = "I am a college student."
_CONSTRAINTS = ["Limited budget", "No team yet"]


def _clear_engine_env(monkeypatch) -> None:
    for name in _ENV_NAMES:
        monkeypatch.delenv(name, raising=False)


def test_engine_returns_complete_contract_shaped_payload(engine_settings):
    fake = FakeLLMClient()
    result = CouncilEngine(settings=engine_settings, client=fake).run(
        decision=_DECISION,
        context=_CONTEXT,
        constraints=list(_CONSTRAINTS),
    )

    payload = result.to_contract_dict()
    assert set(payload) == {"agents", "debate", "verdict"}
    for backend_owned in ("session_id", "status", "decision", "created_at"):
        assert backend_owned not in payload

    # Must be plain JSON-serialisable data with enum values as strings.
    encoded = json.dumps(payload, ensure_ascii=False)
    assert json.loads(encoded) == payload
    assert "The Optimist" in encoded

    agents = payload["agents"]
    assert [agent["name"] for agent in agents] == AGENT_NAMES
    assert [agent["role"] for agent in agents] == [
        "optimist",
        "critic",
        "scientist",
        "economist",
        "strategist",
    ]
    for agent in agents:
        assert set(agent) == {
            "name",
            "role",
            "stance",
            "argument",
            "confidence",
            "key_points",
        }
        assert agent["stance"] in {"support", "oppose", "neutral", "mixed"}
        assert isinstance(agent["argument"], str) and agent["argument"].strip()
        assert 0.0 <= agent["confidence"] <= 1.0
        assert isinstance(agent["key_points"], list) and agent["key_points"]
        assert all(isinstance(point, str) for point in agent["key_points"])

    debate = payload["debate"]
    assert len(debate) == 14
    for turn in debate:
        assert set(turn) == {"round", "speaker", "target", "message", "kind"}
        assert turn["speaker"] in AGENT_NAMES
        assert turn["kind"] in {
            "opening",
            "challenge",
            "rebuttal",
            "synthesis",
            "closing",
            "statement",
        }
        assert isinstance(turn["round"], int) and turn["round"] >= 0
        assert isinstance(turn["message"], str) and turn["message"].strip()
        assert turn["target"] is None or turn["target"] in AGENT_NAMES
    assert {turn["round"] for turn in debate} == {1, 2, 3}
    assert [
        turn["target"]
        for turn in debate
        if turn["round"] == 2
    ] == [CHALLENGE_TARGETS[name] for name in AGENT_NAMES]

    verdict = payload["verdict"]
    assert set(verdict) == {
        "recommendation",
        "confidence",
        "summary",
        "key_reasons",
        "dissent",
        "next_steps",
    }
    assert verdict["recommendation"].strip()
    assert verdict["summary"].strip()
    assert 0.0 <= verdict["confidence"] <= 1.0
    assert verdict["key_reasons"]
    assert verdict["next_steps"]
    assert verdict["dissent"] is None or isinstance(verdict["dissent"], str)
    assert all(turn["kind"] in {"opening", "challenge", "rebuttal"} for turn in debate)


def test_run_council_callable_reads_environment_configuration(monkeypatch):
    _clear_engine_env(monkeypatch)
    monkeypatch.setenv("GEMINI_API_KEY", "env-test-key")
    monkeypatch.setenv("GEMINI_MODEL", "gemini-env-model")
    monkeypatch.setenv("GEMINI_TEMPERATURE", "0.4")
    monkeypatch.setenv("COUNCIL_MAX_CONCURRENCY", "3")

    captured: dict[str, object] = {}
    fake = FakeLLMClient()

    class FakeGeminiClient:
        def __init__(self, settings):
            captured["settings"] = settings
            self._fake = fake

        def generate_json(self, **kwargs):
            return self._fake.generate_json(**kwargs)

    monkeypatch.setattr("app.ai_engine.engine.GeminiClient", FakeGeminiClient)

    payload = run_council(
        _DECISION,
        context=_CONTEXT,
        constraints=_CONSTRAINTS,
    )

    assert set(payload) == {"agents", "debate", "verdict"}
    assert len(payload["agents"]) == 5
    settings = captured["settings"]
    assert settings.gemini_api_key == "env-test-key"
    assert settings.model == "gemini-env-model"
    assert settings.temperature == 0.4
    assert settings.max_concurrency == 3

    # Positional-only decision call also works with contract defaults.
    fake.calls.clear()
    payload_default = run_council(_DECISION)
    assert len(payload_default["agents"]) == 5
    first_prompt = fake.calls[0].prompt
    assert "Should I launch a startup with ₹50,000?" in first_prompt
    assert "(none provided)" in first_prompt
    assert "(none stated)" in first_prompt


def test_run_council_without_api_key_raises_instead_of_fabricating(monkeypatch):
    _clear_engine_env(monkeypatch)

    with pytest.raises(EngineConfigurationError, match="GEMINI_API_KEY"):
        run_council(_DECISION)


def test_council_engine_uses_injected_client_without_environment(monkeypatch):
    _clear_engine_env(monkeypatch)
    fake = FakeLLMClient()
    engine = CouncilEngine(
        settings=EngineSettings(gemini_api_key=None, max_concurrency=4),
        client=fake,
    )

    result = engine.run(_DECISION)

    assert len(result.agents) == 5
    assert len(fake.calls) == 15  # 14 debate calls + 1 verdict call


@pytest.mark.parametrize(
    "kwargs",
    [
        {"decision": ""},
        {"decision": "    "},
        {"decision": "abcd"},
        {"decision": "x" * 2001},
        {"decision": 123},
        {"decision": "Valid decision", "context": "c" * 5001},
        {"decision": "Valid decision", "context": 42},
        {"decision": "Valid decision", "constraints": "not-a-list"},
        {"decision": "Valid decision", "constraints": [f"c{i}" for i in range(11)]},
        {"decision": "Valid decision", "constraints": ["x" * 201]},
        {"decision": "Valid decision", "constraints": [123]},
    ],
)
def test_invalid_inputs_are_rejected_before_any_model_call(
    engine_settings, kwargs
):
    fake = FakeLLMClient()
    engine = CouncilEngine(settings=engine_settings, client=fake)

    with pytest.raises(EngineInputError):
        engine.run(**kwargs)

    assert fake.calls == []


def test_input_boundaries_normalise_without_mutating_caller_constraints():
    constraints = [" Budget ", "", "   "]
    original = list(constraints)

    decision, context, cleaned_constraints = _normalise_inputs(
        "  " + "abcde" + "  ",
        "  " + "c" * 5000 + "  ",
        constraints,
    )
    assert decision == "abcde"
    assert context == "c" * 5000
    assert cleaned_constraints == ["Budget"]
    assert constraints == original

    ten = [f"constraint {index}" for index in range(10)]
    decision, context, cleaned = _normalise_inputs("abcde", "", ten)
    assert cleaned == ten
    assert cleaned is not ten
    assert _normalise_inputs("abcde", None, None) == ("abcde", "", [])
    # None/empty inputs are handled without mutating input values.
    assert _normalise_inputs("abcde", "", []) == ("abcde", "", [])


def test_blank_constraints_are_omitted_from_model_brief(engine_settings):
    fake = FakeLLMClient()
    constraints = [" Budget ", "", "   "]
    engine = CouncilEngine(settings=engine_settings, client=fake)

    result = engine.run(_DECISION, constraints=constraints)

    assert len(result.agents) == 5
    assert constraints == [" Budget ", "", "   "]
    first_prompt = fake.calls[0].prompt
    assert "CONSTRAINTS:\n- Budget\n" in first_prompt
    assert "\n- \n" not in first_prompt


def test_engine_brief_contains_decision_context_and_constraints(engine_settings):
    fake = FakeLLMClient()
    engine = CouncilEngine(settings=engine_settings, client=fake)

    engine.run(_DECISION, context=_CONTEXT, constraints=_CONSTRAINTS)

    prompt = fake.calls[0].prompt
    assert f"DECISION:\n{_DECISION}" in prompt
    assert f"CONTEXT:\n{_CONTEXT}" in prompt
    assert "CONSTRAINTS:\n- Limited budget\n- No team yet" in prompt


@pytest.mark.parametrize("error_type", [LLMError, LLMTimeoutError])
def test_provider_errors_propagate_from_engine(engine_settings, error_type):
    def handler(call: FakeCall):
        raise error_type("provider failure")

    engine = CouncilEngine(settings=engine_settings, client=FakeLLMClient(handler))

    with pytest.raises(error_type):
        engine.run(_DECISION)


def test_invalid_model_output_propagates_validation_error(engine_settings):
    def handler(call: FakeCall):
        return {"unexpected": "shape"}

    engine = CouncilEngine(settings=engine_settings, client=FakeLLMClient(handler))

    with pytest.raises(ResponseValidationError):
        engine.run(_DECISION)


def test_engine_output_is_accepted_by_backend_council_service(engine_settings):
    """Smoke test against Member 3's real integration layer (read-only use)."""

    from app.core.config import Settings
    from app.schemas.debate import DebateRequest
    from app.services.council import CouncilService

    fake = FakeLLMClient()
    council = CouncilEngine(settings=engine_settings, client=fake)

    def engine_callable(decision, context="", constraints=None):
        return council.run(decision, context, constraints).to_contract_dict()

    backend_settings = Settings(_env_file=None, ai_timeout_seconds=10.0)
    service = CouncilService(
        settings=backend_settings,
        engine=engine_callable,
        repository=None,
    )
    request = DebateRequest(
        decision=_DECISION,
        context=_CONTEXT,
        constraints=_CONSTRAINTS,
    )

    response = asyncio.run(service.run(request))

    assert response.status == "completed"
    assert response.session_id.startswith("session-")
    assert response.decision == _DECISION
    assert len(response.agents) == 5
    assert {agent.role.value for agent in response.agents} == {
        "optimist",
        "critic",
        "scientist",
        "economist",
        "strategist",
    }
    assert len(response.debate) == 14
    assert response.verdict.recommendation
    assert response.verdict.next_steps
    assert response.created_at.tzinfo is not None
    assert len(fake.calls) == 15
