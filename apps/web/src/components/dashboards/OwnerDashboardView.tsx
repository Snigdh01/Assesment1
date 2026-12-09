"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Users } from "lucide-react";
import { ApiClientError, apiRequest } from "@/lib/http/client";
import type { Invitation, Project } from "@/types/domain";
import { InviteMemberForm } from "@/components/forms/InviteMemberForm";
import {
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
  StatusBadge,
} from "@/components/ui/StatusFeedback";

export function OwnerDashboardView({
  initialProjects,
  initialInvitations,
}: {
  initialProjects: Project[];
  initialInvitations: Invitation[];
}) {
  const projectsQuery = useQuery({
    queryKey: ["projects"],
    queryFn: () => apiRequest<{ projects: Project[] }>("/api/projects"),
    initialData: { projects: initialProjects },
    staleTime: 30_000,
  });

  const invitationsQuery = useQuery({
    queryKey: ["invitations"],
    queryFn: () =>
      apiRequest<{ invitations: Invitation[] }>("/api/invitations"),
    initialData: { invitations: initialInvitations },
    staleTime: 30_000,
  });

  const projects = projectsQuery.data?.projects ?? [];
  const invitations = invitationsQuery.data?.invitations ?? [];

  return (
    <div className="space-y-8">
      <section aria-label="Organization summary" className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Tenant Projects
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {projects.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Pending Invitations
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {invitations.filter((inv) => inv.status === "pending").length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Tenant Isolation
          </p>
          <p className="mt-2 text-sm font-semibold text-emerald-700">
            Enforced Server-Side
          </p>
        </div>
      </section>

      <section
        aria-labelledby="owner-projects-heading"
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2
          id="owner-projects-heading"
          className="text-base font-bold text-slate-900"
        >
          Organization Projects
        </h2>
        <div className="mt-4">
          {projectsQuery.isLoading ? <LoadingSkeleton rows={2} /> : null}
          {projectsQuery.isError ? (
            <ErrorBanner
              message={
                projectsQuery.error instanceof ApiClientError
                  ? projectsQuery.error.message
                  : "Could not load projects."
              }
              onRetry={() => void projectsQuery.refetch()}
            />
          ) : null}
          {!projectsQuery.isLoading && projects.length === 0 ? (
            <EmptyState
              title="No active projects"
              description="Projects created by project managers will appear here."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {projects.map((project) => (
                <article
                  key={project.id}
                  className="rounded-xl border border-slate-200 p-4 transition hover:border-brand-500"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-semibold text-brand-700">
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
                    <span>Due {project.dueDate}</span>
                    <Link
                      href={`/workspace/projects/${project.id}`}
                      className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline"
                    >
                      Inspect project
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section
          id="invite-member"
          aria-labelledby="invite-member-heading"
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2
            id="invite-member-heading"
            className="text-base font-bold text-slate-900"
          >
            Invite Team Member
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Assign least-privilege roles when onboarding colleagues into your organization.
          </p>
          <div className="mt-4">
            <InviteMemberForm />
          </div>
        </section>

        <section
          aria-labelledby="invitations-list-heading"
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2
            id="invitations-list-heading"
            className="flex items-center gap-2 text-base font-bold text-slate-900"
          >
            <Users className="h-4 w-4 text-slate-500" aria-hidden="true" />
            Recent Invitations
          </h2>
          <div className="mt-4 space-y-3">
            {invitationsQuery.isError ? (
              <ErrorBanner
                message="Unable to load invitations."
                onRetry={() => void invitationsQuery.refetch()}
              />
            ) : null}
            {invitations.length === 0 ? (
              <EmptyState
                title="No invitations sent"
                description="Send an invite on the left to add teammates."
              />
            ) : (
              invitations.map((invite) => (
                <div
                  key={invite.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-medium text-slate-900">{invite.email}</p>
                    <p className="text-xs text-slate-500">
                      Role: {invite.role.replace(/_/g, " ")}
                    </p>
                  </div>
                  <StatusBadge
                    value={invite.status}
                    tone={invite.status === "accepted" ? "success" : "warning"}
                  />
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
