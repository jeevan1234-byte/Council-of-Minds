"""In-process sliding-window rate limiting.

The counters live in the process that serves the request. With multiple
workers or instances each process enforces its own limit, which is fine for
the hackathon MVP; a shared store (Redis) would be the next step.
"""

from __future__ import annotations

import time
from collections import deque
from dataclasses import dataclass


@dataclass(frozen=True)
class RateLimitResult:
    """Outcome of one rate-limit check."""

    allowed: bool
    remaining: int
    retry_after: float = 0.0


class SlidingWindowRateLimiter:
    """Counts events per key inside a moving time window."""

    def __init__(self) -> None:
        self._hits: dict[str, deque[float]] = {}

    def hit(
        self,
        key: str,
        limit: int,
        window: float,
        *,
        now: float | None = None,
    ) -> RateLimitResult:
        """Record one event for ``key`` and report whether it is allowed."""

        if limit <= 0:
            return RateLimitResult(allowed=False, remaining=0, retry_after=window)

        now = time.monotonic() if now is None else now
        timestamps = self._hits.setdefault(key, deque())

        cutoff = now - window
        while timestamps and timestamps[0] <= cutoff:
            timestamps.popleft()

        if len(timestamps) >= limit:
            retry_after = window - (now - timestamps[0])
            return RateLimitResult(
                allowed=False,
                remaining=0,
                retry_after=max(retry_after, 0.0),
            )

        timestamps.append(now)
        return RateLimitResult(allowed=True, remaining=limit - len(timestamps))

    def reset(self) -> None:
        """Forget every recorded event (used by tests and restarts)."""

        self._hits.clear()
