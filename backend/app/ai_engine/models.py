"""Validated internal models for the AI council.

These models are deliberately independent of the backend API schemas so the
engine stays self-contained. Field validation is strict; constraints are
enforced with validators rather than JSON-schema string keywords so the same
Pydantic classes can be passed to Gemini as structured-output response schemas.
"""

from __future__ import annotations

import math
from enum import Enum
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator


class AgentRole(str, Enum):
    optimist = "optimist"
    critic = "critic"
    scientist = "scientist"
    economist = "economist"
    strategist = "strategist"


class Stance(str, Enum):
    support = "support"
    oppose = "oppose"
    neutral = "neutral"
    mixed = "mixed"


class DebateKind(str, Enum):
    opening = "opening"
    challenge = "challenge"
    rebuttal = "rebuttal"
    synthesis = "synthesis"
    closing = "closing"
    statement = "statement"


def _require_text(value: Any, field: str) -> str:
    if not isinstance(value, str):
        raise ValueError(f"{field} must be a string")
    cleaned = value.strip()
    if not cleaned:
        raise ValueError(f"{field} must not be blank")
    return cleaned


def _coerce_confidence(value: Any) -> float:
    if isinstance(value, bool):
        raise ValueError("confidence must be a number, not a boolean")
    if isinstance(value, str):
        text = value.strip()
        if not text:
            raise ValueError("confidence must be a number between 0 and 1")
        try:
            number = float(text)
        except ValueError as exc:
            raise ValueError(
                "confidence must be a number between 0 and 1"
            ) from exc
    elif isinstance(value, (int, float)):
        number = float(value)
    else:
        raise ValueError("confidence must be a number between 0 and 1")

    if not math.isfinite(number):
        raise ValueError("confidence must be finite")
    # Accept a percentage such as 82 or 82.0 for resilience, then enforce 0-1.
    if 1.0 < number <= 100.0:
        number /= 100.0
    if not 0.0 <= number <= 1.0:
        raise ValueError("confidence must be between 0 and 1")
    return number


def _clean_points(
    value: Any,
    field: str,
    *,
    min_items: int = 1,
    max_items: int = 6,
) -> list[str]:
    if isinstance(value, str) or not isinstance(value, (list, tuple)):
        raise ValueError(f"{field} must be a list of strings")
    cleaned: list[str] = []
    for item in value:
        if not isinstance(item, str):
            raise ValueError(f"{field} items must be strings")
        text = item.strip()
        if text and text not in cleaned:
            cleaned.append(text)
    if not min_items <= len(cleaned) <= max_items:
        raise ValueError(
            f"{field} must contain between {min_items} and {max_items} items"
        )
    return cleaned


def _normalise_dissent(value: Any) -> str | None:
    if value is None:
        return None
    if not isinstance(value, str):
        raise ValueError("dissent must be a string or null")
    text = value.strip()
    if text.casefold() in {"", "none", "null", "n/a", "no dissent"}:
        return None
    return text


class AgentOpinion(BaseModel):
    """Structured response requested from each council agent."""

    model_config = ConfigDict(extra="ignore")

    stance: Stance = Field(
        description=(
            "Your overall position on the decision: support, oppose, neutral or mixed."
        )
    )
    argument: str = Field(
        description=(
            "Your concise independent argument (2-4 sentences) from your assigned lens."
        )
    )
    confidence: float = Field(
        description=(
            "Confidence in your position as a number from 0.0 to 1.0, calibrated "
            "to the evidence provided."
        )
    )
    key_points: list[str] = Field(
        description="2-4 short supporting points that summarise your reasoning."
    )

    @field_validator("argument", mode="before")
    @classmethod
    def _validate_argument(cls, value: Any) -> str:
        return _require_text(value, "argument")

    @field_validator("confidence", mode="before")
    @classmethod
    def _validate_confidence(cls, value: Any) -> float:
        return _coerce_confidence(value)

    @field_validator("key_points", mode="before")
    @classmethod
    def _validate_points(cls, value: Any) -> list[str]:
        return _clean_points(value, "key_points", min_items=1, max_items=6)


class AgentAnalysis(AgentOpinion):
    """One council member's validated independent analysis."""

    name: str = Field(description="Canonical agent display name.")
    role: AgentRole = Field(description="Canonical agent role.")

    @field_validator("name", mode="before")
    @classmethod
    def _validate_name(cls, value: Any) -> str:
        return _require_text(value, "name")


class ChallengeReply(BaseModel):
    """Structured response requested when an agent challenges another."""

    model_config = ConfigDict(extra="ignore")

    target: str = Field(
        description="Exact display name of the other council member you challenge."
    )
    message: str = Field(
        description="Focused challenge (2-4 sentences) naming the contested assumption."
    )

    @field_validator("target", mode="before")
    @classmethod
    def _validate_target(cls, value: Any) -> str:
        return _require_text(value, "target")

    @field_validator("message", mode="before")
    @classmethod
    def _validate_message(cls, value: Any) -> str:
        return _require_text(value, "message")


class RebuttalReply(BaseModel):
    """Structured response requested when responding to challenges."""

    model_config = ConfigDict(extra="ignore")

    message: str = Field(
        description=(
            "Direct response (2-5 sentences) to the challenges, conceding what is "
            "valid and defending or revising what is not."
        )
    )

    @field_validator("message", mode="before")
    @classmethod
    def _validate_message(cls, value: Any) -> str:
        return _require_text(value, "message")


class DebateTurn(BaseModel):
    """One validated turn in the debate transcript."""

    model_config = ConfigDict(extra="ignore")

    round: int = Field(ge=0, description="Debate round number.")
    speaker: str = Field(description="Display name of the speaking agent.")
    target: str | None = Field(
        default=None, description="Agent being challenged or answered, if any."
    )
    message: str = Field(description="What the agent said.")
    kind: DebateKind = Field(description="Kind of debate turn.")

    @field_validator("round", mode="before")
    @classmethod
    def _validate_round(cls, value: Any) -> int:
        if isinstance(value, bool):
            raise ValueError("round must be an integer")
        if isinstance(value, int):
            number = value
        elif isinstance(value, str) and value.strip().lstrip("-").isdigit():
            number = int(value.strip())
        else:
            raise ValueError("round must be an integer")
        if number < 0:
            raise ValueError("round must be greater than or equal to 0")
        return number

    @field_validator("speaker", mode="before")
    @classmethod
    def _validate_speaker(cls, value: Any) -> str:
        return _require_text(value, "speaker")

    @field_validator("message", mode="before")
    @classmethod
    def _validate_message(cls, value: Any) -> str:
        return _require_text(value, "message")

    @field_validator("target", mode="before")
    @classmethod
    def _validate_target(cls, value: Any) -> str | None:
        if value is None:
            return None
        return _require_text(value, "target")


class Verdict(BaseModel):
    """Final structured recommendation produced by the council."""

    model_config = ConfigDict(extra="ignore")

    recommendation: str = Field(
        description="Concrete decision or course of action the council recommends."
    )
    confidence: float = Field(
        description="Calibrated confidence from 0.0 to 1.0."
    )
    summary: str = Field(
        description="Why the council landed on this recommendation (2-5 sentences)."
    )
    key_reasons: list[str] = Field(
        description="2-5 concise reasons supporting the recommendation."
    )
    dissent: str | None = Field(
        default=None,
        description=(
            "Strongest minority view, or null when there is no meaningful dissent."
        ),
    )
    next_steps: list[str] = Field(
        description="2-5 concrete next actions the user can take."
    )

    @field_validator("recommendation", mode="before")
    @classmethod
    def _validate_recommendation(cls, value: Any) -> str:
        return _require_text(value, "recommendation")

    @field_validator("summary", mode="before")
    @classmethod
    def _validate_summary(cls, value: Any) -> str:
        return _require_text(value, "summary")

    @field_validator("confidence", mode="before")
    @classmethod
    def _validate_confidence(cls, value: Any) -> float:
        return _coerce_confidence(value)

    @field_validator("key_reasons", mode="before")
    @classmethod
    def _validate_key_reasons(cls, value: Any) -> list[str]:
        return _clean_points(value, "key_reasons", min_items=1, max_items=6)

    @field_validator("dissent", mode="before")
    @classmethod
    def _validate_dissent(cls, value: Any) -> str | None:
        return _normalise_dissent(value)

    @field_validator("next_steps", mode="before")
    @classmethod
    def _validate_next_steps(cls, value: Any) -> list[str]:
        return _clean_points(value, "next_steps", min_items=1, max_items=8)


class CouncilResult(BaseModel):
    """Contract-shaped result returned by the engine (backend adds session fields)."""

    model_config = ConfigDict(extra="forbid")

    agents: list[AgentAnalysis] = Field(min_length=1)
    debate: list[DebateTurn] = Field(default_factory=list)
    verdict: Verdict

    def to_contract_dict(self) -> dict[str, Any]:
        """Return JSON-serialisable data containing only contract engine fields."""

        return self.model_dump(mode="json")
