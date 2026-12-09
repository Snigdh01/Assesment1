from datetime import date
from pathlib import Path
import json
import pytest

from worksphere_reports import (
    ReportProcessingError,
    process_csv_stream,
    write_csv_report,
    write_json_report,
)


def test_streaming_report_success_and_tenant_filter(tmp_path: Path) -> None:
    sample = (
        Path(__file__).resolve().parents[1]
        / "sample_data"
        / "task_activity_sample.csv"
    )
    summary = process_csv_stream(sample, as_of_date=date(2026, 12, 7))

    assert summary.processed_rows == 4
    assert summary.skipped_invalid_rows == 0
    assert set(summary.organizations.keys()) == {"org_acme", "org_northstar"}

    acme = summary.organizations["org_acme"]
    assert acme.total_tasks == 3
    assert acme.completed_tasks == 1
    assert acme.overdue_tasks == 1
    assert acme.overdue_task_ids == ["tsk_02"]
    assert acme.average_cycle_hours == 14.5

    json_out = tmp_path / "report.json"
    csv_out = tmp_path / "report.csv"
    write_json_report(summary, json_out)
    write_csv_report(summary, csv_out)

    parsed = json.loads(json_out.read_text(encoding="utf-8"))
    assert parsed["processed_rows"] == 4
    assert "org_acme" in csv_out.read_text(encoding="utf-8")

    # Tenant filter excludes other organizations
    filtered = process_csv_stream(
        sample, as_of_date=date(2026, 12, 7), organization_filter="org_acme"
    )
    assert list(filtered.organizations.keys()) == ["org_acme"]


def test_invalid_rows_are_skipped_without_crashing(tmp_path: Path) -> None:
    csv_file = tmp_path / "dirty.csv"
    csv_file.write_text(
        "task_id,organization_id,project_key,assignee,status,due_date,completed_at,cycle_hours\n"
        "t1,org_acme,ACME,Priya,done,2026-12-01,2026-12-01T10:00:00Z,5.0\n"
        "t2,,ACME,Priya,done,bad-date,,1.0\n"
        "t3,org_acme,ACME,Priya,invalid_status,2026-12-01,,-5\n",
        encoding="utf-8",
    )

    summary = process_csv_stream(csv_file, as_of_date=date(2026, 12, 7))
    assert summary.processed_rows == 1
    assert summary.skipped_invalid_rows == 2


def test_missing_file_raises_domain_error(tmp_path: Path) -> None:
    with pytest.raises(ReportProcessingError):
        process_csv_stream(tmp_path / "does_not_exist.csv")
