import { beforeEach, describe, expect, it, vi } from "vitest";
import { signSessionToken } from "@/lib/auth/session";
import { resetStoreForTests } from "@/lib/data/store";
import type { SessionUser } from "@/types/domain";

const mockCookieMap = new Map<string, string>();

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      const value = mockCookieMap.get(name);
      return value ? { name, value } : undefined;
    },
  }),
}));

import { POST as loginPost } from "@/app/api/auth/login/route";
import { GET as orgsGet } from "@/app/api/organizations/route";
import {
  GET as projectsGet,
  POST as projectsPost,
} from "@/app/api/projects/route";

function setSessionCookieFor(user: SessionUser | null) {
  mockCookieMap.clear();
  if (user) {
    mockCookieMap.set("worksphere_session", signSessionToken(user));
  }
}

describe("Server API route authorization and validation", () => {
  beforeEach(() => {
    resetStoreForTests();
    mockCookieMap.clear();
  });

  it("authenticates valid credentials and sets HTTP-only session cookie", async () => {
    const response = await loginPost(
      new Request("http://localhost:3000/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: "manager@acme.dev",
          password: "WorkSphere!Manager1",
        }),
      }),
    );

    expect(response.status).toBe(200);
    const body = (await response.json()) as { user: SessionUser };
    expect(body.user.role).toBe("project_manager");
    expect(response.headers.get("set-cookie")).toContain("worksphere_session=");
  });

  it("returns 401 without exposing stack traces on bad credentials", async () => {
    const response = await loginPost(
      new Request("http://localhost:3000/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: "manager@acme.dev",
          password: "WrongPassword123",
        }),
      }),
    );

    expect(response.status).toBe(401);
    const body = (await response.json()) as {
      error: { code: string; message: string };
    };
    expect(body.error.code).toBe("INVALID_CREDENTIALS");
    expect(JSON.stringify(body)).not.toContain("stack");
  });

  it("rejects unauthenticated access to protected project APIs with 401", async () => {
    const response = await projectsGet();
    expect(response.status).toBe(401);
  });

  it("enforces role boundaries on the server (403 FORBIDDEN)", async () => {
    setSessionCookieFor({
      id: "usr_member_01",
      email: "member@acme.dev",
      fullName: "Priya Nair",
      role: "team_member",
      organizationId: "org_acme",
      organizationName: "Acme Cloud Corp",
    });

    const createProjectRes = await projectsPost(
      new Request("http://localhost:3000/api/projects", {
        method: "POST",
        body: JSON.stringify({
          name: "Unauthorized Project",
          key: "UNAUTH",
          description: "Team member should not be able to create projects.",
          dueDate: "2026-12-31",
        }),
      }),
    );
    expect(createProjectRes.status).toBe(403);

    const adminOrgsRes = await orgsGet();
    expect(adminOrgsRes.status).toBe(403);
  });

  it("allows project_manager to create valid project and rejects invalid payload", async () => {
    setSessionCookieFor({
      id: "usr_pm_01",
      email: "manager@acme.dev",
      fullName: "Marcus Chen",
      role: "project_manager",
      organizationId: "org_acme",
      organizationName: "Acme Cloud Corp",
    });

    const invalidRes = await projectsPost(
      new Request("http://localhost:3000/api/projects", {
        method: "POST",
        body: JSON.stringify({
          name: "A",
          key: "bad",
          description: "short",
          dueDate: "invalid",
        }),
      }),
    );
    expect(invalidRes.status).toBe(400);
    const invalidJson = (await invalidRes.json()) as {
      error: { code: string; fieldErrors?: Record<string, string[]> };
    };
    expect(invalidJson.error.code).toBe("VALIDATION_ERROR");
    expect(invalidJson.error.fieldErrors).toBeDefined();

    const validRes = await projectsPost(
      new Request("http://localhost:3000/api/projects", {
        method: "POST",
        body: JSON.stringify({
          name: "Webhook Delivery Engine",
          key: "HOOK",
          description: "Idempotent signed webhook dispatch for tenant events.",
          dueDate: "2026-12-30",
        }),
      }),
    );
    expect(validRes.status).toBe(201);
  });
});
