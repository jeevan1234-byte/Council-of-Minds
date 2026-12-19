"""Public entry points for the Council of Minds AI engine."""

from __future__ import annotations

from typing import Any

from .agents.base import BaseAgent
from .agents.registry import build_agents
from .config import EngineSettings
from .debate.orchestrator import DebateOrchestrator, DebateOutcome
from .errors import (
    AIEngineError,
    EngineConfigurationError,
    EngineInputError,
    LLMError,
    LLMResponseError,
    LLMTimeoutError,
    ResponseValidationError,
)
from .llm.client import GeminiClient, LLMClient
from .llm.prompts import build_decision_brief
from .models import CouncilResult
from .verdict.synthesizer import VerdictSynthesizer

_MAX_DECISION_LENGTH = 2000
_MIN_DECISION_LENGTH = 5
_MAX_CONTEXT_LENGTH = 5000
_MAX_CONSTRAINTS = 10
_MAX_CONSTRAINT_LENGTH = 200


def _normalise_inputs(
    decision: str,
    context: str,
    constraints: list[str] | None,
) -> tuple[str, str, list[str]]:
    """Validate and clean inputs without mutating caller-owned objects.

    Mirrors the shared API contract thresholds so direct engine callers get the
    same guarantees as requests arriving through the backend.
    """

    if not isinstance(decision, str):
        raise EngineInputError("decision must be a string.")
    cleaned_decision = decision.strip()
    if not (_MIN_DECISION_LENGTH <= len(cleaned_decision) <= _MAX_DECISION_LENGTH):
        raise EngineInputError(
            f"decision must be between {_MIN_DECISION_LENGTH} and "
            f"{_MAX_DECISION_LENGTH} characters."
        )

    if context is None:
        cleaned_context = ""
    elif not isinstance(context, str):
        raise EngineInputError("context must be a string.")
    else:
        cleaned_context = context.strip()
    if len(cleaned_context) > _MAX_CONTEXT_LENGTH:
        raise EngineInputError(
            f"context must be {_MAX_CONTEXT_LENGTH} characters or fewer."
        )

    if constraints is None:
        cleaned_constraints: list[str] = []
    else:
        if isinstance(constraints, str) or not isinstance(
            constraints, (list, tuple)
        ):
            raise EngineInputError("constraints must be a list of strings.")
        if len(constraints) > _MAX_CONSTRAINTS:
            raise EngineInputError(
                f"constraints must contain at most {_MAX_CONSTRAINTS} items."
            )
        cleaned_constraints = []
        for item in constraints:
            if not isinstance(item, str):
                raise EngineInputError("each constraint must be a string.")
            text = item.strip()
            if not text:
                continue
            if len(text) > _MAX_CONSTRAINT_LENGTH:
                raise EngineInputError(
                    f"each constraint must be {_MAX_CONSTRAINT_LENGTH} characters "
                    "or fewer."
                )
            cleaned_constraints.append(text)

    return cleaned_decision, cleaned_context, cleaned_constraints


class CouncilEngine:
    """Runs the full five-agent analysis, three-stage debate and verdict."""

    def __init__(
        self,
        *,
        settings: EngineSettings | None = None,
        client: LLMClient | None = None,
        agents: list[BaseAgent] | None = None,
    ) -> None:
        self._settings = settings if settings is not None else EngineSettings.from_env()
        self._agents = list(agents) if agents is not None else build_agents()
        self._client: LLMClient = (
            client if client is not None else GeminiClient(self._settings)
        )
        self._orchestrator = DebateOrchestrator(
            agents=self._agents,
            client=self._client,
            temperature=self._settings.temperature,
            max_concurrency=self._settings.max_concurrency,
        )
        self._verdict_synthesizer = VerdictSynthesizer(
            client=self._client,
            temperature=self._settings.temperature,
        )

    @property
    def settings(self) -> EngineSettings:
        return self._settings

    @property
    def agents(self) -> list[BaseAgent]:
        return list(self._agents)

    def run(
        self,
        decision: str,
        context: str = "",
        constraints: list[str] | None = None,
    ) -> CouncilResult:
        """Execute the council and return a validated :class:`CouncilResult`."""

        cleaned_decision, cleaned_context, cleaned_constraints = _normalise_inputs(
            decision, context, constraints
        )
        brief = build_decision_brief(
            cleaned_decision, cleaned_context, cleaned_constraints
        )
        outcome: DebateOutcome = self._orchestrator.run(brief)
        verdict = self._verdict_synthesizer.synthesize(
            brief=brief,
            analyses=outcome.analyses,
            turns=outcome.turns,
        )
        return CouncilResult(
            agents=outcome.analyses,
            debate=outcome.turns,
            verdict=verdict,
        )


def run_council(
    decision: str,
    context: str = "",
    constraints: list[str] | None = None,
) -> dict[str, Any]:
    """Contract callable consumed by the backend integration layer.

    Returns a JSON-serialisable mapping with exactly ``agents``, ``debate`` and
    ``verdict``. Session fields (``session_id``, ``status``, ``decision`` and
    ``created_at``) are owned and added by the backend, never by this engine.
    """

    result = CouncilEngine().run(
        decision=decision,
        context=context,
        constraints=constraints,
    )
    return result.to_contract_dict()


__all__ = [
    "AIEngineError",
    "BaseAgent",
    "CouncilEngine",
    "CouncilResult",
    "EngineConfigurationError",
    "EngineInputError",
    "EngineSettings",
    "GeminiClient",
    "LLMClient",
    "LLMError",
    "LLMResponseError",
    "LLMTimeoutError",
    "ResponseValidationError",
    "build_agents",
    "run_council",
]
