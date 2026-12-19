"""Three-stage debate orchestrator.

Stages:
1. Independent analysis (parallel, no cross-visibility) -> ``opening`` turns.
2. Every agent challenges one other agent -> ``challenge`` turns.
3. Every challenged agent responds to its challenges -> ``rebuttal`` turns.
"""

from __future__ import annotations

import logging
from collections.abc import Callable, Sequence
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from typing import Any

from ..agents.base import (
    ROUND_OPENING,
    BaseAgent,
    resolve_agent_reference,
)
from ..errors import EngineConfigurationError
from ..llm.client import LLMClient
from ..models import AgentAnalysis, DebateKind, DebateTurn

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class DebateOutcome:
    """Validated preliminary analyses and the full debate transcript."""

    analyses: list[AgentAnalysis]
    turns: list[DebateTurn]


class DebateOrchestrator:
    """Runs independent analysis, challenges and rebuttals for a council."""

    def __init__(
        self,
        *,
        agents: Sequence[BaseAgent],
        client: LLMClient,
        temperature: float,
        max_concurrency: int,
    ) -> None:
        if not agents:
            raise EngineConfigurationError(
                "The council requires at least one agent."
            )
        names = [agent.name for agent in agents]
        if len(set(names)) != len(names):
            raise EngineConfigurationError(
                "Council agent names must be unique."
            )
        if len(agents) < 2:
            raise EngineConfigurationError(
                "The debate requires at least two council agents."
            )
        if max_concurrency < 1:
            raise EngineConfigurationError(
                "max_concurrency must be at least 1."
            )

        self._agents = list(agents)
        self._client = client
        self._temperature = temperature
        self._max_concurrency = max_concurrency

    def run(self, brief: str) -> DebateOutcome:
        """Execute all three debate stages and return the ordered transcript."""

        max_workers = max(1, min(self._max_concurrency, len(self._agents)))
        with ThreadPoolExecutor(
            max_workers=max_workers, thread_name_prefix="council"
        ) as executor:

            def run_parallel(
                tasks: Sequence[Callable[[], Any]],
            ) -> list[Any]:
                futures = [executor.submit(task) for task in tasks]
                try:
                    return [future.result() for future in futures]
                except BaseException:
                    for future in futures:
                        future.cancel()
                    raise

            return self._execute_stages(brief, run_parallel)

    # -- pipeline ----------------------------------------------------------
    def _execute_stages(
        self,
        brief: str,
        run_tasks: Callable[[Sequence[Callable[[], Any]]], list[Any]],
    ) -> DebateOutcome:
        # Stage 1: independent analyses (none of these calls see each other).
        logger.debug(
            "Starting independent analysis for %d agents (max_workers=%d)",
            len(self._agents),
            min(self._max_concurrency, len(self._agents)),
        )
        analyses_raw = run_tasks(
            [
                (lambda agent=agent: self._analyze(agent, brief))
                for agent in self._agents
            ]
        )
        analyses: list[AgentAnalysis] = list(analyses_raw)

        openings = [
            DebateTurn(
                round=ROUND_OPENING,
                speaker=agent.name,
                target=None,
                message=analysis.argument,
                kind=DebateKind.opening,
            )
            for agent, analysis in zip(self._agents, analyses)
        ]

        # Stage 2: each agent challenges one other agent using all openings.
        logger.debug("Starting challenge stage for %d agents", len(self._agents))
        challenges_raw = run_tasks(
            [
                (
                    lambda agent=agent: agent.challenge(
                        client=self._client,
                        brief=brief,
                        analyses=analyses,
                        all_agents=self._agents,
                        temperature=self._temperature,
                    )
                )
                for agent in self._agents
            ]
        )
        challenges: list[DebateTurn] = list(challenges_raw)
        for turn in challenges:
            self._validate_turn(turn, expected_kind=DebateKind.challenge)

        challenges_by_target: dict[str, list[DebateTurn]] = {}
        for turn in challenges:
            assert turn.target is not None  # validated above
            challenges_by_target.setdefault(turn.target, []).append(turn)

        # Stage 3: only agents that were challenged rebut; keep canonical order.
        contested_agents = [
            agent for agent in self._agents if agent.name in challenges_by_target
        ]
        logger.debug(
            "Starting rebuttal stage for %d challenged agents",
            len(contested_agents),
        )
        rebuttals_raw = run_tasks(
            [
                (
                    lambda agent=agent: agent.rebuttal(
                        client=self._client,
                        brief=brief,
                        analyses=analyses,
                        incoming_challenges=challenges_by_target[agent.name],
                        temperature=self._temperature,
                    )
                )
                for agent in contested_agents
            ]
        )
        rebuttals: list[DebateTurn] = list(rebuttals_raw)
        for turn in rebuttals:
            self._validate_turn(turn, expected_kind=DebateKind.rebuttal)

        turns = openings + challenges + rebuttals
        self._validate_transcript(turns)
        return DebateOutcome(analyses=analyses, turns=turns)

    def _analyze(self, agent: BaseAgent, brief: str) -> AgentAnalysis:
        return agent.analyze(
            client=self._client,
            brief=brief,
            temperature=self._temperature,
        )

    # -- defence-in-depth validation --------------------------------------
    def _validate_turn(self, turn: DebateTurn, *, expected_kind: DebateKind) -> None:
        if turn.kind is not expected_kind:
            raise ValueError(
                f"Unexpected debate turn kind {turn.kind.value!r}; "
                f"expected {expected_kind.value!r}."
            )
        if not any(agent.name == turn.speaker for agent in self._agents):
            raise ValueError(f"Unknown debate speaker {turn.speaker!r}.")
        if expected_kind is DebateKind.challenge:
            if not turn.target:
                raise ValueError("Challenge turn is missing a target.")
            if turn.target == turn.speaker:
                raise ValueError("An agent cannot challenge itself.")
            if not any(agent.name == turn.target for agent in self._agents):
                raise ValueError(f"Unknown challenge target {turn.target!r}.")

    def _validate_transcript(self, turns: Sequence[DebateTurn]) -> None:
        speaker_names = {agent.name for agent in self._agents}
        for turn in turns:
            if turn.speaker not in speaker_names:
                raise ValueError(f"Unknown transcript speaker {turn.speaker!r}.")
            if turn.target is not None:
                resolved = resolve_agent_reference(turn.target, self._agents)
                if resolved is None or resolved.name == turn.speaker:
                    raise ValueError(
                        f"Invalid transcript target {turn.target!r} for {turn.speaker!r}."
                    )
