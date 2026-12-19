"""Integration layer between the HTTP API and the AI council engine.

The AI engine (owned by the AI engineer) is the single source of agent and
debate logic. This module only:

* imports ``run_council`` from the configured module,
* calls it without blocking the event loop,
* normalises common output aliases,
* validates the result against the shared contract,
* records the session when a repository is configured.
"""

from __future__ import annotations

import asyncio
import importlib
import inspect
import logging
import uuid
from collections.abc import Callable, Mapping
from datetime import datetime, timezone
from typing import Any

from pydantic import ValidationError

from app.core.config import Settings, get_settings
from app.core.errors import ApiError
from app.repositories.base import SessionRepository
from app.schemas.debate import (
    AgentRole,
    AgentView,
    DebateKind,
    DebateMessage,
    DebateRequest,
    DebateResponse,
    Stance,
    Verdict,
)

logger = logging.getLogger(__name__)

Engine = Callable[..., Any]

_ROLE_TITLES: dict[AgentRole, str] = {
    AgentRole.optimist: "The Optimist",
    AgentRole.critic: "The Critic",
    AgentRole.scientist: "The Scientist",
    AgentRole.economist: "The Economist",
    AgentRole.strategist: "The Strategist",
}

_ROLE_ALIASES: dict[str, AgentRole] = {
    "optimist": AgentRole.optimist,
    "opportunity": AgentRole.optimist,
    "opportunities": AgentRole.optimist,
    "visionary": AgentRole.optimist,
    "critic": AgentRole.critic,
    "skeptic": AgentRole.critic,
    "devil": AgentRole.critic,
    "risk": AgentRole.critic,
    "scientist": AgentRole.scientist,
    "researcher": AgentRole.scientist,
    "analyst": AgentRole.scientist,
    "evidence": AgentRole.scientist,
    "economist": AgentRole.economist,
    "finance": AgentRole.economist,
    "financial": AgentRole.economist,
    "strategist": AgentRole.strategist,
    "strategy": AgentRole.strategist,
    "long-term": AgentRole.strategist,
}

_STANCE_ALIASES: dict[str, Stance] = {
    "support": Stance.support,
    "supports": Stance.support,
    "agree": Stance.support,
    "positive": Stance.support,
    "optimistic": Stance.support,
    "for": Stance.support,
    "oppose": Stance.oppose,
    "opposes": Stance.oppose,
    "against": Stance.oppose,
    "negative": Stance.oppose,
    "critical": Stance.oppose,
    "mixed": Stance.mixed,
    "nuanced": Stance.mixed,
    "neutral": Stance.neutral,
}

_KIND_ALIASES: dict[str, DebateKind] = {
    "opening": DebateKind.opening,
    "open": DebateKind.opening,
    "challenge": DebateKind.challenge,
    "attack": DebateKind.challenge,
    "critique": DebateKind.challenge,
    "rebuttal": DebateKind.rebuttal,
    "rebut": DebateKind.rebuttal,
    "defense": DebateKind.rebuttal,
    "synthesis": DebateKind.synthesis,
    "consensus": DebateKind.synthesis,
    "closing": DebateKind.closing,
    "close": DebateKind.closing,
    "final": DebateKind.closing,
    "statement": DebateKind.statement,
}


def _new_session_id() -> str:
    return f"session-{uuid.uuid4().hex[:12]}"


def _as_text(value: Any, default: str = "") -> str:
    if value is None:
        return default
    if isinstance(value, str):
        return value.strip()
    if isinstance(value, (list, tuple)):
        parts = [_as_text(item) for item in value]
        return " ".join(part for part in parts if part)
    if isinstance(value, Mapping):
        parts = [f"{key}: {_as_text(item)}" for key, item in value.items()]
        return "; ".join(part for part in parts if part)
    return str(value).strip()


def _as_list(value: Any) -> list[str]:
    if value is None:
        return []
    if isinstance(value, str):
        text = value.strip()
        return [text] if text else []
    if isinstance(value, Mapping):
        return [f"{key}: {_as_text(item)}" for key, item in value.items()]
    if isinstance(value, (list, tuple, set)):
        result: list[str] = []
        for item in value:
            text = _as_text(item)
            if text:
                result.append(text)
        return result
    text = _as_text(value)
    return [text] if text else []


def _normalise_confidence(value: Any, default: float = 0.5) -> float:
    if value is None:
        return default
    if isinstance(value, str):
        token = value.strip().lower().rstrip("%")
        words = {
            "very high": 0.9,
            "high": 0.85,
            "medium": 0.6,
            "moderate": 0.6,
            "low": 0.35,
            "very low": 0.2,
        }
        if token in words:
            return words[token]
        try:
            value = float(token)
        except ValueError:
            return default
    try:
        number = float(value)
    except (TypeError, ValueError):
        return default
    if 1 < number <= 100:
        number /= 100
    return round(min(1.0, max(0.0, number)), 4)


def _normalise_role(value: Any) -> AgentRole:
    text = _as_text(value).lower()
    if text in _ROLE_ALIASES:
        return _ROLE_ALIASES[text]
    for alias, role in _ROLE_ALIASES.items():
        if alias in text:
            return role
    for role in AgentRole:
        if role.value in text:
            return role
    raise ValueError(f"unknown agent role: {value!r}")


def _normalise_stance(value: Any) -> Stance:
    text = _as_text(value).lower()
    if text in _STANCE_ALIASES:
        return _STANCE_ALIASES[text]
    for alias, stance in _STANCE_ALIASES.items():
        if alias in text:
            return stance
    return Stance.neutral


def _normalise_kind(value: Any) -> DebateKind:
    text = _as_text(value).lower()
    if text in _KIND_ALIASES:
        return _KIND_ALIASES[text]
    for alias, kind in _KIND_ALIASES.items():
        if alias in text:
            return kind
    return DebateKind.statement


def _coerce_mapping(value: Any) -> dict[str, Any]:
    if isinstance(value, Mapping):
        return dict(value)
    if hasattr(value, "model_dump"):
        dumped = value.model_dump()
        if isinstance(dumped, Mapping):
            return dict(dumped)
    raise ValueError("expected a mapping or Pydantic model")


def _normalise_agents(value: Any) -> list[AgentView]:
    if not isinstance(value, (list, tuple)) or not value:
        raise ValueError("'agents' must be a non-empty list")

    agents: list[AgentView] = []
    for item in value:
        data = _coerce_mapping(item)
        role = _normalise_role(
            data.get("role")
            or data.get("agent")
            or data.get("persona")
            or data.get("id")
            or data.get("name")
        )
        argument = _as_text(
            data.get("argument")
            or data.get("message")
            or data.get("response")
            or data.get("content")
            or data.get("analysis")
            or data.get("opinion")
        )
        if not argument:
            raise ValueError(f"agent '{role.value}' is missing an argument")

        agents.append(
            AgentView(
                name=_as_text(data.get("name") or data.get("title")) or _ROLE_TITLES[role],
                role=role,
                stance=_normalise_stance(data.get("stance") or data.get("position")),
                argument=argument,
                confidence=_normalise_confidence(data.get("confidence")),
                key_points=_as_list(
                    data.get("key_points") or data.get("points") or data.get("highlights")
                ),
            )
        )
    return agents


def _normalise_debate(value: Any) -> list[DebateMessage]:
    if value is None:
        return []
    if isinstance(value, Mapping):
        value = [value]
    if not isinstance(value, (list, tuple)):
        raise ValueError("'debate' must be a list")

    messages: list[DebateMessage] = []
    for index, item in enumerate(value):
        data = _coerce_mapping(item)
        message = _as_text(
            data.get("message")
            or data.get("content")
            or data.get("argument")
            or data.get("text")
            or data.get("statement")
        )
        if not message:
            continue

        speaker = _as_text(
            data.get("speaker") or data.get("agent") or data.get("name") or data.get("role")
        )
        round_number = data.get("round", index + 1)
        try:
            round_number = max(0, int(round_number))
        except (TypeError, ValueError):
            round_number = index + 1

        messages.append(
            DebateMessage(
                round=round_number,
                speaker=speaker or f"agent-{index + 1}",
                target=_as_text(
                    data.get("target") or data.get("responds_to") or data.get("to")
                )
                or None,
                message=message,
                kind=_normalise_kind(data.get("kind") or data.get("type") or data.get("phase")),
            )
        )
    return messages


def _normalise_verdict(value: Any) -> Verdict:
    if isinstance(value, str):
        value = {"recommendation": value}
    data = _coerce_mapping(value)

    recommendation = _as_text(
        data.get("recommendation")
        or data.get("decision")
        or data.get("verdict")
        or data.get("final_decision")
        or data.get("conclusion")
    )
    if not recommendation:
        raise ValueError("'verdict' is missing a recommendation")

    summary = _as_text(
        data.get("summary") or data.get("reasoning") or data.get("rationale")
    )

    return Verdict(
        recommendation=recommendation,
        confidence=_normalise_confidence(data.get("confidence")),
        summary=summary or recommendation,
        key_reasons=_as_list(
            data.get("key_reasons") or data.get("reasons") or data.get("key_factors")
        ),
        dissent=_as_text(
            data.get("dissent") or data.get("minority_view") or data.get("dissenting_view")
        )
        or None,
        next_steps=_as_list(
            data.get("next_steps") or data.get("actions") or data.get("recommended_actions")
        ),
    )


class CouncilService:
    """Runs the council engine and turns its output into a validated response."""

    def __init__(
        self,
        *,
        settings: Settings | None = None,
        engine: Engine | None = None,
        repository: SessionRepository | None = None,
    ) -> None:
        self._settings = settings or get_settings()
        self._engine = engine
        self._repository = repository

    # -- engine resolution -------------------------------------------------
    def _resolve_engine(self) -> Engine:
        if self._engine is not None:
            return self._engine

        module_name = self._settings.ai_engine_module
        try:
            module = importlib.import_module(module_name)
        except Exception as exc:
            logger.error("Could not import AI engine module '%s': %s", module_name, exc)
            raise ApiError(
                503,
                "ai_unavailable",
                f"The AI council engine '{module_name}' is not available.",
            ) from exc

        engine = getattr(module, self._settings.ai_engine_attr, None)
        if engine is None or not callable(engine):
            raise ApiError(
                503,
                "ai_unavailable",
                (
                    f"The AI council engine '{module_name}' does not expose a callable "
                    f"'{self._settings.ai_engine_attr}'."
                ),
            )
        self._engine = engine
        return engine

    # -- execution ---------------------------------------------------------
    async def _call_engine(self, engine: Engine, request: DebateRequest) -> Any:
        loop = asyncio.get_running_loop()
        started = loop.time()

        result = await asyncio.wait_for(
            asyncio.to_thread(
                engine,
                request.decision,
                context=request.context,
                constraints=list(request.constraints),
            ),
            timeout=self._settings.ai_timeout_seconds,
        )

        # Support an async engine as well as the agreed sync callable.
        if inspect.isawaitable(result):
            remaining = self._settings.ai_timeout_seconds - (loop.time() - started)
            if remaining <= 0:
                raise TimeoutError
            result = await asyncio.wait_for(result, timeout=remaining)
        return result

    async def run(self, request: DebateRequest) -> DebateResponse:
        engine = self._resolve_engine()

        try:
            raw = await self._call_engine(engine, request)
        # On Python 3.10 asyncio.TimeoutError is not the builtin TimeoutError,
        # so both must be caught; they are the same class from 3.11 onwards.
        except (TimeoutError, asyncio.TimeoutError) as exc:
            raise ApiError(
                504,
                "ai_timeout",
                "The AI council took too long to respond. Please try again.",
            ) from exc
        except ApiError:
            raise
        except Exception as exc:
            logger.exception("AI engine failed for decision: %r", request.decision)
            raise ApiError(
                502,
                "ai_failure",
                "The AI council failed to process this decision. Please try again.",
            ) from exc

        response = self._build_response(request, raw)
        await self._persist(response, request)
        return response

    def _build_response(self, request: DebateRequest, raw: Any) -> DebateResponse:
        try:
            payload = _coerce_mapping(raw)
            return DebateResponse(
                session_id=_new_session_id(),
                status="completed",
                decision=request.decision,
                agents=_normalise_agents(payload.get("agents")),
                debate=_normalise_debate(payload.get("debate")),
                verdict=_normalise_verdict(payload.get("verdict")),
                created_at=datetime.now(timezone.utc),
            )
        except (ValidationError, ValueError, TypeError, KeyError) as exc:
            logger.warning("AI engine returned an invalid payload: %s", exc)
            raise ApiError(
                502,
                "invalid_ai_response",
                "The AI council returned an invalid response.",
            ) from exc

    # -- persistence -------------------------------------------------------
    async def _persist(self, response: DebateResponse, request: DebateRequest) -> None:
        if self._repository is None:
            return
        try:
            await self._repository.save(
                response,
                context=request.context,
                constraints=list(request.constraints),
            )
        except Exception:
            # Persistence is optional: never fail a completed debate because of it.
            logger.warning("Could not persist session %s", response.session_id, exc_info=True)

    async def get_session(self, session_id: str) -> DebateResponse | None:
        if self._repository is None:
            return None
        try:
            return await self._repository.get(session_id)
        except Exception as exc:
            logger.warning("Could not load session %s", session_id, exc_info=True)
            raise ApiError(
                503,
                "persistence_unavailable",
                "Session storage is temporarily unavailable.",
            ) from exc
