import { ManagerDashboardView } from "@/components/dashboards/ManagerDashboardView";
import { requireRoleLayout } from "@/lib/auth/session";
import { listProjectsForTenant, listTasksForTenant } from "@/lib/data/store";

export const dynamic = "force-dynamic";

export default async function ManagerDashboardPage() {
  const user = await requireRoleLayout(["project_manager"]);
  const projects = listProjectsForTenant(user.organizationId);
  const tasks = listTasksForTenant(user.organizationId);

  return (
    <ManagerDashboardView initialProjects={projects} initialTasks={tasks} />
  );
}
