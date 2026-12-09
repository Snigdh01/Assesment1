"use client";

import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiClientError, apiRequest } from "@/lib/http/client";
import { createTaskSchema } from "@/lib/validation/schemas";
import type { Project, TaskItem, TaskPriority } from "@/types/domain";
import {
  FormAlert,
  SelectField,
  TextareaField,
  TextField,
} from "@/components/ui/FormField";

export function TaskForm({
  projects,
  onCreated,
}: {
  projects: Project[];
  onCreated?: (task: TaskItem) => void;
}) {
  const queryClient = useQueryClient();
  const [projectId, setProjectId] = useState(projects[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [assigneeName, setAssigneeName] = useState("Priya Nair");
  const [dueDate, setDueDate] = useState("2026-12-22");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [statusMsg, setStatusMsg] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const mutation = useMutation({
    mutationFn: (payload: {
      projectId: string;
      title: string;
      description: string;
      priority: TaskPriority;
      assigneeName: string;
      dueDate: string;
    }) =>
      apiRequest<{ task: TaskItem }>("/api/tasks", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: (data) => {
      setTitle("");
      setDescription("");
      setFieldErrors({});
      setStatusMsg({
        type: "success",
        text: `Task "${data.task.title}" assigned to ${data.task.assigneeName}.`,
      });
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
      onCreated?.(data.task);
    },
    onError: (error) => {
      if (error instanceof ApiClientError) {
        setStatusMsg({ type: "error", text: error.message });
        return;
      }
      setStatusMsg({
        type: "error",
        text: "Failed to create task. Please try again.",
      });
    },
  });

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatusMsg(null);
    setFieldErrors({});

    const parsed = createTaskSchema.safeParse({
      projectId,
      title,
      description,
      priority,
      assigneeName,
      dueDate,
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0] ?? "_form");
        if (!next[field]) next[field] = issue.message;
      }
      setFieldErrors(next);
      return;
    }

    mutation.mutate(parsed.data);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {statusMsg ? (
        <FormAlert type={statusMsg.type} message={statusMsg.text} />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          id="task-project"
          name="projectId"
          label="Project"
          required
          value={projectId}
          onChange={(event) => setProjectId(event.target.value)}
          options={
            projects.length > 0
              ? projects.map((p) => ({
                  value: p.id,
                  label: `${p.key} — ${p.name}`,
                }))
              : [{ value: "", label: "No projects available" }]
          }
          error={fieldErrors.projectId}
        />

        <SelectField
          id="task-priority"
          name="priority"
          label="Priority"
          required
          value={priority}
          onChange={(event) => setPriority(event.target.value as TaskPriority)}
          options={[
            { value: "low", label: "Low" },
            { value: "medium", label: "Medium" },
            { value: "high", label: "High" },
            { value: "urgent", label: "Urgent" },
          ]}
          error={fieldErrors.priority}
        />
      </div>

      <TextField
        id="task-title"
        name="title"
        label="Task Title"
        placeholder="Validate webhook HMAC signatures"
        required
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        error={fieldErrors.title}
      />

      <TextareaField
        id="task-description"
        name="description"
        label="Acceptance Notes"
        rows={2}
        placeholder="Describe expected behavior and validation criteria..."
        required
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        error={fieldErrors.description}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="task-assignee"
          name="assigneeName"
          label="Assignee"
          required
          value={assigneeName}
          onChange={(event) => setAssigneeName(event.target.value)}
          error={fieldErrors.assigneeName}
        />

        <TextField
          id="task-due-date"
          name="dueDate"
          type="date"
          label="Due Date"
          required
          value={dueDate}
          onChange={(event) => setDueDate(event.target.value)}
          error={fieldErrors.dueDate}
        />
      </div>

      <button
        type="submit"
        disabled={mutation.isPending || projects.length === 0}
        className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-600 disabled:opacity-60"
      >
        {mutation.isPending ? "Assigning task..." : "Assign Task"}
      </button>
    </form>
  );
}
