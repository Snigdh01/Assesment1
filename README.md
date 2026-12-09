# WorkSphere — Multi-Tenant Project & Workflow Platform

WorkSphere is a multi-tenant B2B SaaS platform built across all 15 engineering assessments. Organizations plan projects, assign work, collaborate, enforce role-based access control, automate workflows, and track delivery with strict tenant isolation.

## Repository Structure

```text
.
├── apps/
│   ├── web/                      # Next.js 15 App Router frontend (Assessment 01)
│   └── api/                      # Node.js/Express v1 REST API, RBAC, Postgres, Queue, Webhooks (Assessments 02–04, 07–08, 13)
├── packages/
│   └── report_processor/         # Streaming Python CSV/JSON export processor & benchmark (Assessment 05)
├── services/
│   └── analytics/                # FastAPI project health & cycle-time analytics service (Assessment 06)
├── docs/
│   ├── architecture.md           # Architecture, ER & data-flow diagrams, incident drills (Assessment 15)
│   ├── deployment.md             # HTTPS reverse proxy, secrets, backup/restore guide (Assessment 14)
│   ├── postman_collection.json   # Postman collection for Core API v1 (Assessment 13)
│   └── assessment-01.md          # Assessment 01 design & verification notes
├── .github/
│   ├── workflows/                # CI & CD pipelines (Assessment 11)
│   ├── CODEOWNERS                # Code ownership & PR/issue templates (Assessment 10)
│   └── PULL_REQUEST_TEMPLATE.md
├── docker-compose.yml            # Multi-service container orchestration (Assessment 09)
├── .env.example                  # Safe local environment template
├── .env.staging.example          # Staging environment template
└── .env.production.example       # Production environment template
```

## Prerequisites

- Node.js 20+ (tested on Node.js 26)
- Python 3.12+
- Docker & Docker Compose (optional, for containerized stack)

## Quick Start (Local)

1. Install Node dependencies from the repository root:
   ```bash
   npm install
   ```
2. Set up the Python virtual environment:
   ```bash
   python -m venv .venv
   # Windows: .\.venv\Scripts\activate
   pip install -r services/analytics/requirements.txt -e packages/report_processor
   ```
3. Copy `.env.example` to `.env` (never commit real secrets).
4. Run the Next.js frontend:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).
5. Run the Express API (optional standalone):
   ```bash
   npm --workspace @worksphere/api run dev
   ```
   Swagger UI is available at `http://localhost:4000/api/docs`.
6. Run the FastAPI analytics service:
   ```bash
   PYTHONPATH=services/analytics python -m uvicorn app.main:app --reload --port 8000
   ```

## Database Migrations & Seed Data

```bash
npm --workspace @worksphere/api run migrate
npm --workspace @worksphere/api run seed
```

## Verification Commands (All Assessments)

```bash
# Web (Next.js)
npm run typecheck
npm run lint
npm run test
npm run build

# API (Express + Supertest + pg-mem)
npm --workspace @worksphere/api run typecheck
npm --workspace @worksphere/api run lint
npm --workspace @worksphere/api run test
npm --workspace @worksphere/api run build

# Python (Streaming Processor + FastAPI)
pytest packages/report_processor/tests -v
PYTHONPATH=services/analytics pytest services/analytics/tests -v
python packages/report_processor/benchmarks/run_benchmark.py
```

## Synthetic Evaluation Personas

| Role | Email | Password | Protected Route |
| --- | --- | --- | --- |
| Platform Administrator | `admin@worksphere.dev` | `WorkSphere!Admin1` | `/workspace/admin` |
| Organization Owner | `owner@acme.dev` | `WorkSphere!Owner1` | `/workspace/owner` |
| Project Manager | `manager@acme.dev` | `WorkSphere!Manager1` | `/workspace/manager` |
| Team Member | `member@acme.dev` | `WorkSphere!Member1` | `/workspace/member` |
| Compliance Auditor | `auditor@acme.dev` | `WorkSphere!Auditor1` | `/workspace/auditor` |

## Deployment & Operations

See [docs/deployment.md](docs/deployment.md) for reverse-proxy HTTPS setup, secrets management, and PostgreSQL backup/restore verification, and [docs/architecture.md](docs/architecture.md) for architecture diagrams and incident response drills.
