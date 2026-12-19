"""Shared pytest fixtures for the backend test suite."""

from __future__ import annotations

import time
from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app
from app.repositories.memory import InMemorySessionRepository
from app.services.council import CouncilService

_DEFAULT = object()


def sample_engine_payload() -> dict[str, Any]:
    return {
        "agents": [
            {
                "name": "The Optimist",
                "role": "optimist",
                "stance": "support",
                "argument": "There is a real opening and the downside is small.",
                "confidence": 0.81,
                "key_points": ["Low downside", "Fast learning"],
            },
            {
                "name": "The Critic",
                "role": "critic",
                "stance": "oppose",
                "argument": "The assumption that customers will pay is untested.",
                "confidence": 0.72,
                "key_points": ["No evidence yet"],
            },
            {
                "name": "The Scientist",
                "role": "scientist",
                "stance": "neutral",
                "argument": "Run a measurable test before scaling.",
                "confidence": 0.68,
                "key_points": ["Define a metric"],
            },
            {
                "name": "The Economist",
                "role": "economist",
                "stance": "mixed",
                "argument": "Keep a reserve and cap the downside.",
                "confidence": 0.75,
                "key_points": ["Opportunity cost"],
            },
            {
                "name": "The Strategist",
                "role": "strategist",
                "stance": "mixed",
                "argument": "Prefer reversible moves while evidence is thin.",
                "confidence": 0.79,
                "key_points": ["Keep options open"],
            },
        ],
        "debate": [
            {
                "round": 1,
                "speaker": "The Optimist",
                "message": "The upside is worth testing.",
                "kind": "opening",
            },
            {
                "round": 2,
                "speaker": "The Critic",
                "target": "The Optimist",
                "message": "You are not pricing the failure case.",
                "kind": "challenge",
            },
            {
                "round": 3,
                "speaker": "The Strategist",
                "message": "Stage the commitment.",
                "kind": "synthesis",
            },
        ],
        "verdict": {
            "recommendation": "Run a small pilot before committing the full budget.",
            "confidence": 0.66,
            "summary": "The upside is real but the evidence is thin.",
            "key_reasons": ["Cheap to test", "Budget is the binding constraint"],
            "dissent": "The Optimist would commit sooner.",
            "next_steps": ["Define one hypothesis", "Cap the pilot"],
        },
    }


class FakeEngine:
    """Configurable sync engine double that records its calls."""

    def __init__(
        self,
        result: Any = _DEFAULT,
        *,
        error: Exception | None = None,
        delay: float = 0.0,
    ) -> None:
        self.result = sample_engine_payload() if result is _DEFAULT else result
        self.error = error
        self.delay = delay
        self.calls: list[dict[str, Any]] = []

    def __call__(
        self,
        decision: str,
        context: str = "",
        constraints: list[str] | None = None,
    ) -> Any:
        self.calls.append(
            {"decision": decision, "context": context, "constraints": constraints}
        )
        if self.delay:
            time.sleep(self.delay)
        if self.error is not None:
            raise self.error
        return self.result


@pytest.fixture
def payload() -> dict[str, Any]:
    return sample_engine_payload()


@pytest.fixture
def engine_factory():
    return FakeEngine


@pytest.fixture
def make_client():
    def _make(
        engine=None,
        *,
        settings: Settings | None = None,
        repository=None,
    ) -> TestClient:
        settings = settings or Settings(_env_file=None, ai_timeout_seconds=5.0)
        service = CouncilService(
            settings=settings,
            engine=engine,
            repository=repository,
        )
        app = create_app(settings=settings, council_service=service)
        return TestClient(app)

    return _make


@pytest.fixture
def client(make_client, engine_factory) -> TestClient:
    return make_client(engine_factory())


@pytest.fixture
def memory_repository() -> InMemorySessionRepository:
    return InMemorySessionRepository()
