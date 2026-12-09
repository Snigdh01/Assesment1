from __future__ import annotations

import csv
import tempfile
import time
import tracemalloc
from datetime import date
from pathlib import Path

from worksphere_reports import process_csv_stream


def run_benchmark(row_count: int = 50_000) -> dict[str, float | int]:
    with tempfile.TemporaryDirectory() as tmp:
        csv_file = Path(tmp) / "large_export.csv"
        with csv_file.open("w", encoding="utf-8", newline="") as handle:
            writer = csv.writer(handle)
            writer.writerow(
                [
                    "task_id",
                    "organization_id",
                    "project_key",
                    "assignee",
                    "status",
                    "due_date",
                    "completed_at",
                    "cycle_hours",
                ]
            )
            for idx in range(row_count):
                org = "org_acme" if idx % 2 == 0 else "org_northstar"
                status = "done" if idx % 3 == 0 else "in_progress"
                completed = "2026-12-01T12:00:00Z" if status == "done" else ""
                cycle = "8.5" if status == "done" else "0"
                writer.writerow(
                    [
                        f"tsk_{idx}",
                        org,
                        "ACME",
                        f"User_{idx % 10}",
                        status,
                        "2026-12-02",
                        completed,
                        cycle,
                    ]
                )

        tracemalloc.start()
        started = time.perf_counter()
        summary = process_csv_stream(csv_file, as_of_date=date(2026, 12, 7))
        elapsed = time.perf_counter() - started
        _, peak_bytes = tracemalloc.get_traced_memory()
        tracemalloc.stop()

        return {
            "rows": summary.processed_rows,
            "elapsed_seconds": round(elapsed, 4),
            "peak_memory_kb": round(peak_bytes / 1024, 2),
        }


if __name__ == "__main__":
    print(run_benchmark())
