"""Debate endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app.api.deps import get_council_service
from app.schemas.common import ErrorResponse
from app.schemas.debate import DebateRequest, DebateResponse
from app.services.council import CouncilService

router = APIRouter(prefix="/debate", tags=["debate"])


@router.post(
    "",
    response_model=DebateResponse,
    summary="Run a Council of Minds debate",
    description=(
        "Sends a decision to the five-agent council. The AI engine analyses it, "
        "the agents debate, and a validated verdict is returned. The full session "
        "is persisted when a session repository is configured."
    ),
    responses={
        422: {"model": ErrorResponse, "description": "Invalid request body"},
        429: {"model": ErrorResponse, "description": "Rate limit exceeded"},
        502: {"model": ErrorResponse, "description": "AI engine failure"},
        503: {"model": ErrorResponse, "description": "AI engine unavailable"},
        504: {"model": ErrorResponse, "description": "AI engine timeout"},
    },
)
async def create_debate(
    payload: DebateRequest,
    service: CouncilService = Depends(get_council_service),
) -> DebateResponse:
    return await service.run(payload)
