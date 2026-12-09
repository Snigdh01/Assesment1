import { AdminDashboardView } from "@/components/dashboards/AdminDashboardView";
import { listOrganizationsForAdmin } from "@/lib/data/store";

export const dynamic = "force-dynamic";

export default function AdminDashboardPage() {
  const organizations = listOrganizationsForAdmin();
  return <AdminDashboardView initialOrganizations={organizations} />;
}
