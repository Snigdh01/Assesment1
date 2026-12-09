import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { getRoleHomePath } from "@/lib/auth/roles";
import { getCurrentSession } from "@/lib/auth/session";
import { LoginForm } from "@/components/forms/LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const session = await getCurrentSession();
  if (session) {
    redirect(getRoleHomePath(session.role));
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 px-4 py-12">
      <div
        className="pointer-events-none absolute -top-28 right-1/4 h-80 w-80 rounded-full bg-brand-600/20 blur-3xl"
        aria-hidden="true"
      />
      <div className="bg-grid-slate pointer-events-none absolute inset-0" aria-hidden="true" />

      <div className="relative z-10 w-full max-w-xl rounded-2xl border border-slate-200/80 bg-white/95 p-6 shadow-2xl shadow-slate-950/50 backdrop-blur sm:p-8">
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="text-xs font-semibold text-brand-700 transition hover:text-brand-800 hover:underline"
            >
              ← Back to WorkSphere overview
            </Link>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Tenant Isolated
            </span>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-indigo-600 font-bold text-white shadow-md">
              W
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Sign in to WorkSphere
              </h1>
              <p className="text-sm text-slate-600">
                Authenticate with evaluation credentials or choose a role persona below.
              </p>
            </div>
          </div>
        </div>

        <LoginForm />
      </div>
    </main>
  );
}
