import { beforeEach, describe, expect, it } from "vitest";
import {
  canCreateOrganization,
  canCreateProject,
  canInviteMembers,
  canViewAuditLogs,
  getRoleHomePath,
} from "@/lib/auth/roles";
import { signSessionToken, verifySessionToken } from "@/lib/auth/session";
import {
  getProjectForTenant,
  listProjectsForTenant,
  listTasksForTenant,
  resetStoreForTests,
  updateTaskStatusRecord,
} from "@/lib/data/store";
import { DomainError } from "@/lib/http/responses";
import type { SessionUser } from "@/types/domain";

const pmUser: SessionUser = {
  id: "usr_pm_01",
  email: "manager@acme.dev",
  fullName: "Marcus Chen",
  role: "project_manager",
  organizationId: "org_acme",
  organizationName: "Acme Cloud Corp",
};

describe("Session signing and verification", () => {
  it("verifies a valid signed session token", () => {
    const token = signSessionToken(pmUser);
    const verified = verifySessionToken(token);
    expect(verified).toEqual(pmUser);
  });

  it("rejects tampered tokens and malformed payloads", () => {
    const token = signSessionToken(pmUser);
    const [payload, sig] = token.split(".");
    const tampered = `${payload}x.${sig}`;
    expect(verifySessionToken(tampered)).toBeNull();
    expect(verifySessionToken("not-a-valid-token")).toBeNull();
    expect(verifySessionToken("")).toBeNull();
  });
});

describe("RBAC permissions and role home routing", () => {
  it("maps every role to its dedicated layout route", () => {
    expect(getRoleHomePath("platform_admin")).toBe("/workspace/admin");
    expect(getRoleHomePath("org_owner")).toBe("/workspace/owner");
    expect(getRoleHomePath("project_manager")).toBe("/workspace/manager");
    expect(getRoleHomePath("team_member")).toBe("/workspace/member");
    expect(getRoleHomePath("auditor")).toBe("/workspace/auditor");
  });

  it("enforces least-privilege role capabilities", () => {
    expect(canCreateOrganization("platform_admin")).toBe(true);
    expect(canCreateOrganization("org_owner")).toBe(false);

    expect(canInviteMembers("org_owner")).toBe(true);
    expect(canInviteMembers("project_manager")).toBe(false);

    expect(canCreateProject("project_manager")).toBe(true);
    expect(canCreateProject("team_member")).toBe(false);
    expect(canCreateProject("auditor")).toBe(false);

    expect(canViewAuditLogs("auditor")).toBe(true);
    expect(canViewAuditLogs("team_member")).toBe(false);
  });
});

describe("Multi-tenant data isolation and optimistic concurrency", () => {
  beforeEach(() => {
    resetStoreForTests();
  });

  it("scopes projects and tasks strictly to the caller organization", () => {
    const acmeProjects = listProjectsForTenant("org_acme");
    expect(acmeProjects.every((p) => p.organizationId === "org_acme")).toBe(
      true,
    );
    expect(getProjectForTenant("prj_north_01", "org_acme")).toBeNull();

    const acmeTasks = listTasksForTenant("org_acme");
    expect(acmeTasks.some((t) => t.organizationId === "org_northstar")).toBe(
      false,
    );
  });

  it("rejects stale task updates with 409 VERSION_CONFLICT", () => {
    const updated = updateTaskStatusRecord(
      "tsk_01",
      { status: "done", expectedVersion: 1 },
      pmUser,
    );
    expect(updated.version).toBe(2);

    expect(() =>
      updateTaskStatusRecord(
        "tsk_01",
        { status: "todo", expectedVersion: 1 },
        pmUser,
      ),
    ).toThrowError(DomainError);
  });
});
