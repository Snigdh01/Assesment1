from __future__ import annotations

import httpx
import pytest
from httpx import ASGITransport

from app.main import app

DEV_TOKEN = "worksphere-dev-service-token-change-me"


@pytest.mark.anyio
async def test_health_and_readiness() -> None:
    transport = ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        health = await client.get("/health")
        assert health.status_code == 200
        assert health.json()["status"] == "ok"

        ready = await client.get("/ready")
        assert ready.status_code == 200
        assert ready.json()["status"] == "ready"


@pytest.mark.anyio
async def test_service_auth_enforcement() -> None:
    transport = ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        missing = await client.post(
            "/api/v1/analytics/delivery",
            json={"organization_id": "org_acme", "as_of_date": "2026-12-07", "tasks": []},
        )
        assert missing.status_code == 401

        wrong = await client.post(
            "/api/v1/analytics/delivery",
            headers={"X-Service-Token": "wrong-token"},
            json={"organization_id": "org_acme", "as_of_date": "2026-12-07", "tasks": []},
        )
        assert wrong.status_code == 403


@pytest.mark.anyio
async def test_delivery_analytics_success_and_validation() -> None:
    transport = ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        ok_res = await client.post(
            "/api/v1/analytics/delivery",
            headers={"X-Service-Token": DEV_TOKEN},
            json={
                "organization_id": "org_acme",
                "as_of_date": "2026-12-07",
                "tasks": [
                    {
                        "task_id": "t1",
                        "organization_id": "org_acme",
                        "project_id": "p1",
                        "project_key": "ACME",
                        "assignee": "Priya",
                        "status": "done",
                        "due_date": "2026-12-01",
                        "cycle_hours": 12.0,
                    },
                    {
                        "task_id": "t2",
                        "organization_id": "org_acme",
                        "project_id": "p1",
                        "project_key": "ACME",
                        "assignee": "Priya",
                        "status": "in_progress",
                        "due_date": "2026-12-02",
                        "cycle_hours": 0.0,
                    },
                ],
            },
        )
        assert ok_res.status_code == 200
        data = ok_res.json()
        assert data["total_tasks"] == 2
        assert data["completion_rate_percent"] == 50.0
        assert data["average_cycle_hours"] == 12.0
        assert data["projects"][0]["health"] == "critical"

        # Invalid negative cycle_hours -> 422
        bad_res = await client.post(
            "/api/v1/analytics/delivery",
            headers={"X-Service-Token": DEV_TOKEN},
            json={
                "organization_id": "org_acme",
                "as_of_date": "2026-12-07",
                "tasks": [
                    {
                        "task_id": "t1",
                        "organization_id": "org_acme",
                        "project_id": "p1",
                        "project_key": "ACME",
                        "assignee": "Priya",
                        "status": "done",
                        "due_date": "2026-12-01",
                        "cycle_hours": -4.0,
                    }
                ],
            },
        )
        assert bad_res.status_code == 422


@pytest.mark.anyio
async def test_rejects_cross_tenant_batch() -> None:
    transport = ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/api/v1/analytics/delivery",
            headers={"X-Service-Token": DEV_TOKEN},
            json={
                "organization_id": "org_acme",
                "as_of_date": "2026-12-07",
                "tasks": [
                    {
                        "task_id": "t_north",
                        "organization_id": "org_northstar",
                        "project_id": "p_n",
                        "project_key": "NSLB",
                        "assignee": "Hannah",
                        "status": "todo",
                        "due_date": "2026-12-20",
                    }
                ],
            },
        )
        assert res.status_code == 403
