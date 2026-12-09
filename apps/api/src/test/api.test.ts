import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import type { DbPool } from "../db/connection.js";
import { computeWebhookSignature } from "../services/integrationService.js";
import { createTestDb } from "./testDb.js";

describe("WorkSphere Core API (Assessments 02, 03, 04, 07, 08, 13, 15)", () => {
  let db: DbPool;

  beforeEach(async () => {
    db = await createTestDb();
  });

  afterEach(async () => {
    await db.close();
  });

  async function loginAs(
    app: ReturnType<typeof createApp>["app"],
    email: string,
    password: string,
  ) {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ email, password });
    expect(res.status).toBe(200);
    return res.body as {
      accessToken: string;
      refreshToken: string;
      user: { id: string; organizationId: string; role: string };
    };
  }

  it("exposes health, readiness, and OpenAPI documentation", async () => {
    const { app } = createApp({ db });
    const health = await request(app).get("/health");
    expect(health.status).toBe(200);
    expect(health.body.status).toBe("ok");

    const ready = await request(app).get("/ready");
    expect(ready.status).toBe(200);
    expect(ready.body.database).toBe("connected");

    const spec = await request(app).get("/api/openapi.json");
    expect(spec.status).toBe(200);
    expect(spec.body.openapi).toBe("3.0.3");
  });

  it("enforces JWT refresh-token rotation, reuse detection, and logout revocation", async () => {
    const { app } = createApp({ db });
    const session = await loginAs(app, "manager@acme.dev", "WorkSphere!Manager1");

    // Rotate refresh token once -> succeeds
    const rotated = await request(app)
      .post("/api/v1/auth/refresh")
      .send({ refreshToken: session.refreshToken });
    expect(rotated.status).toBe(200);
    expect(rotated.body.refreshToken).not.toBe(session.refreshToken);

    // Reusing the old refresh token triggers family revocation
    const reused = await request(app)
      .post("/api/v1/auth/refresh")
      .send({ refreshToken: session.refreshToken });
    expect(reused.status).toBe(401);
    expect(reused.body.error.code).toBe("REFRESH_TOKEN_REUSED");

    // The newly rotated refresh token in the compromised family is now also revoked
    const afterReuse = await request(app)
      .post("/api/v1/auth/refresh")
      .send({ refreshToken: rotated.body.refreshToken });
    expect(afterReuse.status).toBe(401);

    // Logout revokes the access token immediately
    const fresh = await loginAs(app, "owner@acme.dev", "WorkSphere!Owner1");
    const logoutRes = await request(app)
      .post("/api/v1/auth/logout")
      .set("Authorization", `Bearer ${fresh.accessToken}`)
      .send({ refreshToken: fresh.refreshToken });
    expect(logoutRes.status).toBe(200);

    const meAfterLogout = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${fresh.accessToken}`);
    expect(meAfterLogout.status).toBe(401);
    expect(meAfterLogout.body.error.code).toBe("TOKEN_REVOKED");
  });

  it("enforces RBAC, tenant isolation, validation, and unique constraints", async () => {
    const { app } = createApp({ db });
    const member = await loginAs(app, "member@acme.dev", "WorkSphere!Member1");
    const pm = await loginAs(app, "manager@acme.dev", "WorkSphere!Manager1");

    // Team member cannot create projects -> 403
    const forbidden = await request(app)
      .post("/api/v1/projects")
      .set("Authorization", `Bearer ${member.accessToken}`)
      .send({
        name: "Illegal Project",
        key: "NOPE",
        description: "Member should be rejected on the server.",
        dueDate: "2026-12-30",
      });
    expect(forbidden.status).toBe(403);

    // Cross-tenant access to Northstar project returns 404
    const crossTenant = await request(app)
      .get("/api/v1/projects/prj_north_01")
      .set("Authorization", `Bearer ${pm.accessToken}`);
    expect(crossTenant.status).toBe(404);

    // Duplicate project key in same org returns 409 CONFLICT
    const duplicateKey = await request(app)
      .post("/api/v1/projects")
      .set("Authorization", `Bearer ${pm.accessToken}`)
      .send({
        name: "Duplicate Key Project",
        key: "ACME",
        description: "Should conflict with existing ACME key in org_acme.",
        dueDate: "2026-12-30",
      });
    expect(duplicateKey.status).toBe(409);

    // Invalid payload returns 400 VALIDATION_ERROR without stack trace
    const badInput = await request(app)
      .post("/api/v1/projects")
      .set("Authorization", `Bearer ${pm.accessToken}`)
      .send({ name: "X", key: "bad", description: "short", dueDate: "bad" });
    expect(badInput.status).toBe(400);
    expect(badInput.body.error.code).toBe("VALIDATION_ERROR");
    expect(JSON.stringify(badInput.body)).not.toContain("stack");
  });

  it("prevents concurrent silent overwrites and preserves audit history (Capstone)", async () => {
    const { app, queue } = createApp({ db });
    const pm = await loginAs(app, "manager@acme.dev", "WorkSphere!Manager1");
    const member = await loginAs(app, "member@acme.dev", "WorkSphere!Member1");

    // Two users attempt to update tsk_01 concurrently at expectedVersion = 1
    const firstUpdate = await request(app)
      .patch("/api/v1/tasks/tsk_01")
      .set("Authorization", `Bearer ${member.accessToken}`)
      .send({ status: "done", expectedVersion: 1 });
    expect(firstUpdate.status).toBe(200);
    expect(firstUpdate.body.task.version).toBe(2);

    const staleUpdate = await request(app)
      .patch("/api/v1/tasks/tsk_01")
      .set("Authorization", `Bearer ${pm.accessToken}`)
      .send({ status: "in_progress", expectedVersion: 1 });
    expect(staleUpdate.status).toBe(409);
    expect(staleUpdate.body.error.code).toBe("VERSION_CONFLICT");

    // Retrying the same notification idempotency key does not send duplicates
    const dupJob = await queue.enqueueNotification({
      idempotencyKey: "task-update:tsk_01:v2",
      organizationId: "org_acme",
      recipientEmail: "member@acme.dev",
      subject: "Duplicate",
      body: "Duplicate",
    });
    expect(dupJob.status).toBe("deduplicated");
    expect(queue.sentNotifications).toHaveLength(1);

    // Auditor sees immutable audit event for the succeeded update
    const auditor = await loginAs(app, "auditor@acme.dev", "WorkSphere!Auditor1");
    const audits = await request(app)
      .get("/api/v1/audit-events")
      .set("Authorization", `Bearer ${auditor.accessToken}`);
    expect(audits.status).toBe(200);
    expect(audits.body.items.length).toBeGreaterThanOrEqual(1);
  });

  it("handles queue retries, dead-letter persistence, and recovery (Assessment 07)", async () => {
    const { app, queue } = createApp({
      db,
      jobHandler: async () => {
        throw new Error("SMTP upstream timeout");
      },
    });
    const owner = await loginAs(app, "owner@acme.dev", "WorkSphere!Owner1");

    const result = await queue.enqueueNotification({
      idempotencyKey: "invite:inv_dlq_01",
      organizationId: "org_acme",
      recipientEmail: "new@acme.dev",
      subject: "Invite",
      body: "Join WorkSphere",
    });
    expect(result.status).toBe("dead_lettered");
    expect(result.attempts).toBe(3);

    const dlqList = await request(app)
      .get("/api/v1/jobs/failed")
      .set("Authorization", `Bearer ${owner.accessToken}`);
    expect(dlqList.status).toBe(200);
    expect(dlqList.body.items).toHaveLength(1);

    const recover = await request(app)
      .post(`/api/v1/jobs/failed/${dlqList.body.items[0].id}/recover`)
      .set("Authorization", `Bearer ${owner.accessToken}`);
    expect(recover.status).toBe(200);
    expect(recover.body.recovered).toBe(true);
  });

  it("verifies HMAC webhook signatures and prevents duplicate event processing (Assessment 08)", async () => {
    const { app } = createApp({ db });
    const payload = {
      eventId: "evt_stripe_1001",
      type: "subscription.updated",
      organizationId: "org_acme",
      payload: { plan: "enterprise" },
    };
    const secret = "worksphere-dev-webhook-secret-change-me";
    const sig = computeWebhookSignature(JSON.stringify(payload), secret);

    const badSigRes = await request(app)
      .post("/api/v1/webhooks/stripe")
      .set("x-worksphere-signature", "invalid-signature")
      .send(payload);
    expect(badSigRes.status).toBe(401);

    const firstRes = await request(app)
      .post("/api/v1/webhooks/stripe")
      .set("x-worksphere-signature", sig)
      .send(payload);
    expect(firstRes.status).toBe(200);
    expect(firstRes.body.status).toBe("processed");

    const dupRes = await request(app)
      .post("/api/v1/webhooks/stripe")
      .set("x-worksphere-signature", sig)
      .send(payload);
    expect(dupRes.status).toBe(200);
    expect(dupRes.body.status).toBe("duplicate_ignored");
  });
});
