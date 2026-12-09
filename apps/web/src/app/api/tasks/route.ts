import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/auth/session";
import { createTaskRecord, listTasksForTenant } from "@/lib/data/store";
import { handleApiError } from "@/lib/http/responses";
import { createTaskSchema } from "@/lib/validation/schemas";

export async function GET(request: Request) {
  const { session, errorResponse } = await requireApiSession();
  if (errorResponse || !session) {
    return errorResponse;
  }

  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get("projectId") ?? undefined;
  return NextResponse.json(
    { tasks: listTasksForTenant(session.organizationId, projectId) },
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
    const input = createTaskSchema.parse(body);
    const task = createTaskRecord(input, session);
    return NextResponse.json({ task }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
