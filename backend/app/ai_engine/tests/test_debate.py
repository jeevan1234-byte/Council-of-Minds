"""Tests for the three-stage debate orchestrator."""

from __future__ import annotations

import threading
import time

import pytest

from app.ai_engine.agents import (
    CriticAgent,
    EconomistAgent,
    OptimistAgent,
    ScientistAgent,
    StrategistAgent,
    build_agents,
)
from app.ai_engine.debate import DebateOrchestrator
from app.ai_engine.errors import (
    EngineConfigurationError,
    EngineInputError,
    ResponseValidationError,
)
from app.ai_engine.llm.prompts import build_challenge_prompt, build_decision_brief
from app.ai_engine.models import (
    AgentOpinion,
    ChallengeReply,
    DebateKind,
    DebateTurn,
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
    assert len(outcome.turns) == 15
    openings = outcome.turns[:5]
    assert [turn.kind for turn in openings] == [DebateKind.opening] * 5
    assert [turn.round for turn in openings] == [1] * 5
    assert [turn.speaker for turn in openings] == names
    assert [turn.target for turn in openings] == [None] * 5
    assert [turn.message for turn in openings] == [
        analysis.argument for analysis in outcome.analyses
    ]

    # Round 2: deterministic ring — each agent challenges the next agent.
    challenges = outcome.turns[5:10]
    assert [turn.kind for turn in challenges] == [DebateKind.challenge] * 5
    assert [turn.round for turn in challenges] == [2] * 5
    assert [turn.speaker for turn in challenges] == names
    assert [turn.target for turn in challenges] == [
        CHALLENGE_TARGETS[name] for name in names
    ]
    assert all(turn.target != turn.speaker for turn in challenges)

    # Round 3: every agent rebuts its incoming challenger in canonical order.
    rebuttals = outcome.turns[10:]
    assert [turn.kind for turn in rebuttals] == [DebateKind.rebuttal] * 5
    assert [turn.round for turn in rebuttals] == [3] * 5
    assert [turn.speaker for turn in rebuttals] == names
    assert [turn.target for turn in rebuttals] == [
        "The Strategist",
        "The Optimist",
        "The Critic",
        "The Scientist",
        "The Economist",
    ]

    # LLM call accounting and temperatures.
    assert len(fake_llm.calls_for_schema(AgentOpinion)) == 5
    assert len(fake_llm.calls_for_schema(ChallengeReply)) == 5
    assert len(fake_llm.calls_for_schema(RebuttalReply)) == 5
    assert len(fake_llm.calls) == 15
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
    assert len(client.calls) == 15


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
    assert critic_challenge.target == "The Scientist"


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
    agents = build_agents()
    analyses = [
        agent.analyze(client=fake_llm, brief=BRIEF, temperature=0.4)
        for agent in agents
    ]
    incoming = [
        DebateTurn(
            round=2,
            speaker="The Critic",
            target="The Optimist",
            message="The Critic challenges The Optimist on unproven demand.",
            kind=DebateKind.challenge,
        ),
        DebateTurn(
            round=2,
            speaker="The Scientist",
            target="The Optimist",
            message="The Scientist challenges The Optimist on missing metrics.",
            kind=DebateKind.challenge,
        ),
    ]
    optimist_turn = OptimistAgent().rebuttal(
        client=fake_llm,
        brief=BRIEF,
        analyses=analyses,
        incoming_challenges=incoming,
        temperature=0.4,
    )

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
    assert len(outcome.turns) == 15
    assert len(client.calls) == 15


def test_all_five_agents_participate_fully_in_ring_debate(fake_llm):
    outcome = _orchestrator(fake_llm).run(BRIEF)

    openings = [t for t in outcome.turns if t.kind is DebateKind.opening]
    challenges = [t for t in outcome.turns if t.kind is DebateKind.challenge]
    rebuttals = [t for t in outcome.turns if t.kind is DebateKind.rebuttal]

    challenger_by_target = {turn.target: turn.speaker for turn in challenges}
    for name in AGENT_NAMES:
        assert [t.speaker for t in openings].count(name) == 1
        assert [t.speaker for t in challenges].count(name) == 1
        assert [t.target for t in challenges].count(name) == 1
        agent_rebuttals = [t for t in rebuttals if t.speaker == name]
        assert len(agent_rebuttals) == 1
        assert agent_rebuttals[0].target == challenger_by_target[name]


def test_assigned_target_mismatch_is_repaired_once_and_persistent_mismatch_fails():
    lock = threading.Lock()
    attempts = {"The Optimist": 0}

    def repair_handler(call: FakeCall):
        if call.schema is ChallengeReply:
            speaker = identify_agent(call.system_instruction)
            if speaker == "The Optimist":
                with lock:
                    attempts[speaker] += 1
                    count = attempts[speaker]
                if count == 1:
                    return {
                        "target": "The Economist",  # valid member, wrong assigned target
                        "message": "Targeting a different agent than assigned.",
                    }
        return default_handler(call)

    repair_client = FakeLLMClient(repair_handler)
    outcome = _orchestrator(repair_client).run(BRIEF)

    optimist_calls = repair_client.calls_for_agent(ChallengeReply, "The Optimist")
    assert len(optimist_calls) == 2
    assert "CORRECTION REQUIRED" in optimist_calls[1].prompt
    assert "The Critic" in optimist_calls[1].prompt
    optimist_challenge = next(
        turn
        for turn in outcome.turns
        if turn.kind is DebateKind.challenge and turn.speaker == "The Optimist"
    )
    assert optimist_challenge.target == "The Critic"

    def always_wrong_handler(call: FakeCall):
        if call.schema is ChallengeReply:
            speaker = identify_agent(call.system_instruction)
            if speaker == "The Optimist":
                return {
                    "target": "The Economist",
                    "message": "Refusing assigned target.",
                }
        return default_handler(call)

    fail_client = FakeLLMClient(always_wrong_handler)
    with pytest.raises(ResponseValidationError):
        _orchestrator(fail_client).run(BRIEF)
    assert len(fail_client.calls_for_agent(ChallengeReply, "The Optimist")) == 2


def test_invalid_assigned_target_raises_input_error(fake_llm):
    agents = build_agents()
    analyses = [
        agent.analyze(client=fake_llm, brief=BRIEF, temperature=0.4)
        for agent in agents
    ]
    optimist = agents[0]
    subset = [optimist, CriticAgent()]
    outsider = StrategistAgent()

    with pytest.raises(EngineInputError, match="itself"):
        optimist.challenge(
            client=fake_llm,
            brief=BRIEF,
            analyses=analyses,
            all_agents=subset,
            assigned_target=optimist,
        )

    with pytest.raises(EngineInputError, match="not in the council"):
        optimist.challenge(
            client=fake_llm,
            brief=BRIEF,
            analyses=analyses,
            all_agents=subset,
            assigned_target=outsider,
        )


def test_challenge_prompt_uses_direct_wording_for_single_assigned_target(fake_llm):
    agents = build_agents()
    analyses = [
        agent.analyze(client=fake_llm, brief=BRIEF, temperature=0.4)
        for agent in agents
    ]

    prompt = build_challenge_prompt(
        "The Optimist",
        BRIEF,
        analyses,
        ["The Critic"],
    )

    assert "Write a focused challenge directly to The Critic's argument" in prompt
    assert "You must target your assigned council member: The Critic" in prompt
    assert "Choose the ONE council member" not in prompt
    assert "Allowed targets:" not in prompt


def test_challenge_without_assigned_target_remains_backward_compatible():
    agents = build_agents()
    fake = FakeLLMClient()
    analyses = [
        agent.analyze(client=fake, brief=BRIEF, temperature=0.4)
        for agent in agents
    ]

    def free_target_handler(call: FakeCall):
        if call.schema is ChallengeReply:
            return {
                "target": "The Economist",
                "message": "The Optimist freely challenges The Economist.",
            }
        return default_handler(call)

    free_client = FakeLLMClient(free_target_handler)
    turn = agents[0].challenge(
        client=free_client,
        brief=BRIEF,
        analyses=analyses,
        all_agents=agents,
    )

    assert turn.speaker == "The Optimist"
    assert turn.target == "The Economist"
    prompt = free_client.calls[0].prompt
    assert "Choose the ONE council member" in prompt
    for other in AGENT_NAMES[1:]:
        assert f"- {other}" in prompt


@pytest.mark.parametrize(
    "agents",
    [
        [OptimistAgent(), CriticAgent()],
        [OptimistAgent(), CriticAgent(), ScientistAgent()],
    ],
)
def test_ring_assignment_covers_all_agents_for_smaller_councils(agents):
    names = [agent.name for agent in agents]
    expected_ring = {
        names[index]: names[(index + 1) % len(names)]
        for index in range(len(names))
    }

    def ring_handler(call: FakeCall):
        if call.schema is ChallengeReply:
            speaker = identify_agent(call.system_instruction)
            target = expected_ring[speaker]
            return {
                "target": target,
                "message": f"{speaker} challenges {target}.",
            }
        return default_handler(call)

    client = FakeLLMClient(ring_handler)
    outcome = DebateOrchestrator(
        agents=agents,
        client=client,
        temperature=0.4,
        max_concurrency=len(agents),
    ).run(BRIEF)

    count = len(agents)
    assert len(outcome.turns) == count * 3
    challenges = [t for t in outcome.turns if t.kind is DebateKind.challenge]
    rebuttals = [t for t in outcome.turns if t.kind is DebateKind.rebuttal]
    assert {t.speaker: t.target for t in challenges} == expected_ring
    assert [t.speaker for t in rebuttals] == names
    expected_challengers = {target: speaker for speaker, target in expected_ring.items()}
    assert {t.speaker: t.target for t in rebuttals} == expected_challengers
