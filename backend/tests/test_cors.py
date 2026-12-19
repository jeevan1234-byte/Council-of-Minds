"""CORS behaviour for the React frontend."""

from __future__ import annotations

from app.core.config import Settings


def _cors_client(make_client, origins: str = "http://localhost:5173"):
    return make_client(
        settings=Settings(_env_file=None, cors_origins=origins, ai_timeout_seconds=5.0)
    )


def test_allowed_origin_receives_cors_header(make_client):
    client = _cors_client(make_client)

    response = client.get("/api/health", headers={"Origin": "http://localhost:5173"})

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"


def test_preflight_request_is_allowed(make_client):
    client = _cors_client(make_client)

    response = client.options(
        "/api/debate",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"
    assert "POST" in response.headers["access-control-allow-methods"]


def test_disallowed_origin_gets_no_cors_header(make_client):
    client = _cors_client(make_client)

    response = client.get("/api/health", headers={"Origin": "https://evil.example"})

    assert "access-control-allow-origin" not in response.headers


def test_multiple_origins_are_parsed(make_client):
    client = _cors_client(
        make_client, origins="http://localhost:3000, http://localhost:5173"
    )

    response = client.get("/api/health", headers={"Origin": "http://localhost:3000"})

    assert response.headers["access-control-allow-origin"] == "http://localhost:3000"
