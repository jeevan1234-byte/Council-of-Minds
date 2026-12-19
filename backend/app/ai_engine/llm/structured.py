"""Structured generation with schema validation and one repair attempt."""

from __future__ import annotations

import logging
from collections.abc import Callable, Mapping
from typing import Any, TypeVar

from pydantic import BaseModel, ValidationError

from ..errors import LLMResponseError, ResponseValidationError
from .client import LLMClient

logger = logging.getLogger(__name__)

ModelT = TypeVar("ModelT", bound=BaseModel)


def _summarise_validation_error(exc: Exception) -> str:
    if isinstance(exc, ValidationError):
        parts: list[str] = []
        for error in exc.errors(include_url=False):
            location = ".".join(str(part) for part in error.get("loc", ())) or "<root>"
            message = str(error.get("msg", "invalid value"))
            parts.append(f"{location}: {message}")
        summary = "; ".join(parts)
    else:
        summary = str(exc)
    return summary[:900] or "invalid output"


def generate_validated_json(
    client: LLMClient,
    *,
    system_instruction: str,
    prompt: str,
    schema: type[ModelT],
    temperature: float | None = None,
    post_validate: Callable[[ModelT], ModelT] | None = None,
    max_repair_attempts: int = 1,
) -> ModelT:
    """Call the LLM, validate its response with Pydantic, and repair once.

    Transport/provider failures (:class:`LLMError` other than
    :class:`LLMResponseError`) and timeouts propagate immediately. Invalid or
    unparseable model output gets one corrective retry; if it is still invalid,
    :class:`ResponseValidationError` is raised instead of returning fabricated
    or partial data.
    """

    total_attempts = max(0, max_repair_attempts) + 1
    current_prompt = prompt
    last_problem = "unknown validation failure"

    for attempt in range(1, total_attempts + 1):
        try:
            raw = client.generate_json(
                system_instruction=system_instruction,
                prompt=current_prompt,
                schema=schema,
                temperature=temperature,
            )
            if isinstance(raw, schema):
                validated = raw
            elif isinstance(raw, Mapping):
                validated = schema.model_validate(raw)
            else:
                raise ValueError(
                    f"expected a JSON object for {schema.__name__}, "
                    f"got {type(raw).__name__}"
                )
            if post_validate is not None:
                validated = post_validate(validated)
            return validated
        except LLMResponseError as exc:
            last_problem = _summarise_validation_error(exc)
        except (ValidationError, ValueError, TypeError) as exc:
            last_problem = _summarise_validation_error(exc)

        if attempt < total_attempts:
            logger.warning(
                "Invalid model output for %s on attempt %d/%d: %s. Requesting repair.",
                schema.__name__,
                attempt,
                total_attempts,
                last_problem,
            )
            current_prompt = (
                f"{prompt}\n\n"
                "CORRECTION REQUIRED:\n"
                "Your previous response did not satisfy the required output "
                f"contract for {schema.__name__}.\n"
                f"Problems: {last_problem}\n"
                "Return a corrected JSON object only that follows every field "
                "name, type, enum value and requirement. Do not add commentary."
            )

    raise ResponseValidationError(
        f"Model output for {schema.__name__} remained invalid after "
        f"{total_attempts} attempt(s): {last_problem}"
    )
