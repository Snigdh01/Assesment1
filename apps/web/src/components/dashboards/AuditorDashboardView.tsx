"use client";

import React, { useState } from "react";
import { Lock } from "lucide-react";
import type { AuditEvent } from "@/types/domain";
import { EmptyState, StatusBadge } from "@/components/ui/StatusFeedback";

export function AuditorDashboardView({
  initialEvents,
}: {
  initialEvents: AuditEvent[];
}) {
  const [search, setSearch] = useState("");

  const filtered = initialEvents.filter((event) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      event.action.toLowerCase().includes(q) ||
      event.actorName.toLowerCase().includes(q) ||
      event.summary.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
          <Lock className="h-4 w-4 text-slate-500" aria-hidden="true" />
          Read-only compliance scope: auditors cannot mutate projects, tasks, or invitations.
        </div>
        <div className="w-full sm:w-64">
          <label htmlFor="audit-search" className="sr-only">
            Filter audit events
          </label>
          <input
            id="audit-search"
            type="search"
            placeholder="Search actor, action, or summary..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching audit records"
          description="Try clearing your search filter to inspect all organization events."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <th className="px-4 py-3 font-semibold">Timestamp</th>
                <th className="px-4 py-3 font-semibold">Actor</th>
                <th className="px-4 py-3 font-semibold">Action</th>
                <th className="px-4 py-3 font-semibold">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((event) => (
                <tr key={event.id}>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">
                    {new Date(event.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-slate-900">
                    <span className="font-medium">{event.actorName}</span>
                    <span className="ml-2 text-xs text-slate-500">
                      ({event.actorRole.replace(/_/g, " ")})
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge value={event.action} tone="info" />
                  </td>
                  <td className="px-4 py-3 text-slate-700">{event.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
