"""Session repository implementations and the safe factory."""

from __future__ import annotations

import logging

from app.core.config import Settings
from app.repositories.base import SessionRepository
from app.repositories.memory import InMemorySessionRepository
from app.repositories.supabase import PersistenceUnavailable, SupabaseSessionRepository

logger = logging.getLogger(__name__)

__all__ = [
    "InMemorySessionRepository",
    "PersistenceUnavailable",
    "SessionRepository",
    "SupabaseSessionRepository",
    "build_repository",
]


def build_repository(settings: Settings) -> SessionRepository:
    """Return Supabase storage when configured, otherwise in-memory storage.

    Any database problem degrades to memory instead of blocking the API.
    """

    if settings.persistence_enabled and settings.supabase_configured:
        try:
            return SupabaseSessionRepository(settings)
        except PersistenceUnavailable as exc:
            logger.warning("Supabase persistence disabled: %s", exc)
        except Exception:
            logger.warning(
                "Supabase persistence disabled after an unexpected error",
                exc_info=True,
            )
    return InMemorySessionRepository()
