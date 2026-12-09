"use client";

import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiClientError, apiRequest } from "@/lib/http/client";
import { inviteMemberSchema } from "@/lib/validation/schemas";
import type { Invitation } from "@/types/domain";
import { FormAlert, SelectField, TextField } from "@/components/ui/FormField";

type InvitableRole = Invitation["role"];

export function InviteMemberForm({
  onInvited,
}: {
  onInvited?: (invitation: Invitation) => void;
}) {
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<InvitableRole>("team_member");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [statusMsg, setStatusMsg] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const mutation = useMutation({
    mutationFn: (payload: { email: string; role: InvitableRole }) =>
      apiRequest<{ invitation: Invitation }>("/api/invitations", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: (data) => {
      setEmail("");
      setRole("team_member");
      setFieldErrors({});
      setStatusMsg({
        type: "success",
        text: `Invitation sent to ${data.invitation.email}.`,
      });
      void queryClient.invalidateQueries({ queryKey: ["invitations"] });
      onInvited?.(data.invitation);
    },
    onError: (error) => {
      if (error instanceof ApiClientError) {
        setStatusMsg({ type: "error", text: error.message });
        return;
      }
      setStatusMsg({
        type: "error",
        text: "Unable to send invitation right now. Please try again.",
      });
    },
  });

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatusMsg(null);
    setFieldErrors({});

    const parsed = inviteMemberSchema.safeParse({ email, role });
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
          id="invite-email"
          name="email"
          type="email"
          label="Colleague Email"
          placeholder="alex.rivera@acme.dev"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={fieldErrors.email}
        />

        <SelectField
          id="invite-role"
          name="role"
          label="Assigned Role"
          required
          value={role}
          onChange={(event) => setRole(event.target.value as InvitableRole)}
          options={[
            { value: "team_member", label: "Team Member" },
            { value: "project_manager", label: "Project Manager" },
            { value: "auditor", label: "Compliance Auditor" },
            { value: "org_owner", label: "Organization Owner" },
          ]}
          error={fieldErrors.role}
        />
      </div>

      <button
        type="submit"
        disabled={mutation.isPending}
        className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-600 disabled:opacity-60"
      >
        {mutation.isPending ? "Sending invitation..." : "Send Invitation"}
      </button>
    </form>
  );
}
