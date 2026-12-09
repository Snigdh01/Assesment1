from __future__ import annotations

from datetime import date
from typing import Literal

from pydantic import BaseModel, Field

TaskStatus = Literal["todo", "in_progress", "in_review", "done"]
HealthRating = Literal["healthy", "at_risk", "critical"]


class TaskMetricInput(BaseModel):
    task_id: str = Field(..., min_length=1)
    organization_id: str = Field(..., min_length=1)
    project_id: str = Field(..., min_length=1)
    project_key: str = Field(..., min_length=1)
    assignee: str = Field(..., min_length=1)
    status: TaskStatus
    due_date: date
    cycle_hours: float = Field(default=0.0, ge=0.0)


class DeliveryAnalyticsRequest(BaseModel):
    organization_id: str = Field(..., min_length=1)
    as_of_date: date
    tasks: list[TaskMetricInput] = Field(default_factory=list)


class ProjectHealthSummary(BaseModel):
    project_id: str
    project_key: str
    total_tasks: int
    completed_tasks: int
    overdue_tasks: int
    average_cycle_hours: float
    health: HealthRating


class AssigneeWorkload(BaseModel):
    assignee: str
    active_tasks: int
    completed_tasks: int


class DeliveryAnalyticsResponse(BaseModel):
    organization_id: str
    total_tasks: int
    completion_rate_percent: float
    average_cycle_hours: float
    projects: list[ProjectHealthSummary]
    workloads: list[AssigneeWorkload]
