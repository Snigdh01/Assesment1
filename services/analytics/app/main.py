from __future__ import annotations

import hmac
import os
import uuid
from collections import defaultdict

from fastapi import Depends, FastAPI, Header, HTTPException, Request, status

from app.schemas import (
    AssigneeWorkload,
    DeliveryAnalyticsRequest,
    DeliveryAnalyticsResponse,
    HealthRating,
    ProjectHealthSummary,
)

app = FastAPI(
    title="WorkSphere Analytics Service",
    version="1.0.0",
    description="FastAPI service for project health, workload, cycle-time, and delivery analytics (Assessment 06 & 13).",
)


def _get_service_token() -> str:
    configured = os.getenv("ANALYTICS_SERVICE_TOKEN")
    if configured and len(configured) >= 16:
        return configured
    if os.getenv("ENVIRONMENT") == "production":
        raise RuntimeError("ANALYTICS_SERVICE_TOKEN must be set in production.")
    return "worksphere-dev-service-token-change-me"


def verify_service_token(
    x_service_token: str | None = Header(default=None),
) -> str:
    if not x_service_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "MISSING_SERVICE_TOKEN", "message": "X-Service-Token header is required."},
        )
    expected = _get_service_token()
    if not hmac.compare_digest(x_service_token, expected):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": "INVALID_SERVICE_TOKEN", "message": "Invalid service credentials."},
        )
    return x_service_token


@app.middleware("http")
async def attach_request_id(request: Request, call_next):
    request_id = request.headers.get("x-request-id") or str(uuid.uuid4())
    response = await call_next(request)
    response.headers["x-request-id"] = request_id
    return response


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok", "service": "worksphere-analytics"}


@app.get("/ready")
async def ready() -> dict[str, str]:
    return {"status": "ready", "service": "worksphere-analytics"}


def _rate_project_health(total: int, overdue: int) -> HealthRating:
    if total == 0 or overdue == 0:
        return "healthy"
    ratio = overdue / total
    if ratio >= 0.4:
        return "critical"
    return "at_risk"


@app.post(
    "/api/v1/analytics/delivery",
    response_model=DeliveryAnalyticsResponse,
)
async def compute_delivery_analytics(
    payload: DeliveryAnalyticsRequest,
    _token: str = Depends(verify_service_token),
) -> DeliveryAnalyticsResponse:
    # Enforce tenant boundary: reject mixed-tenant batches immediately.
    for task in payload.tasks:
        if task.organization_id != payload.organization_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "code": "TENANT_MISMATCH",
                    "message": "Analytics batch contains tasks belonging to a different organization.",
                },
            )

    total = len(payload.tasks)
    completed = 0
    cycle_sum = 0.0
    cycle_count = 0

    project_buckets: dict[str, dict] = {}
    workload_buckets: dict[str, dict[str, int]] = defaultdict(
        lambda: {"active": 0, "completed": 0}
    )

    for task in payload.tasks:
        pb = project_buckets.setdefault(
            task.project_id,
            {
                "project_key": task.project_key,
                "total": 0,
                "completed": 0,
                "overdue": 0,
                "cycle_sum": 0.0,
                "cycle_count": 0,
            },
        )
        pb["total"] += 1

        if task.status == "done":
            completed += 1
            pb["completed"] += 1
            workload_buckets[task.assignee]["completed"] += 1
            if task.cycle_hours > 0:
                cycle_sum += task.cycle_hours
                cycle_count += 1
                pb["cycle_sum"] += task.cycle_hours
                pb["cycle_count"] += 1
        else:
            workload_buckets[task.assignee]["active"] += 1
            if task.due_date < payload.as_of_date:
                pb["overdue"] += 1

    projects = [
        ProjectHealthSummary(
            project_id=pid,
            project_key=data["project_key"],
            total_tasks=data["total"],
            completed_tasks=data["completed"],
            overdue_tasks=data["overdue"],
            average_cycle_hours=(
                round(data["cycle_sum"] / data["cycle_count"], 2)
                if data["cycle_count"] > 0
                else 0.0
            ),
            health=_rate_project_health(data["total"], data["overdue"]),
        )
        for pid, data in project_buckets.items()
    ]

    workloads = [
        AssigneeWorkload(
            assignee=assignee,
            active_tasks=counts["active"],
            completed_tasks=counts["completed"],
        )
        for assignee, counts in sorted(workload_buckets.items())
    ]

    return DeliveryAnalyticsResponse(
        organization_id=payload.organization_id,
        total_tasks=total,
        completion_rate_percent=round((completed / total) * 100, 2) if total > 0 else 0.0,
        average_cycle_hours=round(cycle_sum / cycle_count, 2) if cycle_count > 0 else 0.0,
        projects=projects,
        workloads=workloads,
    )
