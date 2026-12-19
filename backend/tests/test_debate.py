"""Debate endpoint happy-path tests."""

from __future__ import annotations

from app.core.config import Settings


def _debate_body() -> dict:
    return {
        "decision": "Should I launch a startup with ₹50,000?",
        "context": "I am a college student.",
        "constraints": ["Limited budget"],
    }


def test_debate_returns_validated_contract(client):
    response = client.post("/api/debate", json=_debate_body())

    assert response.status_code == 200
    body = response.json()

    assert body["session_id"].startswith("session-")
    assert body["status"] == "completed"
    assert body["decision"] == _debate_body()["decision"]
    assert len(body["agents"]) == 5
    assert {agent["role"] for agent in body["agents"]} == {
        "optimist",
        "critic",
        "scientist",
        "economist",
        "strategist",
    }
    assert body["debate"]
    assert body["verdict"]["recommendation"]
    assert 0 <= body["verdict"]["confidence"] <= 1
    assert body["created_at"]

    for agent in body["agents"]:
        assert 0 <= agent["confidence"] <= 1
        assert agent["argument"]


def test_debate_passes_context_and_constraints_to_engine(make_client, engine_factory):
    engine = engine_factory()
    client = make_client(engine)

    client.post("/api/debate", json=_debate_body())

    assert engine.calls == [
        {
            "decision": "Should I launch a startup with ₹50,000?",
            "context": "I am a college student.",
            "constraints": ["Limited budget"],
        }
    ]


def test_debate_defaults_context_and_constraints(make_client, engine_factory):
    engine = engine_factory()
    client = make_client(engine)

    response = client.post("/api/debate", json={"decision": "Should I buy a laptop?"})

    assert response.status_code == 200
    assert engine.calls[0]["context"] == ""
    assert engine.calls[0]["constraints"] == []


def test_debate_generates_unique_session_ids(make_client, engine_factory):
    client = make_client(engine_factory())

    first = client.post("/api/debate", json=_debate_body()).json()["session_id"]
    second = client.post("/api/debate", json=_debate_body()).json()["session_id"]

    assert first != second


def test_debate_normalises_engine_aliases(make_client, engine_factory):
    engine = engine_factory(
        {
            "agents": [
                {
                    "name": "Optimist",
                    "persona": "optimist",
                    "position": "positive",
                    "content": "The upside is worth testing.",
                    "confidence": "high",
                    "points": ["Cheap test"],
                }
            ],
            "debate": [
                {"agent": "Optimist", "content": "Opening view.", "type": "open"}
            ],
            "verdict": {
                "decision": "Run the pilot.",
                "confidence": 80,
                "reasoning": "Cheap and reversible.",
                "reasons": "Low cost",
                "actions": ["Set a review date"],
            },
        }
    )
    client = make_client(engine)

    response = client.post("/api/debate", json=_debate_body())

    assert response.status_code == 200
    body = response.json()
    agent = body["agents"][0]
    assert agent["role"] == "optimist"
    assert agent["stance"] == "support"
    assert agent["confidence"] == 0.85
    assert agent["key_points"] == ["Cheap test"]
    assert body["debate"][0]["kind"] == "opening"
    assert body["verdict"]["confidence"] == 0.8
    assert body["verdict"]["key_reasons"] == ["Low cost"]
    assert body["verdict"]["next_steps"] == ["Set a review date"]


def test_debate_persists_and_retrieves_session(make_client, engine_factory, memory_repository):
    client = make_client(engine_factory(), repository=memory_repository)

    created = client.post("/api/debate", json=_debate_body()).json()
    fetched = client.get(f"/api/sessions/{created['session_id']}")

    assert fetched.status_code == 200
    assert fetched.json()["session_id"] == created["session_id"]
    assert fetched.json()["verdict"] == created["verdict"]


def test_debate_works_without_repository(make_client, engine_factory):
    client = make_client(engine_factory(), repository=None)

    created = client.post("/api/debate", json=_debate_body()).json()
    fetched = client.get(f"/api/sessions/{created['session_id']}")

    assert fetched.status_code == 404


def test_debate_respects_custom_api_prefix(make_client, engine_factory):
    settings = Settings(_env_file=None, api_prefix="/v1", ai_timeout_seconds=5.0)
    client = make_client(engine_factory(), settings=settings)

    assert client.get("/v1/health").json() == {"status": "healthy"}
    assert client.post("/v1/debate", json=_debate_body()).status_code == 200
