#!/usr/bin/env bash
set -euo pipefail

DUMP_FILE="${1:-}"
if [ -z "${DUMP_FILE}" ] || [ ! -f "${DUMP_FILE}" ]; then
  echo "Usage: $0 <path-to-backup.dump>"
  exit 1
fi

POSTGRES_USER="${POSTGRES_USER:-worksphere}"
VERIFY_DB="${VERIFY_DB:-worksphere_restore_verify}"

echo "[restore] Recreating verification database '${VERIFY_DB}'..."
docker compose exec -T postgres dropdb -U "${POSTGRES_USER}" --if-exists "${VERIFY_DB}"
docker compose exec -T postgres createdb -U "${POSTGRES_USER}" "${VERIFY_DB}"

echo "[restore] Restoring ${DUMP_FILE} into '${VERIFY_DB}'..."
docker compose exec -T postgres pg_restore -U "${POSTGRES_USER}" -d "${VERIFY_DB}" < "${DUMP_FILE}"

echo "[restore] Verifying core table row counts..."
docker compose exec -T postgres psql -U "${POSTGRES_USER}" -d "${VERIFY_DB}" -c \
  "SELECT 'organizations' AS tbl, count(*) FROM organizations UNION ALL SELECT 'tasks', count(*) FROM tasks;"

echo "[restore] Verification passed."
