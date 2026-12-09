import { redirect } from "next/navigation";
import { getRoleHomePath } from "@/lib/auth/roles";
import { requireSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function WorkspaceIndexPage() {
  const session = await requireSession();
  redirect(getRoleHomePath(session.role));
}
