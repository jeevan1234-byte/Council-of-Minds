"""Common response schemas."""

from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: Literal["healthy"] = "healthy"


class ErrorResponse(BaseModel):
    detail: str
    code: str
    details: Any | None = None
