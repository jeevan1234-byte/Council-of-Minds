"""Tests for request ids and in-process rate limiting."""

from __future__ import annotations

import pytest

from app.core.config import Settings
from app.core.rate_limit import SlidingWindowRateLimiter

_BODY = {"decision": "Should I launch a startup with ₹50,000?"}


def _settings(**overrides) -> Settings:
    return Settings(_env_file=None, ai_timeout_seconds=5.0, **overrides)


# -- request ids -----------------------------------------------------------


def test_request_id_is_generated(client):
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.headers["x-request-id"]
    assert len(response.headers["x-request-id"]) == 32


def test_client_request_id_is_echoed(client):
    response = client.get("/api/health", headers={"X-Request-ID": "demo-request-1"})

    assert response.headers["x-request-id"] == "demo-request-1"


def test_unsafe_request_id_is_replaced(client):
    response = client.get("/api/health", headers={"X-Request-ID": "bad id <script>"})

    assert response.headers["x-request-id"] != "bad id <script>"
    assert len(response.headers["x-request-id"]) == 32


def test_request_id_is_present_on_error_responses(client):
    response = client.post("/api/debate", json={})

    assert response.status_code == 422
    assert response.headers["x-request-id"]


def test_request_id_is_present_on_rate_limited_responses(make_client, engine_factory):
    client = make_client(
        engine_factory(), settings=_settings(rate_limit_debate_requests=1)
    )

    assert client.post("/api/debate", json=_BODY).status_code == 200
    limited = client.post("/api/debate", json=_BODY)

    assert limited.status_code == 429
    assert limited.headers["x-request-id"]


# -- rate limiting ---------------------------------------------------------


def test_debate_rate_limit_returns_429(make_client, engine_factory):
    client = make_client(
        engine_factory(),
        settings=_settings(rate_limit_debate_requests=2, rate_limit_requests=1000),
    )

    assert client.post("/api/debate", json=_BODY).status_code == 200
    assert client.post("/api/debate", json=_BODY).status_code == 200
    limited = client.post("/api/debate", json=_BODY)

    assert limited.status_code == 429
    payload = limited.json()
    assert payload["code"] == "rate_limited"
    assert payload["details"]["retry_after_seconds"] >= 1
    assert int(limited.headers["retry-after"]) >= 1


def test_allowed_response_exposes_rate_limit_headers(make_client, engine_factory):
    client = make_client(
        engine_factory(), settings=_settings(rate_limit_debate_requests=5)
    )

    response = client.post("/api/debate", json=_BODY)

    assert response.headers["x-ratelimit-limit"] == "5"
    assert response.headers["x-ratelimit-remaining"] == "4"


def test_general_and_debate_buckets_are_independent(make_client, engine_factory):
    client = make_client(
        engine_factory(),
        settings=_settings(rate_limit_requests=2, rate_limit_debate_requests=100),
    )

    assert client.get("/api/health").status_code == 200
    assert client.get("/api/health").status_code == 200
    assert client.get("/api/health").status_code == 429
    assert client.post("/api/debate", json=_BODY).status_code == 200


def test_rate_limit_can_be_disabled(make_client, engine_factory):
    client = make_client(
        engine_factory(),
        settings=_settings(
            rate_limit_enabled=False,
            rate_limit_requests=1,
            rate_limit_debate_requests=1,
        ),
    )

    for _ in range(3):
        assert client.get("/api/health").status_code == 200
        assert client.post("/api/debate", json=_BODY).status_code == 200


def test_cors_headers_survive_rate_limited_responses(make_client, engine_factory):
    settings = _settings(
        rate_limit_debate_requests=1,
        cors_origins="http://localhost:5173",
    )
    client = make_client(engine_factory(), settings=settings)
    headers = {"Origin": "http://localhost:5173"}

    assert client.post("/api/debate", json=_BODY, headers=headers).status_code == 200
    limited = client.post("/api/debate", json=_BODY, headers=headers)

    assert limited.status_code == 429
    assert limited.headers["access-control-allow-origin"] == "http://localhost:5173"


# -- limiter unit tests -----------------------------------------------------


def test_limiter_allows_up_to_limit_then_blocks():
    limiter = SlidingWindowRateLimiter()

    assert limiter.hit("k", 2, 10, now=0).allowed
    assert limiter.hit("k", 2, 10, now=1).allowed
    blocked = limiter.hit("k", 2, 10, now=2)

    assert not blocked.allowed
    assert blocked.retry_after == pytest.approx(8.0)


def test_limiter_window_expires():
    limiter = SlidingWindowRateLimiter()

    assert limiter.hit("k", 1, 10, now=0).allowed
    assert not limiter.hit("k", 1, 10, now=5).allowed
    assert limiter.hit("k", 1, 10, now=10.5).allowed


def test_limiter_keys_are_isolated():
    limiter = SlidingWindowRateLimiter()

    assert limiter.hit("a", 1, 10, now=0).allowed
    assert limiter.hit("b", 1, 10, now=0).allowed
    assert not limiter.hit("a", 1, 10, now=0).allowed


def test_limiter_non_positive_limit_blocks():
    limiter = SlidingWindowRateLimiter()

    result = limiter.hit("k", 0, 10, now=0)

    assert not result.allowed
    assert result.retry_after == 10
