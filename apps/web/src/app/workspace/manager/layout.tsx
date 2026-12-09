import type { ReactNode } from "react";
import { RoleShell } from "@/components/layout/RoleShell";
import { requireRoleLayout } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function ManagerLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireRoleLayout(["project_manager"]);

  return (
    <RoleShell
      user={user}
      layoutTitle="Project Delivery Hub"
      layoutSubtitle={`Plan initiatives and assign team tasks in ${user.organizationName}`}
      accentClass="bg-emerald-700"
    >
      {children}
    </RoleShell>
  );
}
