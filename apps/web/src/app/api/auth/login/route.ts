import { NextResponse } from "next/server";
import { z } from "zod";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth/session";
import { authenticateDemoUser, getDemoUserByRole } from "@/lib/data/store";
import { createErrorResponse, handleApiError } from "@/lib/http/responses";
import { loginSchema } from "@/lib/validation/schemas";

const demoPersonaSchema = z.object({
  demoRole: z.enum([
    "platform_admin",
    "org_owner",
    "project_manager",
    "team_member",
    "auditor",
  ]),
});

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();

    let user = null;
    if (
      typeof body === "object" &&
      body !== null &&
      "demoRole" in body &&
      process.env.ALLOW_DEMO_PERSONA_LOGIN !== "false"
    ) {
      const parsedDemo = demoPersonaSchema.parse(body);
      user = getDemoUserByRole(parsedDemo.demoRole);
    } else {
      const credentials = loginSchema.parse(body);
      user = authenticateDemoUser(credentials.email, credentials.password);
    }

    if (!user) {
      return createErrorResponse(
        401,
        "INVALID_CREDENTIALS",
        "Invalid email address or password.",
      );
    }

    const token = signSessionToken(user);
    const response = NextResponse.json({ user }, { status: 200 });
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 8,
    });
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
