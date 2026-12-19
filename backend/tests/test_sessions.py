"""Session retrieval and persistence resilience tests."""

from __future__ import annotations

_BODY = {"decision": "Should I launch a startup with ₹50,000?"}


class _FailingGetRepository:
    async def save(self, session, *, context="", constraints=None) -> None:
        return None

    async def get(self, session_id: str):
        raise RuntimeError("database is down")


class _FailingSaveRepository:
    async def save(self, session, *, context="", constraints=None) -> None:
        raise RuntimeError("database is down")

    async def get(self, session_id: str):
        return None


def test_unknown_session_returns_404(client):
    response = client.get("/api/sessions/session-does-not-exist")

    assert response.status_code == 404
    assert response.json()["code"] == "session_not_found"


def test_malformed_session_id_returns_404(client):
    response = client.get("/api/sessions/not-a-session-id")

    assert response.status_code == 404
    assert response.json()["code"] == "session_not_found"


def test_saved_session_can_be_retrieved(make_client, engine_factory, memory_repository):
    client = make_client(engine_factory(), repository=memory_repository)

    created = client.post("/api/debate", json=_BODY).json()
    fetched = client.get(f"/api/sessions/{created['session_id']}").json()

    assert fetched == created


def test_persistence_failure_does_not_block_debate(make_client, engine_factory):
    client = make_client(engine_factory(), repository=_FailingSaveRepository())

    response = client.post("/api/debate", json=_BODY)

    assert response.status_code == 200
    assert response.json()["status"] == "completed"


def test_storage_failure_on_retrieval_returns_503(make_client, engine_factory):
    client = make_client(engine_factory(), repository=_FailingGetRepository())

    response = client.get("/api/sessions/session-abc123")

    assert response.status_code == 503
    assert response.json()["code"] == "persistence_unavailable"
