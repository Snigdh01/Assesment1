import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/auth/session";
import { createProjectRecord, listProjectsForTenant } from "@/lib/data/store";
import { handleApiError } from "@/lib/http/responses";
import { createProjectSchema } from "@/lib/validation/schemas";

export async function GET() {
  const { session, errorResponse } = await requireApiSession();
  if (errorResponse || !session) {
    return errorResponse;
  }

  return NextResponse.json(
    { projects: listProjectsForTenant(session.organizationId) },
    { status: 200 },
  );
}

export async function POST(request: Request) {
  try {
    const { session, errorResponse } = await requireApiSession([
      "project_manager",
      "org_owner",
    ]);
    if (errorResponse || !session) {
      return errorResponse;
    }

    const body: unknown = await request.json();
    const input = createProjectSchema.parse(body);
    const project = createProjectRecord(input, session);
    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
