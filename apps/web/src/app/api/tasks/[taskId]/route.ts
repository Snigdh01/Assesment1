import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/auth/session";
import { updateTaskStatusRecord } from "@/lib/data/store";
import { handleApiError } from "@/lib/http/responses";
import { updateTaskStatusSchema } from "@/lib/validation/schemas";

interface RouteContext {
  params: Promise<{ taskId: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { session, errorResponse } = await requireApiSession([
      "team_member",
      "project_manager",
      "org_owner",
    ]);
    if (errorResponse || !session) {
      return errorResponse;
    }

    const { taskId } = await context.params;
    const body: unknown = await request.json();
    const input = updateTaskStatusSchema.parse(body);
    const task = updateTaskStatusRecord(taskId, input, session);
    return NextResponse.json({ task }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
