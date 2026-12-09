import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/auth/session";
import {
  createInvitationRecord,
  listInvitationsForTenant,
} from "@/lib/data/store";
import { handleApiError } from "@/lib/http/responses";
import { inviteMemberSchema } from "@/lib/validation/schemas";

export async function GET() {
  const { session, errorResponse } = await requireApiSession([
    "org_owner",
    "platform_admin",
  ]);
  if (errorResponse || !session) {
    return errorResponse;
  }

  return NextResponse.json(
    { invitations: listInvitationsForTenant(session.organizationId) },
    { status: 200 },
  );
}

export async function POST(request: Request) {
  try {
    const { session, errorResponse } = await requireApiSession([
      "org_owner",
      "platform_admin",
    ]);
    if (errorResponse || !session) {
      return errorResponse;
    }

    const body: unknown = await request.json();
    const input = inviteMemberSchema.parse(body);
    const invitation = createInvitationRecord(input, session);
    return NextResponse.json({ invitation }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
