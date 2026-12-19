"""Agent registry and exports."""

from __future__ import annotations

from .base import BaseAgent, resolve_agent_reference
from .critic import CriticAgent
from .economist import EconomistAgent
from .optimist import OptimistAgent
from .registry import build_agents
from .scientist import ScientistAgent
from .strategist import StrategistAgent

__all__ = [
    "BaseAgent",
    "CriticAgent",
    "EconomistAgent",
    "OptimistAgent",
    "ScientistAgent",
    "StrategistAgent",
    "build_agents",
    "resolve_agent_reference",
]
