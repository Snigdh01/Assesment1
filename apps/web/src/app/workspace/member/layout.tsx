import type { ReactNode } from "react";
import { RoleShell } from "@/components/layout/RoleShell";
import { requireRoleLayout } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function MemberLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireRoleLayout(["team_member"]);

  return (
    <RoleShell
      user={user}
      layoutTitle="My Work & Deliverables"
      layoutSubtitle={`Assigned tasks and collaboration in ${user.organizationName}`}
      accentClass="bg-amber-600"
    >
      {children}
    </RoleShell>
  );
}
