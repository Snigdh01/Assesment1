# WorkSphere Architecture & Incident Response (Assessments 01–15)

## 1. System Architecture

WorkSphere separates concerns across four deployable units and two data stores:

```mermaid
flowchart LR
    User["Browser / Client"] --> Proxy["HTTPS Reverse Proxy"]
    Proxy --> Web["Next.js App Router (apps/web)"]
    Proxy --> Api["Express Core API (apps/api)"]
    Web --> Api
    Api --> PG[("PostgreSQL (System of Record)")]
    Api --> Redis[("Redis (Cache & Job Queue)")]
    Api --> Analytics["FastAPI Analytics (services/analytics)"]
    Reports["Python Streaming Package (packages/report_processor)"] --> PG
```

## 2. Service Boundaries & Data Ownership

| Service / Package | Location | Authoritative Responsibility |
| :--- | :--- | :--- |
| **Next.js Frontend** | `apps/web` | Role-based SSR/CSR UI (`platform_admin`, `org_owner`, `project_manager`, `team_member`, `auditor`), form validation, BFF session routes |
| **Express Core API** | `apps/api` | Versioned `/api/v1` REST API, JWT auth & refresh rotation, RBAC & tenant isolation, task concurrency control, DLQ job recovery, HMAC webhooks |
| **PostgreSQL** | `apps/api/src/db/migrations` | System of record for organizations, users, memberships, projects, milestones, tasks, comments, attachments, audit events, and failed jobs |
| **FastAPI Analytics** | `services/analytics` | Project health, cycle-time, and delivery analytics with service-token auth |
| **Report Processor** | `packages/report_processor` | Memory-bounded streaming CSV/JSON export processing |

## 3. Database Entity-Relationship Diagram

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ USERS : "has"
    ORGANIZATIONS ||--o{ PROJECTS : "owns"
    ORGANIZATIONS ||--o{ AUDIT_EVENTS : "records"
    PROJECTS ||--o{ MILESTONES : "contains"
    PROJECTS ||--o{ TASKS : "tracks"
    TASKS ||--o{ COMMENTS : "has"
    TASKS ||--o{ ATTACHMENTS : "has"
    USERS ||--o{ REFRESH_TOKENS : "rotates"
```

## 4. Incident Response Drills & Root-Cause Analysis (Assessment 15)

| Scenario | Detection Signal | Root Cause & Mitigation | Recovery & Prevention |
| :--- | :--- | :--- | :--- |
| **Database Latency** | `/ready` latency spike, `/metrics` p95 > 500ms | Unindexed tenant/status filter or connection pool saturation | Composite indexes in `002_indexes.sql`, query pagination (`limit <= 100`), pool timeouts |
| **Redis Outage** | Queue worker disconnect logs | Redis container restart or network partition | Exponential backoff retries; critical state remains in PostgreSQL |
| **Duplicate Jobs** | Repeated notification triggers | Worker restart mid-job or at-least-once delivery | Idempotency keys in `JobQueueManager`; failed jobs move to DLQ (`/api/v1/jobs/failed`) |
| **External Email Failure** | Provider 5xx / timeout | Downstream SMTP/API outage | Bounded timeouts, retry limit, dead-letter persistence with manual `/recover` endpoint |
| **Stale Task Updates (Capstone)** | HTTP `409 CONFLICT` | Two users edit the same task concurrently | Optimistic locking via `version` column (`WHERE id = $1 AND version = $2`), preserving audit history |
| **Cross-Tenant Access** | HTTP `403 FORBIDDEN` / `404` | User requests resource belonging to another `organization_id` | Server-side tenant scoping on every repository query + automated isolation tests |
