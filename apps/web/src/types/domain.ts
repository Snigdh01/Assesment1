export type UserRole =
  | "platform_admin"
  | "org_owner"
  | "project_manager"
  | "team_member"
  | "auditor";

export type PlanTier = "starter" | "growth" | "enterprise";

export type ProjectStatus = "planning" | "active" | "at_risk" | "completed";

export type TaskStatus = "todo" | "in_progress" | "in_review" | "done";

export type TaskPriority = "low" | "medium" | "high" | "urgent";

export interface Organization {
  id: string;
  name: string;
  slug: string;
  plan: PlanTier;
  memberCount: number;
  activeProjects: number;
  status: "healthy" | "warning";
  createdAt: string;
}

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  organizationId: string;
  organizationName: string;
}

export interface Project {
  id: string;
  organizationId: string;
  name: string;
  key: string;
  description: string;
  status: ProjectStatus;
  ownerName: string;
  dueDate: string;
  progressPercent: number;
  version: number;
}

export interface TaskItem {
  id: string;
  organizationId: string;
  projectId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeName: string;
  assigneeId: string;
  dueDate: string;
  version: number;
}

export interface Invitation {
  id: string;
  organizationId: string;
  email: string;
  role: Exclude<UserRole, "platform_admin">;
  status: "pending" | "accepted" | "revoked";
  invitedBy: string;
  createdAt: string;
}

export interface AuditEvent {
  id: string;
  organizationId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  resourceType: "organization" | "project" | "task" | "invitation" | "session";
  resourceId: string;
  summary: string;
  createdAt: string;
}

export interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
    requestId: string;
    fieldErrors?: Record<string, string[]>;
  };
}
