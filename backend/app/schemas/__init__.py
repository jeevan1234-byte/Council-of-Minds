"""Pydantic schemas shared by the API and the AI integration layer."""

from app.schemas.common import ErrorResponse, HealthResponse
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

__all__ = [
    "AgentRole",
    "AgentView",
    "DebateKind",
    "DebateMessage",
    "DebateRequest",
    "DebateResponse",
    "ErrorResponse",
    "HealthResponse",
    "Stance",
    "Verdict",
]
