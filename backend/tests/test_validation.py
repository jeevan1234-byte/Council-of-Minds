"""Request validation tests for the debate endpoint."""

from __future__ import annotations

import pytest


@pytest.mark.parametrize(
    "body",
    [
        {},
        {"decision": "no"},
        {"decision": "     "},
        {"decision": 123},
        {"decision": "A valid decision", "context": "x" * 5001},
        {"decision": "A valid decision", "constraints": "not-a-list"},
        {"decision": "A valid decision", "constraints": [f"constraint {i}" for i in range(11)]},
        {"decision": "A valid decision", "constraints": ["x" * 201]},
    ],
)
def test_invalid_debate_requests_return_422(client, body):
    response = client.post("/api/debate", json=body)

    assert response.status_code == 422
    payload = response.json()
    assert payload["code"] == "validation_error"
    assert payload["detail"] == "Request validation failed."
    assert isinstance(payload["details"], list)
    assert payload["details"]


def test_malformed_json_returns_422_envelope(client):
    response = client.post(
        "/api/debate",
        content="{not valid json",
        headers={"Content-Type": "application/json"},
    )

    assert response.status_code == 422
    assert response.json()["code"] == "validation_error"


def test_blank_constraints_are_dropped(make_client, engine_factory):
    engine = engine_factory()
    client = make_client(engine)

    response = client.post(
        "/api/debate",
        json={"decision": "A valid decision", "constraints": ["  ", "Real limit", ""]},
    )

    assert response.status_code == 200
    assert engine.calls[0]["constraints"] == ["Real limit"]


def test_unknown_request_fields_are_ignored(client):
    response = client.post(
        "/api/debate",
        json={"decision": "A valid decision", "unexpected": True},
    )

    assert response.status_code == 200
