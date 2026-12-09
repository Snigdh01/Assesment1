import Link from "next/link";
import { ShieldX } from "lucide-react";
import { getRoleHomePath, ROLE_METADATA } from "@/lib/auth/roles";
import { getCurrentSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function UnauthorizedPage() {
  const session = await getCurrentSession();
  const returnHref = session ? getRoleHomePath(session.role) : "/login";

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-700">
          <ShieldX className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">
          Access Restricted (403)
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {session
            ? `Your current role (${ROLE_METADATA[session.role].label}) does not have permission to view that layout.`
            : "You do not have permission to access this page."}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href={returnHref}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-600"
          >
            {session ? "Go to My Workspace" : "Sign in"}
          </Link>
        </div>
      </div>
    </main>
  );
}
