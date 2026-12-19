"""Builds the five-member Council of Minds in canonical order."""

from __future__ import annotations

from .base import BaseAgent
from .critic import CriticAgent
from .economist import EconomistAgent
from .optimist import OptimistAgent
from .scientist import ScientistAgent
from .strategist import StrategistAgent


def build_agents() -> list[BaseAgent]:
    """Return fresh instances of all five specialised agents."""

    return [
        OptimistAgent(),
        CriticAgent(),
        ScientistAgent(),
        EconomistAgent(),
        StrategistAgent(),
    ]
