import type { ReactNode } from "react";
import { RoleShell } from "@/components/layout/RoleShell";
import { requireRoleLayout } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AuditorLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireRoleLayout(["auditor"]);

  return (
    <RoleShell
      user={user}
      layoutTitle="Compliance & Audit Trail"
      layoutSubtitle={`Read-only security and activity inspection for ${user.organizationName}`}
      accentClass="bg-slate-800"
    >
      {children}
    </RoleShell>
  );
}
