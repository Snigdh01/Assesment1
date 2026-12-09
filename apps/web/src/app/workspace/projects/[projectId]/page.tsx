import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { RoleShell } from "@/components/layout/RoleShell";
import { StatusBadge } from "@/components/ui/StatusFeedback";
import { getRoleHomePath } from "@/lib/auth/roles";
import { requireSession } from "@/lib/auth/session";
import { getProjectForTenant, listTasksForTenant } from "@/lib/data/store";

export const dynamic = "force-dynamic";

interface ProjectDetailProps {
  params: Promise<{ projectId: string }>;
}

export default async function ProjectDetailPage({ params }: ProjectDetailProps) {
  const user = await requireSession();
  const { projectId } = await params;

  // Record-level tenant isolation check: cross-tenant IDs return 404.
  const project = getProjectForTenant(projectId, user.organizationId);
  if (!project) {
    notFound();
  }

  const tasks = listTasksForTenant(user.organizationId, project.id);

  return (
    <RoleShell
      user={user}
      layoutTitle={`${project.key}: ${project.name}`}
      layoutSubtitle={`Tenant-scoped project details · Owner: ${project.ownerName}`}
    >
      <div className="space-y-6">
        <Link
          href={getRoleHomePath(user.role)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to role dashboard
        </Link>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">{project.name}</h2>
            <StatusBadge
              value={project.status}
              tone={project.status === "at_risk" ? "warning" : "info"}
            />
          </div>
          <p className="mt-2 text-sm text-slate-600">{project.description}</p>
          <dl className="mt-4 grid gap-4 border-t border-slate-100 pt-4 text-xs sm:grid-cols-3">
            <div>
              <dt className="font-semibold text-slate-500">Project Key</dt>
              <dd className="mt-1 font-mono text-slate-900">{project.key}</dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-500">Target Due Date</dt>
              <dd className="mt-1 text-slate-900">{project.dueDate}</dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-500">Completion</dt>
              <dd className="mt-1 text-slate-900">{project.progressPercent}%</dd>
            </div>
          </dl>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-900">
            Project Tasks ({tasks.length})
          </h3>
          <div className="mt-4 space-y-3">
            {tasks.length === 0 ? (
              <p className="text-sm text-slate-500">
                No tasks have been linked to this project yet.
              </p>
            ) : (
              tasks.map((task) => (
                <div
                  key={task.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-3.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {task.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      Assignee: {task.assigneeName} · Due {task.dueDate}
                    </p>
                  </div>
                  <StatusBadge value={task.status} tone="info" />
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </RoleShell>
  );
}
