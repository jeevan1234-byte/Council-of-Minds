"""Process-local session storage used as the safe default."""

from __future__ import annotations

from app.schemas.debate import DebateResponse


class InMemorySessionRepository:
    """Keeps sessions for the lifetime of the process.

    This is the default so that a missing or misconfigured database can never
    block the MVP.
    """

    def __init__(self) -> None:
        self._sessions: dict[str, DebateResponse] = {}

    async def save(
        self,
        session: DebateResponse,
        *,
        context: str = "",
        constraints: list[str] | None = None,
    ) -> None:
        self._sessions[session.session_id] = session.model_copy(deep=True)

    async def get(self, session_id: str) -> DebateResponse | None:
        session = self._sessions.get(session_id)
        return session.model_copy(deep=True) if session is not None else None
