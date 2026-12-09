"use client";

import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiClientError, apiRequest } from "@/lib/http/client";
import { createProjectSchema } from "@/lib/validation/schemas";
import type { Project } from "@/types/domain";
import {
  FormAlert,
  TextareaField,
  TextField,
} from "@/components/ui/FormField";

export function ProjectForm({
  onCreated,
}: {
  onCreated?: (project: Project) => void;
}) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("2026-12-30");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [statusMsg, setStatusMsg] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const mutation = useMutation({
    mutationFn: (payload: {
      name: string;
      key: string;
      description: string;
      dueDate: string;
    }) =>
      apiRequest<{ project: Project }>("/api/projects", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: (data) => {
      setName("");
      setKey("");
      setDescription("");
      setFieldErrors({});
      setStatusMsg({
        type: "success",
        text: `Project "${data.project.name}" (${data.project.key}) created.`,
      });
      void queryClient.invalidateQueries({ queryKey: ["projects"] });
      onCreated?.(data.project);
    },
    onError: (error) => {
      if (error instanceof ApiClientError) {
        setStatusMsg({ type: "error", text: error.message });
        return;
      }
      setStatusMsg({
        type: "error",
        text: "Failed to create project. Please try again.",
      });
    },
  });

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatusMsg(null);
    setFieldErrors({});

    const parsed = createProjectSchema.safeParse({
      name,
      key: key.toUpperCase(),
      description,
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

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <TextField
            id="project-name"
            name="name"
            label="Project Name"
            placeholder="Billing Webhook Resilience"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            error={fieldErrors.name}
          />
        </div>
        <TextField
          id="project-key"
          name="key"
          label="Project Key"
          placeholder="BILL"
          hint="2-8 uppercase letters/digits"
          required
          value={key}
          onChange={(event) => setKey(event.target.value.toUpperCase())}
          error={fieldErrors.key}
        />
      </div>

      <TextareaField
        id="project-description"
        name="description"
        label="Scope & Deliverables"
        rows={3}
        placeholder="Describe project milestones, goals, and ownership..."
        required
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        error={fieldErrors.description}
      />

      <TextField
        id="project-due-date"
        name="dueDate"
        type="date"
        label="Target Due Date"
        required
        value={dueDate}
        onChange={(event) => setDueDate(event.target.value)}
        error={fieldErrors.dueDate}
      />

      <button
        type="submit"
        disabled={mutation.isPending}
        className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-600 disabled:opacity-60"
      >
        {mutation.isPending ? "Creating project..." : "Create Project"}
      </button>
    </form>
  );
}
