"""Tests for the three-stage debate orchestrator."""

from __future__ import annotations

import threading
import time

import pytest

from app.ai_engine.agents import (
    OptimistAgent,
    StrategistAgent,
    build_agents,
)
from app.ai_engine.debate import DebateOrchestrator
from app.ai_engine.errors import (
    EngineConfigurationError,
    ResponseValidationError,
)
from app.ai_engine.llm.prompts import build_decision_brief
from app.ai_engine.models import (
    AgentOpinion,
    ChallengeReply,
    DebateKind,
    RebuttalReply,
)
from app.ai_engine.tests.fakes import (
    FakeCall,
    FakeLLMClient,
    CHALLENGE_TARGETS,
    AGENT_NAMES,
    default_handler,
    identify_agent,
)

BRIEF = build_decision_brief(
    "Should I launch a startup with ₹50,000?",
    "I am a college student.",
    ["Limited budget", "No team yet"],
)


def _orchestrator(
    client: FakeLLMClient, *, max_concurrency: int = 5
) -> DebateOrchestrator:
    return DebateOrchestrator(
        agents=build_agents(),
        client=client,
        temperature=0.4,
        max_concurrency=max_concurrency,
    )


def test_full_debate_runs_openings_challenges_and_rebuttals_in_order(fake_llm):
    outcome = _orchestrator(fake_llm).run(BRIEF)

    names = [
        "The Optimist",
        "The Critic",
        "The Scientist",
        "The Economist",
        "The Strategist",
    ]
    assert [analysis.name for analysis in outcome.analyses] == names

    # Round 1: one opening per agent derived from independent analysis.
    assert len(outcome.turns) == 14
    openings = outcome.turns[:5]
    assert [turn.kind for turn in openings] == [DebateKind.opening] * 5
    assert [turn.round for turn in openings] == [1] * 5
    assert [turn.speaker for turn in openings] == names
    assert [turn.target for turn in openings] == [None] * 5
    assert [turn.message for turn in openings] == [
        analysis.argument for analysis in outcome.analyses
    ]

    # Round 2: each agent challenges exactly one different agent.
    challenges = outcome.turns[5:10]
    assert [turn.kind for turn in challenges] == [DebateKind.challenge] * 5
    assert [turn.round for turn in challenges] == [2] * 5
    assert [turn.speaker for turn in challenges] == names
    assert [turn.target for turn in challenges] == [
        CHALLENGE_TARGETS[name] for name in names
    ]
    assert all(turn.target != turn.speaker for turn in challenges)

    # Round 3: only challenged agents rebut, in canonical order, targeting the
    # first (canonical) challenger.
    rebuttals = outcome.turns[10:]
    assert [turn.kind for turn in rebuttals] == [DebateKind.rebuttal] * 4
    assert [turn.round for turn in rebuttals] == [3] * 4
    assert [turn.speaker for turn in rebuttals] == [
        "The Optimist",
        "The Critic",
        "The Economist",
        "The Strategist",
    ]
    assert [turn.target for turn in rebuttals] == [
        "The Critic",
        "The Optimist",
        "The Strategist",
        "The Economist",
    ]

    # LLM call accounting and temperatures.
    assert len(fake_llm.calls_for_schema(AgentOpinion)) == 5
    assert len(fake_llm.calls_for_schema(ChallengeReply)) == 5
    assert len(fake_llm.calls_for_schema(RebuttalReply)) == 4
    assert len(fake_llm.calls) == 14
    assert {call.temperature for call in fake_llm.calls} == {0.4}


def test_independent_analysis_calls_run_in_parallel():
    barrier = threading.Barrier(5, timeout=5.0)
    arrived = 0
    lock = threading.Lock()

    def handler(call: FakeCall):
        nonlocal arrived
        if call.schema is AgentOpinion:
            with lock:
                arrived += 1
            barrier.wait()  # Only passes if all five calls run concurrently.
        return default_handler(call)

    client = FakeLLMClient(handler)
    outcome = _orchestrator(client, max_concurrency=5).run(BRIEF)

    assert arrived == 5
    assert len(outcome.analyses) == 5
    assert barrier.broken is False


def test_max_concurrency_one_serialises_calls():
    active = 0
    peak = 0
    lock = threading.Lock()

    def handler(call: FakeCall):
        nonlocal active, peak
        with lock:
            active += 1
            peak = max(peak, active)
        try:
            time.sleep(0.003)
            return default_handler(call)
        finally:
            with lock:
                active -= 1

    client = FakeLLMClient(handler)
    outcome = _orchestrator(client, max_concurrency=1).run(BRIEF)

    assert peak == 1
    assert len(outcome.analyses) == 5
    assert len(client.calls) == 14


def test_challenge_targets_accept_role_and_short_name_aliases():
    def handler(call: FakeCall):
        reply = default_handler(call)
        if call.schema is ChallengeReply:
            reply = dict(reply)
            reply["target"] = reply["target"].removeprefix("The ").casefold()
        return reply

    client = FakeLLMClient(handler)
    outcome = _orchestrator(client).run(BRIEF)

    challenges = [
        turn for turn in outcome.turns if turn.kind is DebateKind.challenge
    ]
    assert [turn.target for turn in challenges] == [
        CHALLENGE_TARGETS[name] for name in AGENT_NAMES
    ]
    assert all(turn.target in AGENT_NAMES for turn in challenges)


def test_self_target_in_challenge_is_repaired():
    lock = threading.Lock()
    attempts = {"The Critic": 0}

    def handler(call: FakeCall):
        if call.schema is ChallengeReply:
            speaker = identify_agent(call.system_instruction)
            if speaker == "The Critic":
                with lock:
                    attempts[speaker] += 1
                    count = attempts[speaker]
                if count == 1:
                    return {
                        "target": "The Critic",
                        "message": "Challenging myself should be corrected.",
                    }
        return default_handler(call)

    client = FakeLLMClient(handler)
    outcome = _orchestrator(client).run(BRIEF)

    critic_calls = client.calls_for_agent(ChallengeReply, "The Critic")
    assert len(critic_calls) == 2
    assert "CORRECTION REQUIRED" in critic_calls[1].prompt
    critic_challenge = next(
        turn
        for turn in outcome.turns
        if turn.kind is DebateKind.challenge and turn.speaker == "The Critic"
    )
    assert critic_challenge.target == "The Optimist"


def test_unknown_challenge_target_is_repaired_then_fails_validation():
    lock = threading.Lock()
    attempts = {"The Scientist": 0}

    def handler(call: FakeCall):
        if call.schema is ChallengeReply:
            speaker = identify_agent(call.system_instruction)
            if speaker == "The Scientist":
                with lock:
                    attempts[speaker] += 1
                return {
                    "target": "The Astrologer",
                    "message": "An invalid target must not reach the transcript.",
                }
        return default_handler(call)

    client = FakeLLMClient(handler)

    with pytest.raises(ResponseValidationError):
        _orchestrator(client).run(BRIEF)

    scientist_calls = client.calls_for_agent(ChallengeReply, "The Scientist")
    assert len(scientist_calls) == 2


def test_rebuttal_addresses_every_incoming_challenge(fake_llm):
    outcome = _orchestrator(fake_llm).run(BRIEF)

    optimist_rebuttal_calls = fake_llm.calls_for_agent(
        RebuttalReply, "The Optimist"
    )
    assert len(optimist_rebuttal_calls) == 1
    prompt = optimist_rebuttal_calls[0].prompt
    assert "CHALLENGES DIRECTED AT YOU:" in prompt
    assert "- The Critic:" in prompt
    assert "- The Scientist:" in prompt
    assert "The Critic challenges The Optimist" in prompt
    assert "The Scientist challenges The Optimist" in prompt

    optimist_turn = next(
        turn
        for turn in outcome.turns
        if turn.kind is DebateKind.rebuttal and turn.speaker == "The Optimist"
    )
    assert optimist_turn.target == "The Critic"
    assert "The Optimist responds" in optimist_turn.message


def test_orchestrator_validates_agent_configuration():
    client = FakeLLMClient()
    with pytest.raises(EngineConfigurationError):
        DebateOrchestrator(
            agents=[],
            client=client,
            temperature=0.5,
            max_concurrency=2,
        )
    with pytest.raises(EngineConfigurationError):
        DebateOrchestrator(
            agents=[OptimistAgent()],
            client=client,
            temperature=0.5,
            max_concurrency=2,
        )
    with pytest.raises(EngineConfigurationError):
        DebateOrchestrator(
            agents=[OptimistAgent(), OptimistAgent()],
            client=client,
            temperature=0.5,
            max_concurrency=2,
        )
    with pytest.raises(EngineConfigurationError):
        DebateOrchestrator(
            agents=[OptimistAgent(), StrategistAgent()],
            client=client,
            temperature=0.5,
            max_concurrency=0,
        )


def test_orchestrator_runs_all_stages_with_configured_worker_pool():
    client = FakeLLMClient(default_handler)
    outcome = _orchestrator(client, max_concurrency=2).run(BRIEF)

    assert len(outcome.analyses) == 5
    assert len(outcome.turns) == 14
    assert len(client.calls) == 14
