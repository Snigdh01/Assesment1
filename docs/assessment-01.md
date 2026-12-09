# Assessment 01 — Frontend Architecture

## Objective

Build a responsive Next.js App Router application with role-specific layouts for platform administrators, organization owners, project managers, and team members (plus compliance auditors), using deliberate Server/Client Component boundaries, reusable validated forms, accessible navigation, and server-enforced protected pages.

## Module Boundaries (`apps/web/src`)

- `types/domain.ts`: Typed contracts for roles, organizations, projects, tasks, invitations, audit events, and uniform API error envelopes.
- `lib/auth/roles.ts`: Role metadata, navigation definitions, home route mapping, and capability predicates.
- `lib/auth/session.ts`: Server-side HMAC-SHA256 cookie signing/verification (`crypto.timingSafeEqual`), layout guards (`requireSession`, `requireRoleLayout`), and API guards (`requireApiSession`).
- `lib/validation/schemas.ts`: Shared Zod schemas used on both client forms and server Route Handlers.
- `lib/data/store.ts`: Synthetic multi-tenant in-memory store (`org_acme` and `org_northstar`) with record-level tenant filtering and optimistic version checks (`409 VERSION_CONFLICT`).
- `components/ui/`: Accessible `FormField` controls (`aria-invalid`, `aria-describedby`, `role="alert"`), `RoleBadge`, `StatusBadge`, `EmptyState`, `ErrorBanner`, and `LoadingSkeleton`.
- `components/layout/RoleShell.tsx`: Responsive sidebar + mobile drawer (`Escape`-to-close, skip link, `aria-current="page"`).
- `components/forms/`: Reusable validated forms (`LoginForm`, `OrganizationForm`, `InviteMemberForm`, `ProjectForm`, `TaskForm`) backed by TanStack Query mutations.
- `components/dashboards/`: Interactive role views hydrated with Server Component data.

## Key Design Decisions

1. **Server-Enforced Protection First**: Every `/workspace/*` layout is a Server Component calling `requireSession()` or `requireRoleLayout([...])`. Unauthenticated requests redirect to `/login`; unauthorized roles redirect to `/unauthorized`. All `/api/*` Route Handlers independently verify the signed HTTP-only cookie and caller role, returning `401` or `403` JSON envelopes without leaking stack traces.
2. **Deliberate Server vs. Client Split**: Authentication, cookie decoding, and tenant-filtered initial data loading happen in Server Components (`page.tsx` / `layout.tsx`). Only interactive controls (forms, TanStack Query caches, filter buttons, mobile drawer) use `"use client"`.
3. **Shared Zod Contracts**: Validation rules live once in `lib/validation/schemas.ts`, guaranteeing consistent client UX and strict server enforcement.
4. **Tenant Isolation & Concurrency Readiness**: Project detail pages (`/workspace/projects/[projectId]`) filter by both `projectId` and `session.organizationId`, returning `404` for cross-tenant IDs. Task updates include `expectedVersion` to prevent silent overwrites.

## Acceptance Checklist Coverage

- **Main success path**: Sign-in, role layout routing, project creation, task assignment, and status updates tested in `auth-rbac.test.ts`, `api-routes.test.ts`, and `forms-and-ui.test.tsx`.
- **Invalid input**: Client form validation and server `400 VALIDATION_ERROR` responses verified with automated tests.
- **Authorization & boundary cases**: Unauthenticated `401`, wrong-role `403`, tampered session tokens, cross-tenant isolation (`org_northstar` invisible to `org_acme`), and stale version `409` verified.
- **Failure path**: Network/API failure surfaces an accessible `role="alert"` error banner with a `Retry` button without exposing stack traces.

## Running Assessment 01 Locally

```bash
npm install
npm run typecheck
npm run lint
npm run test
npm run build
npm run dev
```
