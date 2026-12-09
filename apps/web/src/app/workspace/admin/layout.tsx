import type { ReactNode } from "react";
import { RoleShell } from "@/components/layout/RoleShell";
import { requireRoleLayout } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireRoleLayout(["platform_admin"]);

  return (
    <RoleShell
      user={user}
      layoutTitle="Platform Administration"
      layoutSubtitle="Cross-tenant provisioning and isolation governance"
      accentClass="bg-purple-700"
    >
      {children}
    </RoleShell>
  );
}
