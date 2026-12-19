"""Optional Supabase persistence.

The ``supabase`` package is an optional dependency; it is imported lazily so the
API keeps working without it.
"""

from __future__ import annotations

import asyncio
import logging
from typing import Any

from app.core.config import Settings
from app.schemas.debate import DebateResponse

logger = logging.getLogger(__name__)


class PersistenceUnavailable(RuntimeError):
    """Raised when Supabase is requested but cannot be initialised."""


class SupabaseSessionRepository:
    """Stores council sessions in a Supabase table.

    The service-role key is only ever read on the backend. See
    ``supabase/schema.sql`` for the expected table shape.
    """

    def __init__(self, settings: Settings) -> None:
        if not settings.supabase_configured:
            raise PersistenceUnavailable("SUPABASE_URL and SUPABASE_KEY are required")

        try:
            from supabase import create_client
        except ImportError as exc:  # pragma: no cover - depends on optional install
            raise PersistenceUnavailable(
                "The 'supabase' package is not installed. "
                "Install backend/requirements-supabase.txt to enable persistence."
            ) from exc

        assert settings.supabase_url is not None
        assert settings.supabase_key is not None
        self._client = create_client(settings.supabase_url, settings.supabase_key)
        self._table = settings.supabase_table

    async def save(
        self,
        session: DebateResponse,
        *,
        context: str = "",
        constraints: list[str] | None = None,
    ) -> None:
        row: dict[str, Any] = {
            "session_id": session.session_id,
            "decision": session.decision,
            "context": context,
            "constraints": list(constraints or []),
            "status": session.status,
            "agents": [agent.model_dump(mode="json") for agent in session.agents],
            "debate": [message.model_dump(mode="json") for message in session.debate],
            "verdict": session.verdict.model_dump(mode="json"),
            "payload": session.model_dump(mode="json"),
            "created_at": session.created_at.isoformat(),
        }

        def _upsert() -> None:
            self._client.table(self._table).upsert(row).execute()

        await asyncio.to_thread(_upsert)

    async def get(self, session_id: str) -> DebateResponse | None:
        def _select() -> list[dict[str, Any]]:
            result = (
                self._client.table(self._table)
                .select("payload")
                .eq("session_id", session_id)
                .limit(1)
                .execute()
            )
            return result.data or []

        rows = await asyncio.to_thread(_select)
        if not rows:
            return None
        return DebateResponse.model_validate(rows[0]["payload"])
