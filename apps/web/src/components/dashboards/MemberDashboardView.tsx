"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiClientError, apiRequest } from "@/lib/http/client";
import type { TaskItem, TaskStatus } from "@/types/domain";
import {
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
  StatusBadge,
} from "@/components/ui/StatusFeedback";

const STATUS_FILTERS: Array<{ value: "all" | TaskStatus; label: string }> = [
  { value: "all", label: "All tasks" },
  { value: "todo", label: "To do" },
  { value: "in_progress", label: "In progress" },
  { value: "in_review", label: "In review" },
  { value: "done", label: "Done" },
];

export function MemberDashboardView({
  initialTasks,
}: {
  initialTasks: TaskItem[];
}) {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<"all" | TaskStatus>("all");
  const [mutationError, setMutationError] = useState<string | null>(null);

  const tasksQuery = useQuery({
    queryKey: ["tasks"],
    queryFn: () => apiRequest<{ tasks: TaskItem[] }>("/api/tasks"),
    initialData: { tasks: initialTasks },
    staleTime: 30_000,
  });

  const statusMutation = useMutation({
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
      setMutationError(null);
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
    onError: (error) => {
      setMutationError(
        error instanceof ApiClientError
          ? error.message
          : "Unable to update task status.",
      );
    },
  });

  const tasks = (tasksQuery.data?.tasks ?? []).filter(
    (task) => filter === "all" || task.status === filter,
  );

  return (
    <div className="space-y-6">
      <div
        role="group"
        aria-label="Filter tasks by status"
        className="flex flex-wrap gap-2"
      >
        {STATUS_FILTERS.map((item) => {
          const active = filter === item.value;
          return (
            <button
              key={item.value}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(item.value)}
              className={
                active
                  ? "rounded-full bg-brand-600 px-3.5 py-1.5 text-xs font-semibold text-white"
                  : "rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              }
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {mutationError ? (
        <ErrorBanner
          message={mutationError}
          onRetry={() => {
            setMutationError(null);
            void tasksQuery.refetch();
          }}
        />
      ) : null}

      {tasksQuery.isLoading ? <LoadingSkeleton rows={3} /> : null}
      {tasksQuery.isError ? (
        <ErrorBanner
          message={
            tasksQuery.error instanceof ApiClientError
              ? tasksQuery.error.message
              : "Failed to load your tasks."
          }
          onRetry={() => void tasksQuery.refetch()}
        />
      ) : null}

      {!tasksQuery.isLoading && !tasksQuery.isError && tasks.length === 0 ? (
        <EmptyState
          title="No tasks match this filter"
          description="Select another status filter or check back when your project manager assigns new work."
        />
      ) : null}

      <div className="space-y-3">
        {tasks.map((task) => (
          <article
            key={task.id}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-bold text-slate-900">
                    {task.title}
                  </h2>
                  <StatusBadge
                    value={task.priority}
                    tone={task.priority === "urgent" ? "danger" : "info"}
                  />
                </div>
                <p className="text-xs text-slate-600">{task.description}</p>
                <p className="text-xs text-slate-500">
                  Due {task.dueDate} · Version v{task.version}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor={`member-status-${task.id}`}
                  className="text-xs font-medium text-slate-700"
                >
                  Status
                </label>
                <select
                  id={`member-status-${task.id}`}
                  value={task.status}
                  disabled={statusMutation.isPending}
                  onChange={(event) =>
                    statusMutation.mutate({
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
          </article>
        ))}
      </div>
    </div>
  );
}
