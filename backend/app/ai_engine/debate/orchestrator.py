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

        # Stage 2: deterministic ring assignment so every agent gives and
        # receives exactly one challenge using all independent openings.
        count = len(self._agents)
        challenge_pairs = [
            (agent, self._agents[(index + 1) % count])
            for index, agent in enumerate(self._agents)
        ]
        logger.debug("Starting challenge stage for %d agents", count)
        challenges_raw = run_tasks(
            [
                (
                    lambda agent=agent, target=target: agent.challenge(
                        client=self._client,
                        brief=brief,
                        analyses=analyses,
                        all_agents=self._agents,
                        assigned_target=target,
                        temperature=self._temperature,
                    )
                )
                for agent, target in challenge_pairs
            ]
        )
        challenges: list[DebateTurn] = list(challenges_raw)
        for (agent, expected_target), turn in zip(challenge_pairs, challenges):
            self._validate_turn(turn, expected_kind=DebateKind.challenge)
            if turn.speaker != agent.name or turn.target != expected_target.name:
                raise ValueError(
                    f"Challenge turn mismatch for {agent.name!r}: expected target "
                    f"{expected_target.name!r}, got {turn.speaker!r} -> {turn.target!r}."
                )

        challenges_by_target: dict[str, list[DebateTurn]] = {}
        for turn in challenges:
            assert turn.target is not None  # validated above
            challenges_by_target.setdefault(turn.target, []).append(turn)

        missing_targets = [
            agent.name
            for agent in self._agents
            if len(challenges_by_target.get(agent.name, ())) != 1
        ]
        if missing_targets:
            raise ValueError(
                "Every council agent must receive exactly one challenge; "
                f"invalid coverage for: {', '.join(missing_targets)}."
            )

        # Stage 3: every agent rebuts its incoming challenge in canonical order.
        logger.debug(
            "Starting rebuttal stage for %d challenged agents",
            len(self._agents),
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
                for agent in self._agents
            ]
        )
        rebuttals: list[DebateTurn] = list(rebuttals_raw)
        for turn in rebuttals:
            self._validate_turn(turn, expected_kind=DebateKind.rebuttal)

        rebuttal_speakers = [turn.speaker for turn in rebuttals]
        missing_rebuttals = [
            agent.name for agent in self._agents if agent.name not in rebuttal_speakers
        ]
        if missing_rebuttals:
            raise ValueError(
                "Every council agent must produce a rebuttal; "
                f"missing for: {', '.join(missing_rebuttals)}."
            )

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
