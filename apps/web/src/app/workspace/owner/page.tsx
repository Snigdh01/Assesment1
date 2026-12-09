import { OwnerDashboardView } from "@/components/dashboards/OwnerDashboardView";
import { requireRoleLayout } from "@/lib/auth/session";
import {
  listInvitationsForTenant,
  listProjectsForTenant,
} from "@/lib/data/store";

export const dynamic = "force-dynamic";

export default async function OwnerDashboardPage() {
  const user = await requireRoleLayout(["org_owner"]);
  const projects = listProjectsForTenant(user.organizationId);
  const invitations = listInvitationsForTenant(user.organizationId);

  return (
    <OwnerDashboardView
      initialProjects={projects}
      initialInvitations={invitations}
    />
  );
}
