import crypto from "node:crypto";
import type { DbPool } from "../db/connection.js";
import { AppError } from "../middleware/errorHandler.js";

/**
 * Assessment 08: Third-Party Integrations
 * - Webhook HMAC signature verification (timing-safe) + duplicate prevention
 * - Presigned object storage metadata contract (S3-compatible)
 * - Outbound email adapter with timeout & safe error isolation
 * - Sandbox billing subscription state sync
 */
export function computeWebhookSignature(
  rawBody: string,
  secret: string,
): string {
  return crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
}

export function verifyWebhookSignature(
  rawBody: string,
  providedSignature: string | undefined,
  secret: string,
): boolean {
  if (!providedSignature) return false;
  const expected = computeWebhookSignature(rawBody, secret);
  const actualBuf = Buffer.from(providedSignature, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export class IntegrationService {
  constructor(private readonly db: DbPool) {}

  async processVerifiedWebhook(input: {
    provider: string;
    rawBody: string;
    signatureHeader: string | undefined;
    eventId: string;
    type: "invoice.paid" | "subscription.updated" | "calendar.reminder_ack";
    organizationId: string;
    payload: Record<string, unknown>;
  }): Promise<{ status: "processed" | "duplicate_ignored"; eventId: string }> {
    const secret =
      process.env.WEBHOOK_SIGNING_SECRET ??
      "worksphere-dev-webhook-secret-change-me";

    if (!verifyWebhookSignature(input.rawBody, input.signatureHeader, secret)) {
      throw new AppError(
        401,
        "INVALID_WEBHOOK_SIGNATURE",
        "Webhook signature verification failed.",
      );
    }

    const payloadHash = crypto
      .createHash("sha256")
      .update(input.rawBody)
      .digest("hex");

    return this.db.transaction(async (tx) => {
      const existing = await tx.query<{ id: string }>(
        `SELECT id FROM webhook_events
         WHERE provider = $1 AND external_event_id = $2`,
        [input.provider, input.eventId],
      );

      if (existing.rows.length > 0) {
        return { status: "duplicate_ignored", eventId: input.eventId };
      }

      await tx.query(
        `INSERT INTO webhook_events (id, provider, external_event_id, payload_hash, status)
         VALUES ($1, $2, $3, $4, 'processed')`,
        [
          `whk_${crypto.randomUUID().slice(0, 8)}`,
          input.provider,
          input.eventId,
          payloadHash,
        ],
      );

      if (
        input.type === "subscription.updated" &&
        typeof input.payload.plan === "string" &&
        ["starter", "growth", "enterprise"].includes(input.payload.plan)
      ) {
        await tx.query(
          "UPDATE organizations SET plan = $1 WHERE id = $2",
          [input.payload.plan, input.organizationId],
        );
      }

      return { status: "processed", eventId: input.eventId };
    });
  }

  createPresignedUploadContract(input: {
    organizationId: string;
    taskId: string;
    fileName: string;
    contentType: string;
  }) {
    const safeName = input.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storageKey = `${input.organizationId}/tasks/${input.taskId}/${crypto.randomUUID()}-${safeName}`;
    return {
      storageKey,
      uploadMethod: "PUT",
      expiresInSeconds: 300,
      uploadUrl: `${process.env.OBJECT_STORAGE_ENDPOINT ?? "https://storage.sandbox.worksphere.local"}/${storageKey}`,
      requiredHeaders: {
        "Content-Type": input.contentType,
      },
    };
  }
}
