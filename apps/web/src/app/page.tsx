import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Layers, Lock, ShieldCheck, Sparkles } from "lucide-react";
import { getRoleHomePath } from "@/lib/auth/roles";
import { getCurrentSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getCurrentSession();
  if (session) {
    redirect(getRoleHomePath(session.role));
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-950 text-white">
      {/* Ambient background glow */}
      <div
        className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[860px] -translate-x-1/2 rounded-full bg-gradient-to-tr from-brand-600/25 via-indigo-500/20 to-cyan-400/15 blur-3xl"
        aria-hidden="true"
      />
      <div className="bg-grid-slate pointer-events-none absolute inset-0" aria-hidden="true" />

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-indigo-600 font-bold text-white shadow-lg shadow-brand-600/30">
            W
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight">WorkSphere</span>
            <span className="ml-2 hidden rounded-full border border-slate-700 bg-slate-900/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-300 sm:inline-block">
              SaaS Platform
            </span>
          </div>
        </div>
        <Link
          href="/login"
          className="rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-brand-600/25 transition hover:-translate-y-0.5 hover:from-brand-500 hover:to-indigo-500 focus:outline-none focus:ring-2 focus:ring-brand-400"
        >
          Sign in
        </Link>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-6 py-14 sm:py-24">
        <div className="max-w-3xl space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold text-indigo-200 backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-indigo-300" aria-hidden="true" />
            Multi-Tenant Project Management &amp; Workflow Automation
          </span>
          <h1 className="bg-gradient-to-br from-white via-slate-100 to-slate-400 bg-clip-text text-4xl font-extrabold tracking-tight text-transparent sm:text-6xl sm:leading-[1.1]">
            Plan projects, automate workflows, and isolate every tenant.
          </h1>
          <p className="text-base leading-relaxed text-slate-300 sm:text-lg">
            WorkSphere isolates organizations by tenant, adapts navigation and capabilities to each business role, and enforces every input, session, and concurrency boundary on the server.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-brand-600/30 transition hover:-translate-y-0.5 hover:from-brand-500 hover:to-indigo-500 focus:outline-none focus:ring-2 focus:ring-brand-400"
            >
              Open Workspace Sign-In
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/workspace"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/80 px-6 py-3.5 text-sm font-semibold text-slate-200 backdrop-blur transition hover:border-slate-600 hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-500"
            >
              Test Protected Route Redirect
            </Link>
          </div>
        </div>

        <section
          aria-label="Architecture pillars"
          className="mt-16 grid gap-6 sm:grid-cols-3"
        >
          <div className="group rounded-2xl border border-slate-800/90 bg-slate-900/60 p-6 backdrop-blur transition hover:-translate-y-1 hover:border-blue-500/40 hover:bg-slate-900/90">
            <div className="inline-flex rounded-xl bg-blue-500/10 p-2.5 text-blue-400 ring-1 ring-blue-500/20">
              <Layers className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-base font-bold text-white">Role-Specific Layouts</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Dedicated App Router layouts for Platform Administrators, Organization Owners, Project Managers, Team Members, and Auditors.
            </p>
          </div>
          <div className="group rounded-2xl border border-slate-800/90 bg-slate-900/60 p-6 backdrop-blur transition hover:-translate-y-1 hover:border-emerald-500/40 hover:bg-slate-900/90">
            <div className="inline-flex rounded-xl bg-emerald-500/10 p-2.5 text-emerald-400 ring-1 ring-emerald-500/20">
              <Lock className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-base font-bold text-white">Server-Verified Auth</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Signed HTTP-only cookies and JWT refresh rotation verified on the server—never trusting client-only state.
            </p>
          </div>
          <div className="group rounded-2xl border border-slate-800/90 bg-slate-900/60 p-6 backdrop-blur transition hover:-translate-y-1 hover:border-amber-500/40 hover:bg-slate-900/90">
            <div className="inline-flex rounded-xl bg-amber-500/10 p-2.5 text-amber-400 ring-1 ring-amber-500/20">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-base font-bold text-white">Typed &amp; Tested End-to-End</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Shared Zod schemas, TanStack Query mutations, optimistic concurrency control, and full Vitest, Supertest, Pytest &amp; Playwright coverage.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
