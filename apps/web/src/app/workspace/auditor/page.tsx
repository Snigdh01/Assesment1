import { AuditorDashboardView } from "@/components/dashboards/AuditorDashboardView";
import { requireRoleLayout } from "@/lib/auth/session";
import { listAuditEventsForTenant } from "@/lib/data/store";

export const dynamic = "force-dynamic";

export default async function AuditorDashboardPage() {
  const user = await requireRoleLayout(["auditor"]);
  const events = listAuditEventsForTenant(user.organizationId);

  return <AuditorDashboardView initialEvents={events} />;
}
