"""AI integration failure-mode tests."""

from __future__ import annotations

import asyncio

import pytest

from app.core.config import Settings

_BODY = {"decision": "Should I launch a startup with ₹50,000?"}


def test_engine_exception_returns_502(make_client, engine_factory):
    client = make_client(engine_factory(error=RuntimeError("engine exploded")))

    response = client.post("/api/debate", json=_BODY)

    assert response.status_code == 502
    payload = response.json()
    assert payload["code"] == "ai_failure"
    assert "failed" in payload["detail"].lower()


@pytest.mark.parametrize(
    "bad_result",
    [
        {},
        {"agents": [], "verdict": {"recommendation": "Go", "summary": "Go"}},
        {"agents": "not-a-list", "verdict": {"recommendation": "Go"}},
        {
            "agents": [
                {
                    "name": "Mystery",
                    "role": "astrologer",
                    "argument": "The stars say yes.",
                    "confidence": 0.5,
                }
            ],
            "verdict": {"recommendation": "Go"},
        },
        {
            "agents": [
                {
                    "name": "Optimist",
                    "role": "optimist",
                    "argument": "Upside.",
                    "confidence": 0.5,
                }
            ],
            "verdict": {},
        },
        "not-a-mapping",
    ],
)
def test_invalid_engine_output_returns_502(make_client, engine_factory, bad_result):
    client = make_client(engine_factory(bad_result))

    response = client.post("/api/debate", json=_BODY)

    assert response.status_code == 502
    assert response.json()["code"] == "invalid_ai_response"


def test_engine_timeout_returns_504(make_client, engine_factory):
    settings = Settings(_env_file=None, ai_timeout_seconds=0.05)
    client = make_client(engine_factory(delay=0.25), settings=settings)

    response = client.post("/api/debate", json=_BODY)

    assert response.status_code == 504
    assert response.json()["code"] == "ai_timeout"


def test_engine_raising_asyncio_timeout_returns_504(make_client, engine_factory):
    # Regression: on Python 3.10 asyncio.TimeoutError is not the builtin
    # TimeoutError, so the service must catch both.
    client = make_client(engine_factory(error=asyncio.TimeoutError()))

    response = client.post("/api/debate", json=_BODY)

    assert response.status_code == 504
    assert response.json()["code"] == "ai_timeout"


def test_missing_engine_module_returns_503(make_client):
    settings = Settings(
        _env_file=None,
        ai_engine_module="module_that_does_not_exist_xyz",
        ai_timeout_seconds=5.0,
    )
    client = make_client(engine=None, settings=settings)

    response = client.post("/api/debate", json=_BODY)

    assert response.status_code == 503
    assert response.json()["code"] == "ai_unavailable"


def test_missing_engine_attribute_returns_503(make_client):
    settings = Settings(
        _env_file=None,
        ai_engine_module="json",
        ai_engine_attr="run_council",
        ai_timeout_seconds=5.0,
    )
    client = make_client(engine=None, settings=settings)

    response = client.post("/api/debate", json=_BODY)

    assert response.status_code == 503
    assert response.json()["code"] == "ai_unavailable"


def test_non_callable_engine_attribute_returns_503(make_client):
    settings = Settings(
        _env_file=None,
        ai_engine_module="json",
        ai_engine_attr="__name__",
        ai_timeout_seconds=5.0,
    )
    client = make_client(engine=None, settings=settings)

    response = client.post("/api/debate", json=_BODY)

    assert response.status_code == 503
    assert response.json()["code"] == "ai_unavailable"


def test_engine_unavailable_does_not_break_health(make_client):
    settings = Settings(
        _env_file=None,
        ai_engine_module="module_that_does_not_exist_xyz",
        ai_timeout_seconds=5.0,
    )
    client = make_client(engine=None, settings=settings)

    assert client.get("/api/health").json() == {"status": "healthy"}
