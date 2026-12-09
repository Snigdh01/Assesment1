"use client";

import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiClientError, apiRequest } from "@/lib/http/client";
import { createOrganizationSchema } from "@/lib/validation/schemas";
import type { Organization, PlanTier } from "@/types/domain";
import { FormAlert, SelectField, TextField } from "@/components/ui/FormField";

export function OrganizationForm({
  onCreated,
}: {
  onCreated?: (org: Organization) => void;
}) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [plan, setPlan] = useState<PlanTier>("growth");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [statusMsg, setStatusMsg] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const mutation = useMutation({
    mutationFn: (payload: { name: string; slug: string; plan: PlanTier }) =>
      apiRequest<{ organization: Organization }>("/api/organizations", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: (data) => {
      setName("");
      setSlug("");
      setPlan("growth");
      setFieldErrors({});
      setStatusMsg({
        type: "success",
        text: `Provisioned "${data.organization.name}" successfully.`,
      });
      void queryClient.invalidateQueries({ queryKey: ["organizations"] });
      onCreated?.(data.organization);
    },
    onError: (error) => {
      if (error instanceof ApiClientError) {
        setStatusMsg({ type: "error", text: error.message });
        return;
      }
      setStatusMsg({
        type: "error",
        text: "Failed to provision organization. Please try again.",
      });
    },
  });

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatusMsg(null);
    setFieldErrors({});

    const parsed = createOrganizationSchema.safeParse({ name, slug, plan });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "_form");
        if (!next[key]) next[key] = issue.message;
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
        <TextField
          id="org-name"
          name="name"
          label="Organization Name"
          placeholder="Apex Logistics"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={fieldErrors.name}
        />

        <TextField
          id="org-slug"
          name="slug"
          label="Tenant Slug"
          placeholder="apex-logistics"
          hint="Lowercase letters, numbers, and hyphens only"
          required
          value={slug}
          onChange={(event) => setSlug(event.target.value)}
          error={fieldErrors.slug}
        />
      </div>

      <SelectField
        id="org-plan"
        name="plan"
        label="Subscription Plan"
        required
        value={plan}
        onChange={(event) => setPlan(event.target.value as PlanTier)}
        options={[
          { value: "starter", label: "Starter" },
          { value: "growth", label: "Growth" },
          { value: "enterprise", label: "Enterprise" },
        ]}
        error={fieldErrors.plan}
      />

      <button
        type="submit"
        disabled={mutation.isPending}
        className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-600 disabled:opacity-60"
      >
        {mutation.isPending ? "Provisioning..." : "Provision Organization"}
      </button>
    </form>
  );
}
