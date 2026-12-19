"""Tests for the five specialised council agents."""

from __future__ import annotations

import pytest

from app.ai_engine.agents import (
    CriticAgent,
    EconomistAgent,
    OptimistAgent,
    ScientistAgent,
    StrategistAgent,
    build_agents,
)
from app.ai_engine.errors import LLMError, ResponseValidationError
from app.ai_engine.llm.prompts import build_analysis_prompt
from app.ai_engine.models import AgentOpinion, AgentRole
from app.ai_engine.tests.fakes import (
    FakeCall,
    FakeLLMClient,
    PROFILES,
    default_handler,
    identify_agent,
)

BRIEF = (
    "DECISION:\nShould I launch a startup with ₹50,000?\n\n"
    "CONTEXT:\nI am a college student.\n\n"
    "CONSTRAINTS:\n- Limited budget"
)


def test_registry_builds_five_distinct_agents_in_contract_order():
    agents = build_agents()

    assert [agent.name for agent in agents] == [
        "The Optimist",
        "The Critic",
        "The Scientist",
        "The Economist",
        "The Strategist",
    ]
    assert [agent.role for agent in agents] == [
        AgentRole.optimist,
        AgentRole.critic,
        AgentRole.scientist,
        AgentRole.economist,
        AgentRole.strategist,
    ]
    prompts = [agent.system_prompt for agent in agents]
    assert len(set(prompts)) == 5
    for agent, prompt in zip(agents, prompts):
        assert agent.name in prompt
        assert len(prompt) > 300
        assert "Never invent" in prompt or "never invent" in prompt


def test_agent_personas_have_distinct_reasoning_lenses():
    prompts = {
        agent.name: agent.system_prompt.casefold() for agent in build_agents()
    }

    assert "opportunity" in prompts["The Optimist"]
    assert "upside" in prompts["The Optimist"]
    assert "failure" in prompts["The Critic"]
    assert "assumption" in prompts["The Critic"]
    assert "evidence" in prompts["The Scientist"]
    assert "test" in prompts["The Scientist"]
    assert "opportunity cost" in prompts["The Economist"]
    assert "incentives" in prompts["The Economist"]
    assert "optionality" in prompts["The Strategist"]
    assert "sequencing" in prompts["The Strategist"]
    assert isinstance(OptimistAgent(), OptimistAgent)
    assert isinstance(CriticAgent(), CriticAgent)
    assert isinstance(ScientistAgent(), ScientistAgent)
    assert isinstance(EconomistAgent(), EconomistAgent)
    assert isinstance(StrategistAgent(), StrategistAgent)  # all classes exported


def test_each_agent_analyzes_using_its_own_persona_and_brief(fake_llm):
    agents = build_agents()
    expected_prompt = build_analysis_prompt(BRIEF)

    for agent in agents:
        result = agent.analyze(client=fake_llm, brief=BRIEF, temperature=0.3)

        assert result.name == agent.name
        assert result.role == agent.role
        assert result.argument == PROFILES[agent.name]["argument"]
        assert result.confidence == pytest.approx(PROFILES[agent.name]["confidence"])
        assert result.stance.value == PROFILES[agent.name]["stance"]
        assert result.key_points == PROFILES[agent.name]["key_points"]

    assert len(fake_llm.calls) == 5
    for call in fake_llm.calls:
        assert call.schema is AgentOpinion
        assert call.prompt == expected_prompt
        assert call.temperature == 0.3
        speaker = identify_agent(call.system_instruction)
        assert call.system_instruction == next(
            agent.system_prompt for agent in agents if agent.name == speaker
        )

    # Independent-analysis prompts contain only the brief, not other agents.
    analysis_prompt = fake_llm.calls[0].prompt
    assert "DECISION:\nShould I launch a startup" in analysis_prompt
    assert "CONTEXT:\nI am a college student." in analysis_prompt
    assert "CONSTRAINTS:\n- Limited budget" in analysis_prompt
    for name in (
        "The Optimist",
        "The Critic",
        "The Scientist",
        "The Economist",
        "The Strategist",
    ):
        assert name not in analysis_prompt


def test_invalid_agent_output_is_repaired_once_with_correction_prompt():
    attempts = {"count": 0}

    def handler(call: FakeCall):
        if call.schema is AgentOpinion:
            attempts["count"] += 1
            if attempts["count"] == 1:
                return {**PROFILES["The Optimist"], "confidence": 150}
        return default_handler(call)

    client = FakeLLMClient(handler)
    result = OptimistAgent().analyze(client=client, brief=BRIEF)

    assert result.name == "The Optimist"
    assert result.confidence == pytest.approx(0.78)
    assert attempts["count"] == 2
    second_call = client.calls[1]
    assert "CORRECTION REQUIRED" in second_call.prompt
    assert "confidence" in second_call.prompt


def test_agent_output_that_stays_invalid_raises_validation_error():
    def always_invalid(call: FakeCall):
        return {
            "stance": "definitely",
            "argument": "Missing valid fields.",
            "confidence": "very high",
            "key_points": [],
        }

    client = FakeLLMClient(always_invalid)

    with pytest.raises(ResponseValidationError) as exc_info:
        OptimistAgent().analyze(client=client, brief=BRIEF)

    assert len(client.calls) == 2
    assert "AgentOpinion" in str(exc_info.value)


def test_provider_error_propagates_without_validation_retry():
    def fail(call: FakeCall):
        raise LLMError("provider unavailable")

    client = FakeLLMClient(fail)

    with pytest.raises(LLMError, match="provider unavailable"):
        OptimistAgent().analyze(client=client, brief=BRIEF)

    assert len(client.calls) == 1
