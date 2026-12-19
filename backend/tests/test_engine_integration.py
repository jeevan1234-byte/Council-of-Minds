"""Integration tests for engine resolution and supported engine return types.

Member 1's engine is imported from ``AI_ENGINE_MODULE`` at runtime, and the
adapter promises to accept a plain mapping, a Pydantic model or an async
callable. These tests exercise those paths without touching the real engine.
"""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel

from app.core.config import Settings

_BODY = {"decision": "Should I launch a startup with ₹50,000?"}


def test_engine_is_imported_from_configured_module(make_client):
    settings = Settings(
        _env_file=None,
        ai_engine_module="app.services.stub_engine",
        ai_engine_attr="run_council",
        ai_timeout_seconds=5.0,
    )
    client = make_client(engine=None, settings=settings)

    response = client.post("/api/debate", json=_BODY)

    assert response.status_code == 200
    body = response.json()
    assert len(body["agents"]) == 5
    assert body["verdict"]["recommendation"]


def test_engine_may_return_a_pydantic_model(make_client, payload):
    class EngineResult(BaseModel):
        agents: list[Any]
        debate: list[Any]
        verdict: Any

    client = make_client(lambda *args, **kwargs: EngineResult(**payload))

    response = client.post("/api/debate", json=_BODY)

    assert response.status_code == 200
    assert len(response.json()["agents"]) == 5


def test_async_engine_is_supported(make_client, payload):
    async def async_engine(
        decision: str,
        context: str = "",
        constraints: list[str] | None = None,
    ) -> dict[str, Any]:
        return payload

    client = make_client(async_engine)

    response = client.post("/api/debate", json=_BODY)

    assert response.status_code == 200
    assert response.json()["status"] == "completed"
