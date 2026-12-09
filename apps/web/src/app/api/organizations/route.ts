import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/auth/session";
import {
  createOrganizationRecord,
  listOrganizationsForAdmin,
} from "@/lib/data/store";
import { handleApiError } from "@/lib/http/responses";
import { createOrganizationSchema } from "@/lib/validation/schemas";

export async function GET() {
  const { errorResponse } = await requireApiSession(["platform_admin"]);
  if (errorResponse) {
    return errorResponse;
  }

  return NextResponse.json(
    { organizations: listOrganizationsForAdmin() },
    { status: 200 },
  );
}

export async function POST(request: Request) {
  try {
    const { session, errorResponse } = await requireApiSession([
      "platform_admin",
    ]);
    if (errorResponse || !session) {
      return errorResponse;
    }

    const body: unknown = await request.json();
    const input = createOrganizationSchema.parse(body);
    const organization = createOrganizationRecord(input, session);
    return NextResponse.json({ organization }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
