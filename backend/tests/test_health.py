"""Health and service metadata tests."""

from __future__ import annotations


def test_health_returns_healthy(client):
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "healthy"}


def test_root_describes_service(client):
    response = client.get("/")

    assert response.status_code == 200
    body = response.json()
    assert body["health"] == "/api/health"
    assert body["docs"] == "/docs"


def test_openapi_exposes_required_endpoints(client):
    spec = client.get("/openapi.json").json()

    assert "/api/health" in spec["paths"]
    assert "/api/debate" in spec["paths"]
    assert "get" in spec["paths"]["/api/health"]
    assert "post" in spec["paths"]["/api/debate"]


def test_unknown_route_uses_error_envelope(client):
    response = client.get("/api/does-not-exist")

    assert response.status_code == 404
    assert response.json()["code"] == "not_found"
