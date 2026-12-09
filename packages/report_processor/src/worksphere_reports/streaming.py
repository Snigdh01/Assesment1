from __future__ import annotations

import csv
import json
from dataclasses import dataclass, field
from datetime import date, datetime
from pathlib import Path
from typing import Iterator

VALID_STATUSES = {"todo", "in_progress", "in_review", "done"}


class ReportProcessingError(Exception):
    """Raised when an input export cannot be opened or written safely."""


@dataclass(frozen=True)
class TaskActivityRecord:
    task_id: str
    organization_id: str
    project_key: str
    assignee: str
    status: str
    due_date: date
    completed_at: datetime | None
    cycle_hours: float


@dataclass
class OrgProductivityMetrics:
    organization_id: str
    total_tasks: int = 0
    completed_tasks: int = 0
    overdue_tasks: int = 0
    total_cycle_hours: float = 0.0
    cycle_count: int = 0
    assignee_loads: dict[str, int] = field(default_factory=dict)
    overdue_task_ids: list[str] = field(default_factory=list)

    @property
    def completion_rate(self) -> float:
        if self.total_tasks == 0:
            return 0.0
        return round((self.completed_tasks / self.total_tasks) * 100, 2)

    @property
    def average_cycle_hours(self) -> float:
        if self.cycle_count == 0:
            return 0.0
        return round(self.total_cycle_hours / self.cycle_count, 2)


@dataclass
class ReportSummary:
    as_of_date: date
    processed_rows: int
    skipped_invalid_rows: int
    organizations: dict[str, OrgProductivityMetrics]


def iter_task_records(
    csv_path: Path,
) -> Iterator[tuple[TaskActivityRecord | None, bool]]:
    """Yield validated TaskActivityRecord items row-by-row without loading the file into memory."""
    if not csv_path.exists() or not csv_path.is_file():
        raise ReportProcessingError(f"Export file not found: {csv_path}")

    try:
        with csv_path.open("r", encoding="utf-8", newline="") as handle:
            reader = csv.DictReader(handle)
            required = {
                "task_id",
                "organization_id",
                "project_key",
                "assignee",
                "status",
                "due_date",
                "completed_at",
                "cycle_hours",
            }
            if not reader.fieldnames or not required.issubset(set(reader.fieldnames)):
                raise ReportProcessingError(
                    "CSV export is missing one or more required columns."
                )

            for raw in reader:
                record = _parse_row(raw)
                yield (record, record is None)
    except OSError as exc:
        raise ReportProcessingError(f"Unable to read export file: {csv_path}") from exc


def _parse_row(raw: dict[str, str | None]) -> TaskActivityRecord | None:
    task_id = (raw.get("task_id") or "").strip()
    org_id = (raw.get("organization_id") or "").strip()
    project_key = (raw.get("project_key") or "").strip()
    assignee = (raw.get("assignee") or "").strip()
    status = (raw.get("status") or "").strip()
    due_raw = (raw.get("due_date") or "").strip()
    completed_raw = (raw.get("completed_at") or "").strip()
    cycle_raw = (raw.get("cycle_hours") or "0").strip()

    if not task_id or not org_id or not project_key or not assignee:
        return None
    if status not in VALID_STATUSES:
        return None

    try:
        due_date = date.fromisoformat(due_raw)
        completed_at = (
            datetime.fromisoformat(completed_raw.replace("Z", "+00:00"))
            if completed_raw
            else None
        )
        cycle_hours = float(cycle_raw)
        if cycle_hours < 0:
            return None
    except ValueError:
        return None

    return TaskActivityRecord(
        task_id=task_id,
        organization_id=org_id,
        project_key=project_key,
        assignee=assignee,
        status=status,
        due_date=due_date,
        completed_at=completed_at,
        cycle_hours=cycle_hours,
    )


def process_csv_stream(
    csv_path: Path,
    as_of_date: date | None = None,
    organization_filter: str | None = None,
) -> ReportSummary:
    """Aggregate productivity metrics & overdue work in O(organizations + assignees) memory."""
    reference_date = as_of_date or date.today()
    orgs: dict[str, OrgProductivityMetrics] = {}
    processed = 0
    invalid = 0

    for record, is_invalid in iter_task_records(csv_path):
        if is_invalid or record is None:
            invalid += 1
            continue
        if organization_filter and record.organization_id != organization_filter:
            continue

        processed += 1
        bucket = orgs.get(record.organization_id)
        if bucket is None:
            bucket = OrgProductivityMetrics(organization_id=record.organization_id)
            orgs[record.organization_id] = bucket

        bucket.total_tasks += 1
        bucket.assignee_loads[record.assignee] = (
            bucket.assignee_loads.get(record.assignee, 0) + 1
        )

        if record.status == "done":
            bucket.completed_tasks += 1
            if record.cycle_hours > 0:
                bucket.total_cycle_hours += record.cycle_hours
                bucket.cycle_count += 1
        elif record.due_date < reference_date:
            bucket.overdue_tasks += 1
            bucket.overdue_task_ids.append(record.task_id)

    return ReportSummary(
        as_of_date=reference_date,
        processed_rows=processed,
        skipped_invalid_rows=invalid,
        organizations=orgs,
    )


def write_json_report(summary: ReportSummary, output_path: Path) -> None:
    payload = {
        "as_of_date": summary.as_of_date.isoformat(),
        "processed_rows": summary.processed_rows,
        "skipped_invalid_rows": summary.skipped_invalid_rows,
        "organizations": [
            {
                "organization_id": org.organization_id,
                "total_tasks": org.total_tasks,
                "completed_tasks": org.completed_tasks,
                "overdue_tasks": org.overdue_tasks,
                "completion_rate_percent": org.completion_rate,
                "average_cycle_hours": org.average_cycle_hours,
                "overdue_task_ids": org.overdue_task_ids,
                "assignee_loads": org.assignee_loads,
            }
            for org in summary.organizations.values()
        ],
    }
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")


def write_csv_report(summary: ReportSummary, output_path: Path) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with output_path.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.writer(handle)
        writer.writerow(
            [
                "organization_id",
                "total_tasks",
                "completed_tasks",
                "overdue_tasks",
                "completion_rate_percent",
                "average_cycle_hours",
            ]
        )
        for org in summary.organizations.values():
            writer.writerow(
                [
                    org.organization_id,
                    org.total_tasks,
                    org.completed_tasks,
                    org.overdue_tasks,
                    org.completion_rate,
                    org.average_cycle_hours,
                ]
            )
