"""Tests for final verdict synthesis."""

from __future__ import annotations

import pytest

from app.ai_engine.errors import (
    LLMError,
    LLMResponseError,
    LLMTimeoutError,
    ResponseValidationError,
)
from app.ai_engine.llm.prompts import build_decision_brief
from app.ai_engine.models import (
    AgentAnalysis,
    DebateKind,
    DebateTurn,
    Verdict,
)
from app.ai_engine.tests.fakes import FakeCall, FakeLLMClient, default_handler
from app.ai_engine.verdict import VerdictSynthesizer

BRIEF = build_decision_brief(
    "Should I launch a startup with ₹50,000?",
    "I am a college student.",
    ["Limited budget"],
)

ANALYSES = [
    AgentAnalysis(
        name="The Optimist",
        role="optimist",
        stance="support",
        argument="The upside is worth a small reversible test.",
        confidence=0.78,
        key_points=["Reversible first step"],
    ),
    AgentAnalysis(
        name="The Critic",
        role="critic",
        stance="oppose",
        argument="Demand is unproven and the downside is unpriced.",
        confidence=0.72,
        key_points=["Demand is unproven"],
    ),
]

TURNS = [
    DebateTurn(
        round=1,
        speaker="The Optimist",
        target=None,
        message="The upside is worth a small reversible test.",
        kind=DebateKind.opening,
    ),
    DebateTurn(
        round=2,
        speaker="The Critic",
        target="The Optimist",
        message="You assume customers will pay without evidence.",
        kind=DebateKind.challenge,
    ),
]


def test_synthesizer_sends_full_context_and_returns_validated_verdict(fake_llm):
    verdict = VerdictSynthesizer(client=fake_llm, temperature=0.2).synthesize(
        brief=BRIEF,
        analyses=ANALYSES,
        turns=TURNS,
    )

    assert isinstance(verdict, Verdict)
    assert verdict.recommendation.startswith("Run a small, reversible pilot")
    assert verdict.confidence == pytest.approx(0.68)
    assert verdict.key_reasons
    assert verdict.next_steps
    assert verdict.dissent

    assert len(fake_llm.calls) == 1
    call = fake_llm.calls[0]
    assert call.schema is Verdict
    assert call.temperature == 0.2
    assert "Council Synthesizer" in call.system_instruction
    assert "Never invent" in call.system_instruction
    for expected in (
        "DECISION:",
        "Should I launch a startup with ₹50,000?",
        "CONTEXT:",
        "I am a college student.",
        "CONSTRAINTS:",
        "- Limited budget",
        "INDEPENDENT AGENT ANALYSES:",
        "The Optimist",
        "The Critic",
        "The upside is worth a small reversible test.",
        "DEBATE TRANSCRIPT:",
        "Demand is unproven and the downside is unpriced.",
        "[Round 2 | challenge] The Critic -> The Optimist:",
        "You assume customers will pay without evidence.",
        "OUTPUT FORMAT:",
    ):
        assert expected in call.prompt


def test_verdict_normalises_percentage_confidence_and_null_dissent():
    def handler(call: FakeCall):
        payload = default_handler(call)
        payload = dict(payload)
        payload["confidence"] = 68
        payload["dissent"] = " None "
        payload["key_reasons"] = ["  First reason  ", "First reason", "Second reason"]
        return payload

    client = FakeLLMClient(handler)
    verdict = VerdictSynthesizer(client=client, temperature=0.2).synthesize(
        brief=BRIEF,
        analyses=ANALYSES,
        turns=TURNS,
    )

    assert verdict.confidence == pytest.approx(0.68)
    assert verdict.dissent is None
    assert verdict.key_reasons == ["First reason", "Second reason"]


def test_invalid_verdict_is_repaired_once_with_correction_prompt():
    attempts = {"count": 0}

    def handler(call: FakeCall):
        attempts["count"] += 1
        payload = dict(default_handler(call))
        if attempts["count"] == 1:
            payload["recommendation"] = "   "
            payload["key_reasons"] = []
        return payload

    client = FakeLLMClient(handler)
    verdict = VerdictSynthesizer(client=client, temperature=0.2).synthesize(
        brief=BRIEF,
        analyses=ANALYSES,
        turns=TURNS,
    )

    assert attempts["count"] == 2
    assert verdict.recommendation.startswith("Run a small")
    second = client.calls[1]
    assert "CORRECTION REQUIRED" in second.prompt
    assert "recommendation" in second.prompt
    assert "key_reasons" in second.prompt


def test_unparseable_verdict_response_is_repaired_once():
    attempts = {"count": 0}

    def handler(call: FakeCall):
        attempts["count"] += 1
        if attempts["count"] == 1:
            raise LLMResponseError("invalid JSON")
        return default_handler(call)

    client = FakeLLMClient(handler)
    verdict = VerdictSynthesizer(client=client, temperature=0.2).synthesize(
        brief=BRIEF,
        analyses=ANALYSES,
        turns=TURNS,
    )

    assert attempts["count"] == 2
    assert verdict.recommendation
    assert "CORRECTION REQUIRED" in client.calls[1].prompt


def test_verdict_that_stays_invalid_raises_after_two_attempts():
    def handler(call: FakeCall):
        payload = dict(default_handler(call))
        payload["recommendation"] = ""
        payload["next_steps"] = []
        return payload

    client = FakeLLMClient(handler)

    with pytest.raises(ResponseValidationError):
        VerdictSynthesizer(client=client, temperature=0.2).synthesize(
            brief=BRIEF,
            analyses=ANALYSES,
            turns=TURNS,
        )

    assert len(client.calls) == 2


@pytest.mark.parametrize(
    "error",
    [LLMError("provider failed"), LLMTimeoutError("timed out")],
)
def test_transport_errors_propagate_without_validation_retry(error):
    calls = {"count": 0}

    def handler(call: FakeCall):
        calls["count"] += 1
        raise error

    client = FakeLLMClient(handler)

    with pytest.raises(type(error)):
        VerdictSynthesizer(client=client, temperature=0.2).synthesize(
            brief=BRIEF,
            analyses=ANALYSES,
            turns=TURNS,
        )

    assert calls["count"] == 1
