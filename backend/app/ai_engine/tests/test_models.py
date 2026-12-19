"""Validation tests for internal engine models."""

from __future__ import annotations

import pytest
from pydantic import ValidationError

from app.ai_engine.models import (
    AgentAnalysis,
    AgentOpinion,
    AgentRole,
    CouncilResult,
    DebateKind,
    DebateTurn,
    Stance,
    Verdict,
)


def _verdict(**overrides):
    data = {
        "recommendation": "Run a small pilot.",
        "confidence": 0.68,
        "summary": "The upside is real but evidence is thin.",
        "key_reasons": ["Cheap to test", "Budget is limited"],
        "dissent": "The Optimist would commit sooner.",
        "next_steps": ["Define a metric", "Set a review date"],
    }
    data.update(overrides)
    return data


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        (0.82, 0.82),
        (0, 0.0),
        (1, 1.0),
        (82, 0.82),
        ("0.65", 0.65),
        ("85", 0.85),
        ("100", 1.0),
    ],
)
def test_confidence_accepts_fractions_percentages_and_numeric_strings(raw, expected):
    opinion = AgentOpinion(
        stance=Stance.support,
        argument="A clear argument.",
        confidence=raw,
        key_points=["Point"],
    )

    assert opinion.confidence == pytest.approx(expected)


@pytest.mark.parametrize(
    "raw",
    [True, False, "high", "", "abc", -0.01, 101, 100.1, float("nan"), float("inf"), None],
)
def test_confidence_rejects_invalid_values(raw):
    with pytest.raises(ValidationError):
        AgentOpinion(
            stance=Stance.support,
            argument="A clear argument.",
            confidence=raw,
            key_points=["Point"],
        )


def test_key_points_are_trimmed_deduplicated_and_bounded():
    opinion = AgentOpinion(
        stance=Stance.support,
        argument="  A clear argument.  ",
        confidence=0.7,
        key_points=["  First  ", "First", "Second", "   "],
    )

    assert opinion.argument == "A clear argument."
    assert opinion.key_points == ["First", "Second"]


@pytest.mark.parametrize(
    "points",
    [[], "not a list", ["valid", 3], ["p1", "p2", "p3", "p4", "p5", "p6", "p7"]],
)
def test_key_points_validation_rejects_bad_shapes(points):
    with pytest.raises(ValidationError):
        AgentOpinion(
            stance=Stance.support,
            argument="A clear argument.",
            confidence=0.7,
            key_points=points,
        )


def test_agent_opinion_ignores_unknown_extra_fields_but_strips_blank_argument():
    opinion = AgentOpinion(
        stance="mixed",
        argument="Valid argument.",
        confidence=0.5,
        key_points=["One"],
        extra_field="ignored",
    )
    assert opinion.stance is Stance.mixed

    with pytest.raises(ValidationError):
        AgentOpinion(
            stance="mixed",
            argument="   ",
            confidence=0.5,
            key_points=["One"],
        )


def test_agent_analysis_requires_known_role_and_name():
    analysis = AgentAnalysis(
        name="The Scientist",
        role="scientist",
        stance="neutral",
        argument="Test the assumption.",
        confidence=0.7,
        key_points=["Measure it"],
    )
    assert analysis.role is AgentRole.scientist

    with pytest.raises(ValidationError):
        AgentAnalysis(
            name="The Astrologer",
            role="astrologer",
            stance="neutral",
            argument="Stars say yes.",
            confidence=0.7,
            key_points=["Stars"],
        )


def test_verdict_validates_fields_and_normalises_dissent():
    verdict = Verdict(**_verdict(confidence=68, dissent=" None "))
    assert verdict.confidence == pytest.approx(0.68)
    assert verdict.dissent is None

    for bad in (
        _verdict(recommendation="  "),
        _verdict(summary=""),
        _verdict(key_reasons=[]),
        _verdict(next_steps=[]),
        _verdict(dissent=123),
        _verdict(confidence="high"),
    ):
        with pytest.raises(ValidationError):
            Verdict(**bad)


def test_debate_turn_validates_round_and_enum():
    turn = DebateTurn(
        round="2",
        speaker="The Critic",
        target="The Optimist",
        message="That assumes demand exists.",
        kind="challenge",
    )
    assert turn.round == 2
    assert turn.kind is DebateKind.challenge

    with pytest.raises(ValidationError):
        DebateTurn(
            round=-1,
            speaker="The Critic",
            message="No.",
            kind="challenge",
        )
    with pytest.raises(ValidationError):
        DebateTurn(
            round=1,
            speaker="The Critic",
            message="No.",
            kind="not-a-kind",
        )
    with pytest.raises(ValidationError):
        DebateTurn(
            round=1,
            speaker="The Critic",
            target="   ",
            message="No.",
            kind="challenge",
        )


def test_council_result_requires_agents_and_forbids_extra_fields():
    verdict = Verdict(**_verdict())
    agent = AgentAnalysis(
        name="The Optimist",
        role="optimist",
        stance="support",
        argument="Worth testing.",
        confidence=0.8,
        key_points=["Cheap test"],
    )

    result = CouncilResult(agents=[agent], verdict=verdict)
    payload = result.to_contract_dict()
    assert set(payload) == {"agents", "debate", "verdict"}
    assert payload["agents"][0]["role"] == "optimist"
    assert payload["agents"][0]["stance"] == "support"

    with pytest.raises(ValidationError):
        CouncilResult(agents=[], verdict=verdict)
    with pytest.raises(ValidationError):
        CouncilResult(agents=[agent], verdict=verdict, session_id="session-x")
