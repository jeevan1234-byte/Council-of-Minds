"""Shared behaviour for the five specialised council agents."""

from __future__ import annotations

from abc import ABC
from collections.abc import Sequence

from ..errors import EngineInputError
from ..llm.client import LLMClient
from ..llm.prompts import (
    build_analysis_prompt,
    build_challenge_prompt,
    build_rebuttal_prompt,
)
from ..llm.structured import generate_validated_json
from ..models import (
    AgentAnalysis,
    AgentOpinion,
    AgentRole,
    ChallengeReply,
    DebateKind,
    DebateTurn,
    RebuttalReply,
)

ROUND_OPENING = 1
ROUND_CHALLENGE = 2
ROUND_REBUTTAL = 3


def _role_aliases(agent: "BaseAgent") -> set[str]:
    return {
        agent.name.casefold(),
        agent.name.casefold().removeprefix("the ").strip(),
        agent.role.value.casefold(),
    }


def resolve_agent_reference(
    reference: str,
    candidates: Sequence["BaseAgent"],
) -> "BaseAgent | None":
    """Resolve a display name, leading-'The'-less name or role alias."""

    normalised = " ".join(reference.strip().split()).casefold().strip(" .,:;!?\"'")
    if not normalised:
        return None
    for candidate in candidates:
        if normalised in _role_aliases(candidate):
            return candidate
    return None


class BaseAgent(ABC):
    """A council member with a distinct persona and reasoning workflow.

    Personas are defined entirely by class attributes:
    ``name`` (canonical display name), ``role`` and ``system_prompt``.
    """

    name: str
    role: AgentRole
    system_prompt: str

    # -- stage 1: independent analysis ------------------------------------
    def analyze(
        self,
        *,
        client: LLMClient,
        brief: str,
        temperature: float | None = None,
    ) -> AgentAnalysis:
        opinion = generate_validated_json(
            client,
            system_instruction=self.system_prompt,
            prompt=build_analysis_prompt(brief),
            schema=AgentOpinion,
            temperature=temperature,
        )
        return AgentAnalysis(
            name=self.name,
            role=self.role,
            stance=opinion.stance,
            argument=opinion.argument,
            confidence=opinion.confidence,
            key_points=list(opinion.key_points),
        )

    # -- stage 2: targeted challenge --------------------------------------
    def challenge(
        self,
        *,
        client: LLMClient,
        brief: str,
        analyses: Sequence[AgentAnalysis],
        all_agents: Sequence["BaseAgent"],
        assigned_target: "BaseAgent | None" = None,
        temperature: float | None = None,
    ) -> DebateTurn:
        other_agents = [agent for agent in all_agents if agent.name != self.name]
        if not other_agents:
            raise EngineInputError(
                "A council challenge requires at least one other agent."
            )

        if assigned_target is not None:
            if assigned_target.name == self.name:
                raise EngineInputError(
                    "An agent cannot be assigned to challenge itself."
                )
            resolved_assigned = next(
                (agent for agent in other_agents if agent.name == assigned_target.name),
                None,
            )
            if resolved_assigned is None:
                raise EngineInputError(
                    f"Assigned target {assigned_target.name!r} is not in the council."
                )
            allowed_agents: list[BaseAgent] = [resolved_assigned]
        else:
            allowed_agents = other_agents

        def _validate_target(reply: ChallengeReply) -> ChallengeReply:
            resolved = resolve_agent_reference(reply.target, allowed_agents)
            if resolved is None:
                if resolve_agent_reference(reply.target, [self]) is not None:
                    raise ValueError(
                        "target must be a different council member, not yourself"
                    )
                if assigned_target is not None:
                    raise ValueError(
                        f"target must be your assigned council member: {allowed_agents[0].name}"
                    )
                allowed = ", ".join(agent.name for agent in allowed_agents)
                raise ValueError(f"target must be one of: {allowed}")
            return ChallengeReply(
                target=resolved.name,
                message=reply.message,
            )

        reply = generate_validated_json(
            client,
            system_instruction=self.system_prompt,
            prompt=build_challenge_prompt(
                self.name,
                brief,
                analyses,
                [agent.name for agent in allowed_agents],
            ),
            schema=ChallengeReply,
            temperature=temperature,
            post_validate=_validate_target,
        )
        return DebateTurn(
            round=ROUND_CHALLENGE,
            speaker=self.name,
            target=reply.target,
            message=reply.message,
            kind=DebateKind.challenge,
        )

    # -- stage 3: rebuttal -------------------------------------------------
    def rebuttal(
        self,
        *,
        client: LLMClient,
        brief: str,
        analyses: Sequence[AgentAnalysis],
        incoming_challenges: Sequence[DebateTurn],
        temperature: float | None = None,
    ) -> DebateTurn:
        if not incoming_challenges:
            raise EngineInputError("A rebuttal requires at least one challenge.")
        own_analysis = next(
            (item for item in analyses if item.role == self.role), None
        )
        if own_analysis is None:
            raise EngineInputError(
                f"No independent analysis found for {self.name}."
            )
        primary_challenger = incoming_challenges[0].speaker
        reply = generate_validated_json(
            client,
            system_instruction=self.system_prompt,
            prompt=build_rebuttal_prompt(
                self.name,
                brief,
                own_analysis,
                analyses,
                incoming_challenges,
            ),
            schema=RebuttalReply,
            temperature=temperature,
        )
        return DebateTurn(
            round=ROUND_REBUTTAL,
            speaker=self.name,
            target=primary_challenger,
            message=reply.message,
            kind=DebateKind.rebuttal,
        )
