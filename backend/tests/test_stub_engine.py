"""The shipped development stub must satisfy the same contract as the real engine."""

from __future__ import annotations

from app.services.stub_engine import run_council


def test_stub_engine_returns_contract_shape():
    result = run_council(
        "Should I launch a startup with ₹50,000?",
        context="I am a college student.",
        constraints=["Limited budget"],
    )

    assert isinstance(result, dict)
    assert len(result["agents"]) == 5
    assert {agent["role"] for agent in result["agents"]} == {
        "optimist",
        "critic",
        "scientist",
        "economist",
        "strategist",
    }
    assert result["debate"]
    assert result["verdict"]["recommendation"]
    assert result["verdict"]["next_steps"]


def test_stub_engine_handles_empty_context_and_constraints():
    result = run_council("Should I buy a laptop?")

    assert len(result["agents"]) == 5
    assert result["verdict"]["recommendation"]


def test_stub_engine_runs_end_to_end_through_the_api(make_client):
    client = make_client(run_council)

    response = client.post(
        "/api/debate",
        json={
            "decision": "Should I launch a startup with ₹50,000?",
            "context": "I am a college student.",
            "constraints": ["Limited budget"],
        },
    )

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "completed"
    assert len(body["agents"]) == 5
    assert body["verdict"]["recommendation"]
