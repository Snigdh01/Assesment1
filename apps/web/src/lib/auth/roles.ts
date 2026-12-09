import type { UserRole } from "@/types/domain";

export interface NavItem {
  label: string;
  href: string;
  description: string;
}

export interface RoleMetadata {
  role: UserRole;
  label: string;
  shortLabel: string;
  homePath: string;
  badgeTone: string;
  summary: string;
  navItems: NavItem[];
}

export const ROLE_METADATA: Record<UserRole, RoleMetadata> = {
  platform_admin: {
    role: "platform_admin",
    label: "Platform Administrator",
    shortLabel: "Platform Admin",
    homePath: "/workspace/admin",
    badgeTone: "bg-purple-100 text-purple-900 border-purple-200",
    summary:
      "Governs multi-tenant organizations, platform health, and tenant isolation policies.",
    navItems: [
      {
        label: "Tenant Directory",
        href: "/workspace/admin",
        description: "All organizations and plan metrics",
      },
      {
        label: "Provision Tenant",
        href: "/workspace/admin#provision-org",
        description: "Onboard a new organization",
      },
    ],
  },
  org_owner: {
    role: "org_owner",
    label: "Organization Owner",
    shortLabel: "Org Owner",
    homePath: "/workspace/owner",
    badgeTone: "bg-blue-100 text-blue-900 border-blue-200",
    summary:
      "Manages organization teams, role invitations, workspace governance, and project oversight.",
    navItems: [
      {
        label: "Organization Hub",
        href: "/workspace/owner",
        description: "Tenant summary and active projects",
      },
      {
        label: "Team Invitations",
        href: "/workspace/owner#invite-member",
        description: "Invite members with scoped roles",
      },
    ],
  },
  project_manager: {
    role: "project_manager",
    label: "Project Manager",
    shortLabel: "Project Manager",
    homePath: "/workspace/manager",
    badgeTone: "bg-emerald-100 text-emerald-900 border-emerald-200",
    summary:
      "Plans projects, sets milestones, assigns tasks, and monitors team delivery velocity.",
    navItems: [
      {
        label: "Delivery Board",
        href: "/workspace/manager",
        description: "Projects and sprint tasks",
      },
      {
        label: "Create Project",
        href: "/workspace/manager#create-project",
        description: "Launch a new tracked initiative",
      },
      {
        label: "Assign Task",
        href: "/workspace/manager#create-task",
        description: "Add scoped work items",
      },
    ],
  },
  team_member: {
    role: "team_member",
    label: "Team Member",
    shortLabel: "Team Member",
    homePath: "/workspace/member",
    badgeTone: "bg-amber-100 text-amber-900 border-amber-200",
    summary:
      "Executes assigned tasks, updates work status, and collaborates on project deliverables.",
    navItems: [
      {
        label: "My Tasks",
        href: "/workspace/member",
        description: "Assigned deliverables and status updates",
      },
    ],
  },
  auditor: {
    role: "auditor",
    label: "Compliance Auditor",
    shortLabel: "Auditor",
    homePath: "/workspace/auditor",
    badgeTone: "bg-slate-200 text-slate-900 border-slate-300",
    summary:
      "Read-only visibility into organization audit trails, access events, and compliance exports.",
    navItems: [
      {
        label: "Audit Trail",
        href: "/workspace/auditor",
        description: "Immutable organization activity logs",
      },
    ],
  },
};

export function getRoleHomePath(role: UserRole): string {
  return ROLE_METADATA[role].homePath;
}

export function canCreateOrganization(role: UserRole): boolean {
  return role === "platform_admin";
}

export function canInviteMembers(role: UserRole): boolean {
  return role === "org_owner" || role === "platform_admin";
}

export function canCreateProject(role: UserRole): boolean {
  return role === "project_manager" || role === "org_owner";
}

export function canCreateTask(role: UserRole): boolean {
  return role === "project_manager" || role === "org_owner";
}

export function canUpdateTaskStatus(role: UserRole): boolean {
  return (
    role === "team_member" ||
    role === "project_manager" ||
    role === "org_owner"
  );
}

export function canViewAuditLogs(role: UserRole): boolean {
  return (
    role === "auditor" || role === "org_owner" || role === "platform_admin"
  );
}
