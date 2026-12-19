"""Test-only fake LLM client and deterministic responder.

Nothing in this module is imported by the production engine. It exists so the
real orchestration, validation and repair logic can be tested offline without
API keys, network access or fabricated production fallbacks.
"""

from __future__ import annotations

import threading
from collections.abc import Callable
from dataclasses import dataclass, field
from typing import Any

from pydantic import BaseModel

from app.ai_engine.models import (
    AgentOpinion,
    ChallengeReply,
    RebuttalReply,
    Verdict,
)

AGENT_NAMES = [
    "The Optimist",
    "The Critic",
    "The Scientist",
    "The Economist",
    "The Strategist",
]

AGENT_ROLES = {
    "The Optimist": "optimist",
    "The Critic": "critic",
    "The Scientist": "scientist",
    "The Economist": "economist",
    "The Strategist": "strategist",
}

PROFILES: dict[str, dict[str, Any]] = {
    "The Optimist": {
        "stance": "support",
        "argument": (
            "The upside is worth a small reversible test, and the stated budget "
            "keeps the downside survivable."
        ),
        "confidence": 0.78,
        "key_points": ["Reversible first step", "Upside is worth testing"],
    },
    "The Critic": {
        "stance": "oppose",
        "argument": (
            "The weakest assumption is that anyone will pay; until that is "
            "tested, committing money is premature."
        ),
        "confidence": 0.72,
        "key_points": ["Demand is unproven", "Downside is not yet priced"],
    },
    "The Scientist": {
        "stance": "neutral",
        "argument": (
            "This is a hypothesis, not a finding; define one measurable outcome "
            "and run a small test before scaling."
        ),
        "confidence": 0.7,
        "key_points": ["Define a falsifiable metric", "Separate signal from noise"],
    },
    "The Economist": {
        "stance": "mixed",
        "argument": (
            "Treat the budget as runway: account for full costs, keep a reserve "
            "and cap the amount at risk."
        ),
        "confidence": 0.76,
        "key_points": ["Opportunity cost matters", "Keep a reserve"],
    },
    "The Strategist": {
        "stance": "mixed",
        "argument": (
            "Sequence commitment with evidence so the decision preserves future "
            "options instead of closing them."
        ),
        "confidence": 0.8,
        "key_points": ["Prefer reversible moves", "Sequence commitment"],
    },
}

CHALLENGE_TARGETS = {
    "The Optimist": "The Critic",
    "The Critic": "The Scientist",
    "The Scientist": "The Economist",
    "The Economist": "The Strategist",
    "The Strategist": "The Optimist",
}


@dataclass(frozen=True)
class FakeCall:
    system_instruction: str
    prompt: str
    schema: type[BaseModel]
    temperature: float | None = None


@dataclass
class FakeLLMClient:
    """Thread-safe fake implementing the ``LLMClient`` protocol."""

    handler: Callable[[FakeCall], Any] | None = None
    calls: list[FakeCall] = field(default_factory=list)
    _lock: threading.Lock = field(default_factory=threading.Lock, repr=False)

    def __post_init__(self) -> None:
        if self.handler is None:
            self.handler = default_handler

    def generate_json(
        self,
        *,
        system_instruction: str,
        prompt: str,
        schema: type[BaseModel],
        temperature: float | None = None,
    ) -> Any:
        call = FakeCall(
            system_instruction=system_instruction,
            prompt=prompt,
            schema=schema,
            temperature=temperature,
        )
        with self._lock:
            self.calls.append(call)
        assert self.handler is not None
        return self.handler(call)

    def calls_for_schema(self, schema: type[BaseModel]) -> list[FakeCall]:
        with self._lock:
            return [call for call in self.calls if call.schema is schema]

    def calls_for_agent(
        self, schema: type[BaseModel], agent_name: str
    ) -> list[FakeCall]:
        return [
            call
            for call in self.calls_for_schema(schema)
            if identify_agent(call.system_instruction) == agent_name
        ]


def identify_agent(system_instruction: str) -> str:
    """Identify the speaking agent from its persona system prompt."""

    lowered = system_instruction.casefold()
    matches = [name for name in AGENT_NAMES if name.casefold() in lowered]
    if len(matches) != 1:
        raise AssertionError(
            f"Expected exactly one agent name in system prompt, found {matches!r}"
        )
    return matches[0]


def default_handler(call: FakeCall) -> Any:
    """Deterministic valid responses for every engine request type."""

    if call.schema is AgentOpinion:
        agent = identify_agent(call.system_instruction)
        return dict(PROFILES[agent])

    if call.schema is ChallengeReply:
        agent = identify_agent(call.system_instruction)
        target = CHALLENGE_TARGETS[agent]
        return {
            "target": target,
            "message": (
                f"{agent} challenges {target}: your conclusion assumes facts "
                "that have not been established in the brief."
            ),
        }

    if call.schema is RebuttalReply:
        agent = identify_agent(call.system_instruction)
        return {
            "message": (
                f"{agent} responds to the challenges, conceding the uncertainty "
                "while defending a staged approach."
            )
        }

    if call.schema is Verdict:
        return {
            "recommendation": (
                "Run a small, reversible pilot before committing the full budget."
            ),
            "confidence": 0.68,
            "summary": (
                "The council sees a plausible upside, but the evidence is still "
                "thin and the stated constraints argue for a staged commitment."
            ),
            "key_reasons": [
                "A small test caps the downside",
                "The budget is the binding constraint",
                "No evidence yet justifies full commitment",
            ],
            "dissent": (
                "The Optimist would commit sooner, while the Critic would wait "
                "for stronger proof."
            ),
            "next_steps": [
                "Define one measurable hypothesis",
                "Cap the pilot at 20% of the budget",
                "Set a review date before spending more",
            ],
        }

    raise AssertionError(f"Unexpected response schema: {call.schema!r}")
