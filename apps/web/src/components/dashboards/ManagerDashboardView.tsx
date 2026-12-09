"use client";

import React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { ApiClientError, apiRequest } from "@/lib/http/client";
import type { Project, TaskItem, TaskStatus } from "@/types/domain";
import { ProjectForm } from "@/components/forms/ProjectForm";
import { TaskForm } from "@/components/forms/TaskForm";
import {
  EmptyState,
  ErrorBanner,
  StatusBadge,
} from "@/components/ui/StatusFeedback";

export function ManagerDashboardView({
  initialProjects,
  initialTasks,
}: {
  initialProjects: Project[];
  initialTasks: TaskItem[];
}) {
  const queryClient = useQueryClient();
  const [actionError, setActionError] = React.useState<string | null>(null);

  const projectsQuery = useQuery({
    queryKey: ["projects"],
    queryFn: () => apiRequest<{ projects: Project[] }>("/api/projects"),
    initialData: { projects: initialProjects },
    staleTime: 30_000,
  });

  const tasksQuery = useQuery({
    queryKey: ["tasks"],
    queryFn: () => apiRequest<{ tasks: TaskItem[] }>("/api/tasks"),
    initialData: { tasks: initialTasks },
    staleTime: 30_000,
  });

  const updateTaskMutation = useMutation({
    mutationFn: ({
      taskId,
      status,
      expectedVersion,
    }: {
      taskId: string;
      status: TaskStatus;
      expectedVersion: number;
    }) =>
      apiRequest<{ task: TaskItem }>(`/api/tasks/${taskId}`, {
        method: "PATCH",
        body: JSON.stringify({ status, expectedVersion }),
      }),
    onSuccess: () => {
      setActionError(null);
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
    onError: (error) => {
      setActionError(
        error instanceof ApiClientError
          ? error.message
          : "Could not update task status.",
      );
    },
  });

  const projects = projectsQuery.data?.projects ?? [];
  const tasks = tasksQuery.data?.tasks ?? [];

  return (
    <div className="space-y-8">
      <section aria-labelledby="pm-projects-heading" className="space-y-4">
        <h2
          id="pm-projects-heading"
          className="text-base font-bold text-slate-900"
        >
          Managed Projects
        </h2>
        {projectsQuery.isError ? (
          <ErrorBanner
            message="Failed to refresh projects."
            onRetry={() => void projectsQuery.refetch()}
          />
        ) : null}
        {projects.length === 0 ? (
          <EmptyState
            title="No projects yet"
            description="Create your first project below to start assigning deliverables."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {projects.map((project) => (
              <article
                key={project.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-semibold text-emerald-700">
                      {project.key}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900">
                      {project.name}
                    </h3>
                  </div>
                  <StatusBadge
                    value={project.status}
                    tone={project.status === "at_risk" ? "warning" : "info"}
                  />
                </div>
                <p className="mt-2 text-xs text-slate-600">
                  {project.description}
                </p>
                <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                  <span>Progress: {project.progressPercent}%</span>
                  <Link
                    href={`/workspace/projects/${project.id}`}
                    className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline"
                  >
                    View details
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section
        aria-labelledby="pm-tasks-heading"
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 id="pm-tasks-heading" className="text-base font-bold text-slate-900">
          Sprint & Delivery Tasks
        </h2>
        {actionError ? (
          <div className="mt-3">
            <ErrorBanner message={actionError} />
          </div>
        ) : null}
        <div className="mt-4 space-y-3">
          {tasks.length === 0 ? (
            <EmptyState
              title="No tasks assigned"
              description="Use the Assign Task form below to create work items."
            />
          ) : (
            tasks.map((task) => (
              <div
                key={task.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">
                      {task.title}
                    </h3>
                    <StatusBadge
                      value={task.priority}
                      tone={task.priority === "urgent" ? "danger" : "neutral"}
                    />
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Assignee: {task.assigneeName} · Due {task.dueDate}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <label htmlFor={`pm-status-${task.id}`} className="sr-only">
                    Status for {task.title}
                  </label>
                  <select
                    id={`pm-status-${task.id}`}
                    value={task.status}
                    disabled={updateTaskMutation.isPending}
                    onChange={(event) =>
                      updateTaskMutation.mutate({
                        taskId: task.id,
                        status: event.target.value as TaskStatus,
                        expectedVersion: task.version,
                      })
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-600"
                  >
                    <option value="todo">To do</option>
                    <option value="in_progress">In progress</option>
                    <option value="in_review">In review</option>
                    <option value="done">Done</option>
                  </select>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section
          id="create-project"
          aria-labelledby="create-project-heading"
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2
            id="create-project-heading"
            className="text-base font-bold text-slate-900"
          >
            Launch New Project
          </h2>
          <div className="mt-4">
            <ProjectForm />
          </div>
        </section>

        <section
          id="create-task"
          aria-labelledby="create-task-heading"
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2
            id="create-task-heading"
            className="text-base font-bold text-slate-900"
          >
            Assign Task
          </h2>
          <div className="mt-4">
            <TaskForm projects={projects} />
          </div>
        </section>
      </div>
    </div>
  );
}
