import crypto from "node:crypto";
import type {
  AuditEvent,
  Invitation,
  Organization,
  Project,
  SessionUser,
  TaskItem,
  UserRole,
} from "@/types/domain";
import type {
  CreateOrganizationInput,
  CreateProjectInput,
  CreateTaskInput,
  InviteMemberInput,
  UpdateTaskStatusInput,
} from "@/lib/validation/schemas";
import { DomainError } from "@/lib/http/responses";

interface DemoAccount {
  user: SessionUser;
  password: string;
}

/**
 * Synthetic demo accounts for Assessment 01 evaluation.
 * In Assessments 02-04, authentication moves to Express + PostgreSQL with
 * hashed passwords, JWT access tokens, and refresh-token rotation.
 */
export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    user: {
      id: "usr_admin_01",
      email: "admin@worksphere.dev",
      fullName: "Aarav Mehta",
      role: "platform_admin",
      organizationId: "org_acme",
      organizationName: "Acme Cloud Corp",
    },
    password: "WorkSphere!Admin1",
  },
  {
    user: {
      id: "usr_owner_01",
      email: "owner@acme.dev",
      fullName: "Elena Vance",
      role: "org_owner",
      organizationId: "org_acme",
      organizationName: "Acme Cloud Corp",
    },
    password: "WorkSphere!Owner1",
  },
  {
    user: {
      id: "usr_pm_01",
      email: "manager@acme.dev",
      fullName: "Marcus Chen",
      role: "project_manager",
      organizationId: "org_acme",
      organizationName: "Acme Cloud Corp",
    },
    password: "WorkSphere!Manager1",
  },
  {
    user: {
      id: "usr_member_01",
      email: "member@acme.dev",
      fullName: "Priya Nair",
      role: "team_member",
      organizationId: "org_acme",
      organizationName: "Acme Cloud Corp",
    },
    password: "WorkSphere!Member1",
  },
  {
    user: {
      id: "usr_auditor_01",
      email: "auditor@acme.dev",
      fullName: "David Kowalski",
      role: "auditor",
      organizationId: "org_acme",
      organizationName: "Acme Cloud Corp",
    },
    password: "WorkSphere!Auditor1",
  },
];

interface WorkSphereStore {
  organizations: Organization[];
  projects: Project[];
  tasks: TaskItem[];
  invitations: Invitation[];
  auditEvents: AuditEvent[];
}

function createInitialStore(): WorkSphereStore {
  return {
    organizations: [
      {
        id: "org_acme",
        name: "Acme Cloud Corp",
        slug: "acme-cloud",
        plan: "enterprise",
        memberCount: 28,
        activeProjects: 2,
        status: "healthy",
        createdAt: "2026-09-10T09:00:00Z",
      },
      {
        id: "org_northstar",
        name: "Northstar BioLabs",
        slug: "northstar-labs",
        plan: "growth",
        memberCount: 14,
        activeProjects: 1,
        status: "healthy",
        createdAt: "2026-10-02T11:30:00Z",
      },
    ],
    projects: [
      {
        id: "prj_acme_01",
        organizationId: "org_acme",
        name: "Customer Onboarding Portal",
        key: "ACME",
        description:
          "Self-service multi-step tenant provisioning and SSO configuration workflow.",
        status: "active",
        ownerName: "Marcus Chen",
        dueDate: "2026-12-28",
        progressPercent: 68,
        version: 1,
      },
      {
        id: "prj_acme_02",
        organizationId: "org_acme",
        name: "Q4 Compliance Automation",
        key: "COMP",
        description:
          "Automated audit log exports and quarterly role-access certification checks.",
        status: "at_risk",
        ownerName: "Marcus Chen",
        dueDate: "2026-12-19",
        progressPercent: 42,
        version: 1,
      },
      {
        id: "prj_north_01",
        organizationId: "org_northstar",
        name: "Lab Sample Telemetry",
        key: "NSLB",
        description:
          "Confidential tenant dataset that must remain invisible to Acme users.",
        status: "active",
        ownerName: "Hannah Brooks",
        dueDate: "2027-01-15",
        progressPercent: 55,
        version: 1,
      },
    ],
    tasks: [
      {
        id: "tsk_01",
        organizationId: "org_acme",
        projectId: "prj_acme_01",
        title: "Implement role-based App Router layouts",
        description:
          "Ensure Server Components verify signed session cookies before rendering protected views.",
        status: "in_review",
        priority: "high",
        assigneeName: "Priya Nair",
        assigneeId: "usr_member_01",
        dueDate: "2026-12-14",
        version: 1,
      },
      {
        id: "tsk_02",
        organizationId: "org_acme",
        projectId: "prj_acme_01",
        title: "Add accessible keyboard focus rings to nav drawer",
        description:
          "Support Escape-to-close and visible focus indicators across mobile and desktop viewports.",
        status: "in_progress",
        priority: "medium",
        assigneeName: "Priya Nair",
        assigneeId: "usr_member_01",
        dueDate: "2026-12-16",
        version: 1,
      },
      {
        id: "tsk_03",
        organizationId: "org_acme",
        projectId: "prj_acme_02",
        title: "Export signed organization audit logs",
        description:
          "Allow compliance auditors to inspect immutable activity records per tenant.",
        status: "todo",
        priority: "urgent",
        assigneeName: "Priya Nair",
        assigneeId: "usr_member_01",
        dueDate: "2026-12-18",
        version: 1,
      },
      {
        id: "tsk_north_01",
        organizationId: "org_northstar",
        projectId: "prj_north_01",
        title: "Northstar restricted compliance task",
        description: "Must never appear in Acme Cloud Corp queries.",
        status: "todo",
        priority: "high",
        assigneeName: "Hannah Brooks",
        assigneeId: "usr_north_01",
        dueDate: "2026-12-22",
        version: 1,
      },
    ],
    invitations: [
      {
        id: "inv_01",
        organizationId: "org_acme",
        email: "sara.khan@acme.dev",
        role: "project_manager",
        status: "pending",
        invitedBy: "Elena Vance",
        createdAt: "2026-12-05T14:20:00Z",
      },
      {
        id: "inv_02",
        organizationId: "org_acme",
        email: "liam.ortiz@acme.dev",
        role: "team_member",
        status: "accepted",
        invitedBy: "Elena Vance",
        createdAt: "2026-12-01T09:15:00Z",
      },
    ],
    auditEvents: [
      {
        id: "aud_01",
        organizationId: "org_acme",
        actorName: "Elena Vance",
        actorRole: "org_owner",
        action: "invitation.created",
        resourceType: "invitation",
        resourceId: "inv_01",
        summary: "Invited sara.khan@acme.dev as project_manager.",
        createdAt: "2026-12-05T14:20:00Z",
      },
      {
        id: "aud_02",
        organizationId: "org_acme",
        actorName: "Marcus Chen",
        actorRole: "project_manager",
        action: "project.created",
        resourceType: "project",
        resourceId: "prj_acme_02",
        summary: "Created project Q4 Compliance Automation (COMP).",
        createdAt: "2026-12-04T10:05:00Z",
      },
      {
        id: "aud_north_01",
        organizationId: "org_northstar",
        actorName: "Hannah Brooks",
        actorRole: "org_owner",
        action: "project.created",
        resourceType: "project",
        resourceId: "prj_north_01",
        summary: "Northstar confidential event.",
        createdAt: "2026-12-03T08:00:00Z",
      },
    ],
  };
}

const globalForStore = globalThis as unknown as {
  __worksphereStore?: WorkSphereStore;
};

function getStore(): WorkSphereStore {
  if (!globalForStore.__worksphereStore) {
    globalForStore.__worksphereStore = createInitialStore();
  }
  return globalForStore.__worksphereStore;
}

export function resetStoreForTests(): void {
  globalForStore.__worksphereStore = createInitialStore();
}

export function authenticateDemoUser(
  email: string,
  password: string,
): SessionUser | null {
  const normalized = email.trim().toLowerCase();
  const match = DEMO_ACCOUNTS.find(
    (entry) => entry.user.email.toLowerCase() === normalized,
  );
  if (!match) {
    return null;
  }

  const expectedBuf = Buffer.from(match.password, "utf8");
  const actualBuf = Buffer.from(password, "utf8");
  if (
    expectedBuf.length !== actualBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, actualBuf)
  ) {
    return null;
  }

  return match.user;
}

export function getDemoUserByRole(role: UserRole): SessionUser | null {
  return DEMO_ACCOUNTS.find((entry) => entry.user.role === role)?.user ?? null;
}

export function listOrganizationsForAdmin(): Organization[] {
  return [...getStore().organizations];
}

export function createOrganizationRecord(
  input: CreateOrganizationInput,
  actor: SessionUser,
): Organization {
  const store = getStore();
  const duplicate = store.organizations.some(
    (org) => org.slug.toLowerCase() === input.slug.toLowerCase(),
  );
  if (duplicate) {
    throw new DomainError(
      409,
      "ORGANIZATION_EXISTS",
      "An organization with that slug already exists.",
    );
  }

  const created: Organization = {
    id: `org_${crypto.randomUUID().slice(0, 8)}`,
    name: input.name,
    slug: input.slug,
    plan: input.plan,
    memberCount: 1,
    activeProjects: 0,
    status: "healthy",
    createdAt: new Date().toISOString(),
  };
  store.organizations.unshift(created);
  recordAuditEvent({
    organizationId: actor.organizationId,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: "organization.created",
    resourceType: "organization",
    resourceId: created.id,
    summary: `Provisioned organization ${created.name} (${created.plan}).`,
  });
  return created;
}

export function listProjectsForTenant(organizationId: string): Project[] {
  return getStore().projects.filter(
    (project) => project.organizationId === organizationId,
  );
}

export function getProjectForTenant(
  projectId: string,
  organizationId: string,
): Project | null {
  return (
    getStore().projects.find(
      (project) =>
        project.id === projectId && project.organizationId === organizationId,
    ) ?? null
  );
}

export function createProjectRecord(
  input: CreateProjectInput,
  actor: SessionUser,
): Project {
  const store = getStore();
  const duplicateKey = store.projects.some(
    (project) =>
      project.organizationId === actor.organizationId &&
      project.key.toUpperCase() === input.key.toUpperCase(),
  );
  if (duplicateKey) {
    throw new DomainError(
      409,
      "PROJECT_KEY_EXISTS",
      "A project with this key already exists in your organization.",
    );
  }

  const created: Project = {
    id: `prj_${crypto.randomUUID().slice(0, 8)}`,
    organizationId: actor.organizationId,
    name: input.name,
    key: input.key.toUpperCase(),
    description: input.description,
    status: "planning",
    ownerName: actor.fullName,
    dueDate: input.dueDate,
    progressPercent: 0,
    version: 1,
  };
  store.projects.unshift(created);
  recordAuditEvent({
    organizationId: actor.organizationId,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: "project.created",
    resourceType: "project",
    resourceId: created.id,
    summary: `Created project ${created.name} (${created.key}).`,
  });
  return created;
}

export function listTasksForTenant(
  organizationId: string,
  projectId?: string,
): TaskItem[] {
  return getStore().tasks.filter(
    (task) =>
      task.organizationId === organizationId &&
      (!projectId || task.projectId === projectId),
  );
}

export function createTaskRecord(
  input: CreateTaskInput,
  actor: SessionUser,
): TaskItem {
  const store = getStore();
  const project = getProjectForTenant(input.projectId, actor.organizationId);
  if (!project) {
    throw new DomainError(
      404,
      "PROJECT_NOT_FOUND",
      "Target project was not found in your organization.",
    );
  }

  const created: TaskItem = {
    id: `tsk_${crypto.randomUUID().slice(0, 8)}`,
    organizationId: actor.organizationId,
    projectId: project.id,
    title: input.title,
    description: input.description,
    status: "todo",
    priority: input.priority,
    assigneeName: input.assigneeName,
    assigneeId: actor.id,
    dueDate: input.dueDate,
    version: 1,
  };
  store.tasks.unshift(created);
  recordAuditEvent({
    organizationId: actor.organizationId,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: "task.created",
    resourceType: "task",
    resourceId: created.id,
    summary: `Created task "${created.title}" in ${project.key}.`,
  });
  return created;
}

export function updateTaskStatusRecord(
  taskId: string,
  input: UpdateTaskStatusInput,
  actor: SessionUser,
): TaskItem {
  const store = getStore();
  const task = store.tasks.find(
    (item) =>
      item.id === taskId && item.organizationId === actor.organizationId,
  );
  if (!task) {
    throw new DomainError(
      404,
      "TASK_NOT_FOUND",
      "Task was not found in your organization.",
    );
  }

  if (task.version !== input.expectedVersion) {
    throw new DomainError(
      409,
      "VERSION_CONFLICT",
      "This task was updated by another team member. Refresh and try again.",
    );
  }

  task.status = input.status;
  task.version += 1;

  recordAuditEvent({
    organizationId: actor.organizationId,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: "task.status_updated",
    resourceType: "task",
    resourceId: task.id,
    summary: `Moved "${task.title}" to ${task.status}.`,
  });
  return { ...task };
}

export function listInvitationsForTenant(organizationId: string): Invitation[] {
  return getStore().invitations.filter(
    (invite) => invite.organizationId === organizationId,
  );
}

export function createInvitationRecord(
  input: InviteMemberInput,
  actor: SessionUser,
): Invitation {
  const store = getStore();
  const duplicate = store.invitations.some(
    (invite) =>
      invite.organizationId === actor.organizationId &&
      invite.email.toLowerCase() === input.email.toLowerCase() &&
      invite.status === "pending",
  );
  if (duplicate) {
    throw new DomainError(
      409,
      "INVITATION_EXISTS",
      "A pending invitation already exists for this email.",
    );
  }

  const created: Invitation = {
    id: `inv_${crypto.randomUUID().slice(0, 8)}`,
    organizationId: actor.organizationId,
    email: input.email.toLowerCase(),
    role: input.role,
    status: "pending",
    invitedBy: actor.fullName,
    createdAt: new Date().toISOString(),
  };
  store.invitations.unshift(created);
  recordAuditEvent({
    organizationId: actor.organizationId,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: "invitation.created",
    resourceType: "invitation",
    resourceId: created.id,
    summary: `Invited ${created.email} as ${created.role}.`,
  });
  return created;
}

export function listAuditEventsForTenant(organizationId: string): AuditEvent[] {
  return getStore().auditEvents.filter(
    (event) => event.organizationId === organizationId,
  );
}

function recordAuditEvent(
  event: Omit<AuditEvent, "id" | "createdAt">,
): AuditEvent {
  const created: AuditEvent = {
    ...event,
    id: `aud_${crypto.randomUUID().slice(0, 8)}`,
    createdAt: new Date().toISOString(),
  };
  getStore().auditEvents.unshift(created);
  return created;
}
