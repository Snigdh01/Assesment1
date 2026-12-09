import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { SessionUser, UserRole } from "@/types/domain";
import { createErrorResponse } from "@/lib/http/responses";

export const SESSION_COOKIE_NAME = "worksphere_session";
const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 hours
const VALID_ROLES = new Set<UserRole>([
  "platform_admin",
  "org_owner",
  "project_manager",
  "team_member",
  "auditor",
]);

interface SessionPayload {
  user: SessionUser;
  exp: number;
}

function getSessionSecret(): string {
  const configured = process.env.SESSION_SECRET;
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "SESSION_SECRET environment variable must be configured in production.",
    );
  }
  return "worksphere-local-dev-only-secret-change-me";
}

function signPayload(encodedPayload: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(encodedPayload)
    .digest("base64url");
}

export function signSessionToken(user: SessionUser): string {
  const payload: SessionPayload = {
    user,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const signature = signPayload(encoded);
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string): SessionUser | null {
  if (!token || !token.includes(".")) {
    return null;
  }
  const parts = token.split(".");
  if (parts.length !== 2) {
    return null;
  }
  const [encoded, signature] = parts;
  if (!encoded || !signature) {
    return null;
  }

  try {
    const expectedSig = signPayload(encoded);
    const actualBuf = Buffer.from(signature, "utf8");
    const expectedBuf = Buffer.from(expectedSig, "utf8");
    if (
      actualBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(actualBuf, expectedBuf)
    ) {
      return null;
    }

    const decoded = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as SessionPayload;

    if (
      !decoded ||
      typeof decoded.exp !== "number" ||
      decoded.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    const user = decoded.user;
    if (
      !user ||
      typeof user.id !== "string" ||
      typeof user.email !== "string" ||
      typeof user.organizationId !== "string" ||
      !VALID_ROLES.has(user.role)
    ) {
      return null;
    }

    return user;
  } catch {
    return null;
  }
}

export async function getCurrentSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }
  return verifySessionToken(token);
}

export async function requireSession(): Promise<SessionUser> {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}

export async function requireRoleLayout(
  allowedRoles: UserRole[],
): Promise<SessionUser> {
  const session = await requireSession();
  if (!allowedRoles.includes(session.role)) {
    redirect("/unauthorized");
  }
  return session;
}

export async function requireApiSession(allowedRoles?: UserRole[]) {
  const session = await getCurrentSession();
  if (!session) {
    return {
      session: null,
      errorResponse: createErrorResponse(
        401,
        "UNAUTHORIZED",
        "Authentication is required to access this resource.",
      ),
    };
  }

  if (allowedRoles && !allowedRoles.includes(session.role)) {
    return {
      session: null,
      errorResponse: createErrorResponse(
        403,
        "FORBIDDEN",
        "Your current role does not have permission for this action.",
      ),
    };
  }

  return { session, errorResponse: null };
}
