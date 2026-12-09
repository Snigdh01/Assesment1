"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { getRoleHomePath } from "@/lib/auth/roles";
import { ApiClientError, apiRequest } from "@/lib/http/client";
import { loginSchema } from "@/lib/validation/schemas";
import type { SessionUser, UserRole } from "@/types/domain";
import { FormAlert, TextField } from "@/components/ui/FormField";

const DEMO_PERSONAS: Array<{
  role: UserRole;
  title: string;
  email: string;
  description: string;
}> = [
  {
    role: "platform_admin",
    title: "Platform Administrator",
    email: "admin@worksphere.dev",
    description: "Tenant directory, org provisioning, isolation oversight",
  },
  {
    role: "org_owner",
    title: "Organization Owner",
    email: "owner@acme.dev",
    description: "Acme Cloud Corp governance & member invitations",
  },
  {
    role: "project_manager",
    title: "Project Manager",
    email: "manager@acme.dev",
    description: "Project creation, task assignment, delivery tracking",
  },
  {
    role: "team_member",
    title: "Team Member",
    email: "member@acme.dev",
    description: "Assigned tasks and workflow status updates",
  },
  {
    role: "auditor",
    title: "Compliance Auditor",
    email: "auditor@acme.dev",
    description: "Read-only organization audit event inspection",
  },
];

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const loginMutation = useMutation({
    mutationFn: (payload: { email: string; password: string } | { demoRole: UserRole }) =>
      apiRequest<{ user: SessionUser }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: (data) => {
      router.push(getRoleHomePath(data.user.role));
      router.refresh();
    },
    onError: (error) => {
      if (error instanceof ApiClientError) {
        setFormError(error.message);
        if (error.fieldErrors) {
          const mapped: Record<string, string> = {};
          for (const [key, messages] of Object.entries(error.fieldErrors)) {
            if (messages[0]) mapped[key] = messages[0];
          }
          setFieldErrors(mapped);
        }
        return;
      }
      setFormError("Sign-in failed. Please try again.");
    },
  });

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "_form");
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    loginMutation.mutate(parsed.data);
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError ? <FormAlert type="error" message={formError} /> : null}

        <TextField
          id="login-email"
          name="email"
          type="email"
          label="Work Email"
          placeholder="manager@acme.dev"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={fieldErrors.email}
        />

        <TextField
          id="login-password"
          name="password"
          type="password"
          label="Password"
          placeholder="Minimum 8 characters"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={fieldErrors.password}
        />

        <button
          type="submit"
          disabled={loginMutation.isPending}
          className="w-full rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-600 focus:ring-offset-2 disabled:opacity-60"
        >
          {loginMutation.isPending ? "Signing in..." : "Sign in to WorkSphere"}
        </button>
      </form>

      <div className="border-t border-slate-200 pt-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Quick Role Switcher (Synthetic Evaluation Personas)
        </p>
        <p className="mt-1 text-xs text-slate-600">
          Issues a server-signed HTTP-only session cookie for testing each protected role layout.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {DEMO_PERSONAS.map((persona) => (
            <button
              key={persona.role}
              type="button"
              disabled={loginMutation.isPending}
              onClick={() => {
                setFormError(null);
                setFieldErrors({});
                loginMutation.mutate({ demoRole: persona.role });
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-left transition hover:border-brand-500 hover:bg-brand-50/60 focus:outline-none focus:ring-2 focus:ring-brand-600 disabled:opacity-60"
            >
              <span className="block text-xs font-semibold text-slate-900">
                {persona.title}
              </span>
              <span className="block text-[11px] text-slate-500">
                {persona.email}
              </span>
              <span className="mt-1 block text-[11px] text-slate-600">
                {persona.description}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
