#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-./backups}"
POSTGRES_USER="${POSTGRES_USER:-worksphere}"
POSTGRES_DB="${POSTGRES_DB:-worksphere}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
OUT_FILE="${BACKUP_DIR}/worksphere_${TIMESTAMP}.dump"

mkdir -p "${BACKUP_DIR}"

echo "[backup] Dumping PostgreSQL database '${POSTGRES_DB}' to ${OUT_FILE}..."
docker compose exec -T postgres pg_dump -U "${POSTGRES_USER}" -Fc "${POSTGRES_DB}" > "${OUT_FILE}"

echo "[backup] Completed: ${OUT_FILE} ($(du -h "${OUT_FILE}" | cut -f1))"
