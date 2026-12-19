"""Council of Minds AI intelligence engine.

Owner: AI Intelligence Engineer (``backend/app/ai_engine/``).

Public integration surface expected by the backend:

    run_council(
        decision: str,
        context: str = "",
        constraints: list[str] | None = None,
    ) -> dict

The returned mapping contains only ``agents``, ``debate`` and ``verdict`` in
the shape documented by ``docs/api-contract.md``. Configuration is read from
environment variables (see :class:`app.ai_engine.config.EngineSettings`).
"""

from .engine import (
    CouncilEngine,
    run_council,
)
from .errors import (
    AIEngineError,
    EngineConfigurationError,
    EngineInputError,
    LLMError,
    LLMResponseError,
    LLMTimeoutError,
    ResponseValidationError,
)

__all__ = [
    "AIEngineError",
    "CouncilEngine",
    "EngineConfigurationError",
    "EngineInputError",
    "LLMError",
    "LLMResponseError",
    "LLMTimeoutError",
    "ResponseValidationError",
    "run_council",
]
