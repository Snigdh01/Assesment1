"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Building2, ShieldAlert } from "lucide-react";
import { apiRequest, ApiClientError } from "@/lib/http/client";
import type { Organization } from "@/types/domain";
import { OrganizationForm } from "@/components/forms/OrganizationForm";
import {
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
  StatusBadge,
} from "@/components/ui/StatusFeedback";

export function AdminDashboardView({
  initialOrganizations,
}: {
  initialOrganizations: Organization[];
}) {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["organizations"],
    queryFn: () =>
      apiRequest<{ organizations: Organization[] }>("/api/organizations"),
    initialData: { organizations: initialOrganizations },
    staleTime: 30_000,
  });

  const organizations = data?.organizations ?? [];
  const totalMembers = organizations.reduce(
    (sum, org) => sum + org.memberCount,
    0,
  );
  const totalProjects = organizations.reduce(
    (sum, org) => sum + org.activeProjects,
    0,
  );

  return (
    <div className="space-y-8">
      <section aria-label="Platform metrics" className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Active Organizations
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {organizations.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Total Licensed Seats
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {totalMembers}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Tenant Projects
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {totalProjects}
          </p>
        </div>
      </section>

      <section
        aria-labelledby="tenant-directory-heading"
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="tenant-directory-heading"
              className="text-base font-bold text-slate-900"
            >
              Tenant Directory
            </h2>
            <p className="text-xs text-slate-600">
              Platform administrators oversee tenant metadata without bypassing data isolation boundaries.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-900">
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            Platform Admin Scope
          </span>
        </div>

        <div className="mt-4">
          {isLoading ? <LoadingSkeleton rows={2} /> : null}
          {isError ? (
            <ErrorBanner
              message={
                error instanceof ApiClientError
                  ? error.message
                  : "Failed to load tenant directory."
              }
              onRetry={() => void refetch()}
            />
          ) : null}
          {!isLoading && !isError && organizations.length === 0 ? (
            <EmptyState
              title="No organizations provisioned"
              description="Use the form below to onboard the first tenant organization."
            />
          ) : null}
          {!isLoading && !isError && organizations.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-3 pr-4 font-semibold">Organization</th>
                    <th className="py-3 pr-4 font-semibold">Slug</th>
                    <th className="py-3 pr-4 font-semibold">Plan</th>
                    <th className="py-3 pr-4 font-semibold">Members</th>
                    <th className="py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {organizations.map((org) => (
                    <tr key={org.id}>
                      <td className="py-3 pr-4 font-medium text-slate-900">
                        <span className="inline-flex items-center gap-2">
                          <Building2
                            className="h-4 w-4 text-slate-400"
                            aria-hidden="true"
                          />
                          {org.name}
                        </span>
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs text-slate-600">
                        {org.slug}
                      </td>
                      <td className="py-3 pr-4">
                        <StatusBadge value={org.plan} tone="info" />
                      </td>
                      <td className="py-3 pr-4 text-slate-700">
                        {org.memberCount}
                      </td>
                      <td className="py-3">
                        <StatusBadge
                          value={org.status}
                          tone={org.status === "healthy" ? "success" : "warning"}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>
      </section>

      <section
        id="provision-org"
        aria-labelledby="provision-org-heading"
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2
          id="provision-org-heading"
          className="text-base font-bold text-slate-900"
        >
          Provision New Organization
        </h2>
        <p className="mt-1 text-xs text-slate-600">
          Validated client-side and enforced on the server for platform administrators only.
        </p>
        <div className="mt-4">
          <OrganizationForm />
        </div>
      </section>
    </div>
  );
}
