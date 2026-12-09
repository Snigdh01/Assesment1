import type { ReactNode } from "react";
import { requireSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function WorkspaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  // Server-enforced authentication boundary for all /workspace/* routes.
  await requireSession();
  return <>{children}</>;
}
