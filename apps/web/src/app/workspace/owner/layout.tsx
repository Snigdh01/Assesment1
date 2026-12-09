import type { ReactNode } from "react";
import { RoleShell } from "@/components/layout/RoleShell";
import { requireRoleLayout } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function OwnerLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireRoleLayout(["org_owner"]);

  return (
    <RoleShell
      user={user}
      layoutTitle="Organization Governance"
      layoutSubtitle={`Workspace ownership and member access for ${user.organizationName}`}
      accentClass="bg-blue-700"
    >
      {children}
    </RoleShell>
  );
}
