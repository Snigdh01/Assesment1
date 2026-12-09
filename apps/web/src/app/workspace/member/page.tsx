import { MemberDashboardView } from "@/components/dashboards/MemberDashboardView";
import { requireRoleLayout } from "@/lib/auth/session";
import { listTasksForTenant } from "@/lib/data/store";

export const dynamic = "force-dynamic";

export default async function MemberDashboardPage() {
  const user = await requireRoleLayout(["team_member"]);
  const tasks = listTasksForTenant(user.organizationId);

  return <MemberDashboardView initialTasks={tasks} />;
}
