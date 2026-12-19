"""FastAPI dependencies."""

from __future__ import annotations

from fastapi import Request

from app.services.council import CouncilService


def get_council_service(request: Request) -> CouncilService:
    return request.app.state.council_service
