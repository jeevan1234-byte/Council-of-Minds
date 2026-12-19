"""Optional session retrieval endpoint."""

from __future__ import annotations

import re

from fastapi import APIRouter, Depends

from app.api.deps import get_council_service
from app.core.errors import ApiError
from app.schemas.common import ErrorResponse
from app.schemas.debate import DebateResponse
from app.services.council import CouncilService

router = APIRouter(prefix="/sessions", tags=["sessions"])

_SESSION_ID = re.compile(r"^session-[A-Za-z0-9-]{1,64}$")


@router.get(
    "/{session_id}",
    response_model=DebateResponse,
    summary="Retrieve a stored council session",
    responses={
        404: {"model": ErrorResponse, "description": "Unknown session"},
        503: {"model": ErrorResponse, "description": "Session storage unavailable"},
    },
)
async def get_session(
    session_id: str,
    service: CouncilService = Depends(get_council_service),
) -> DebateResponse:
    if not _SESSION_ID.fullmatch(session_id):
        raise ApiError(404, "session_not_found", "Session not found.")

    session = await service.get_session(session_id)
    if session is None:
        raise ApiError(404, "session_not_found", "Session not found.")
    return session
