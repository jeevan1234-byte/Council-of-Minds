"""Session persistence interfaces."""

from __future__ import annotations

from typing import Protocol

from app.schemas.debate import DebateResponse


class SessionRepository(Protocol):
    """Storage for completed council sessions.

    Implementations must be safe to call from the request's event loop. The
    Supabase implementation moves blocking I/O to a worker thread.
    """

    async def save(
        self,
        session: DebateResponse,
        *,
        context: str = "",
        constraints: list[str] | None = None,
    ) -> None: ...

    async def get(self, session_id: str) -> DebateResponse | None: ...
