"""Request and response models for the Council of Minds API."""

from __future__ import annotations

from datetime import datetime
from enum import Enum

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


class DebateRequest(BaseModel):
    """Payload accepted by ``POST /api/debate``."""

    model_config = ConfigDict(extra="ignore", str_strip_whitespace=True)

    decision: str = Field(
        min_length=5,
        max_length=2000,
        examples=["Should I launch a startup with ₹50,000?"],
    )
    context: str = Field(default="", max_length=5000)
    constraints: list[str] = Field(default_factory=list, max_length=10)

    @field_validator("decision")
    @classmethod
    def _decision_must_not_be_blank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("decision must not be blank")
        return value

    @field_validator("constraints")
    @classmethod
    def _clean_constraints(cls, value: list[str]) -> list[str]:
        cleaned: list[str] = []
        for item in value:
            item = item.strip()
            if not item:
                continue
            if len(item) > 200:
                raise ValueError("each constraint must be 200 characters or fewer")
            cleaned.append(item)
        return cleaned


class AgentView(BaseModel):
    """One council member's independent analysis."""

    model_config = ConfigDict(extra="ignore")

    name: str = Field(min_length=1, max_length=100)
    role: AgentRole
    stance: Stance = Stance.neutral
    argument: str = Field(min_length=1)
    confidence: float = Field(ge=0, le=1)
    key_points: list[str] = Field(default_factory=list)


class DebateMessage(BaseModel):
    """A single turn in the debate transcript."""

    model_config = ConfigDict(extra="ignore")

    round: int = Field(ge=0)
    speaker: str = Field(min_length=1, max_length=100)
    target: str | None = None
    message: str = Field(min_length=1)
    kind: DebateKind = DebateKind.statement


class Verdict(BaseModel):
    """The council's final recommendation."""

    model_config = ConfigDict(extra="ignore")

    recommendation: str = Field(min_length=1)
    confidence: float = Field(ge=0, le=1)
    summary: str = Field(min_length=1)
    key_reasons: list[str] = Field(default_factory=list)
    dissent: str | None = None
    next_steps: list[str] = Field(default_factory=list)


class DebateResponse(BaseModel):
    """Response returned by ``POST /api/debate`` and ``GET /api/sessions/{id}``."""

    model_config = ConfigDict(extra="ignore")

    session_id: str = Field(pattern=r"^session-[A-Za-z0-9-]+$")
    status: str = "completed"
    decision: str
    agents: list[AgentView] = Field(min_length=1)
    debate: list[DebateMessage] = Field(default_factory=list)
    verdict: Verdict
    created_at: datetime
