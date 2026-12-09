"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import clsx from "clsx";
import { Building2, LogOut, Menu, ShieldCheck, X } from "lucide-react";
import { ROLE_METADATA } from "@/lib/auth/roles";
import { apiRequest } from "@/lib/http/client";
import type { SessionUser } from "@/types/domain";
import { RoleBadge } from "@/components/ui/StatusFeedback";

interface RoleShellProps {
  user: SessionUser;
  layoutTitle: string;
  layoutSubtitle: string;
  accentClass?: string;
  children: React.ReactNode;
}

export function RoleShell({
  user,
  layoutTitle,
  layoutSubtitle,
  accentClass = "bg-brand-600",
  children,
}: RoleShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const meta = ROLE_METADATA[user.role];

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await apiRequest("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  const navContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-center gap-2.5 border-b border-slate-200 px-4 py-4">
          <div
            className={clsx(
              "flex h-9 w-9 items-center justify-center rounded-lg text-white font-bold shadow-sm",
              accentClass,
            )}
          >
            W
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-900">
              WorkSphere
            </p>
            <p className="truncate text-xs text-slate-500">
              {user.organizationName}
            </p>
          </div>
        </div>

        <div className="border-b border-slate-200 bg-slate-50/80 px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <RoleBadge role={user.role} />
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Server Verified
            </span>
          </div>
          <p className="mt-2 truncate text-xs font-semibold text-slate-800">
            {user.fullName}
          </p>
          <p className="truncate text-xs text-slate-500">{user.email}</p>
        </div>

        <nav aria-label={`${meta.label} navigation`} className="space-y-1 p-3">
          {meta.navItems.map((item) => {
            const baseHref = item.href.split("#")[0];
            const isActive = pathname === baseHref;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                aria-current={isActive ? "page" : undefined}
                className={clsx(
                  "block rounded-xl px-3 py-2.5 text-sm transition focus:outline-none focus:ring-2 focus:ring-brand-600",
                  isActive
                    ? "border border-brand-200/80 bg-gradient-to-r from-brand-50 to-indigo-50/70 font-semibold text-brand-900 shadow-sm"
                    : "text-slate-700 hover:bg-slate-100/80 hover:text-slate-900",
                )}
              >
                <span className="block">{item.label}</span>
                <span className="block text-xs font-normal text-slate-500">
                  {item.description}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-slate-200 p-3 space-y-2">
        <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
          <Building2 className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          <span className="truncate">Tenant: {user.organizationId}</span>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-600 disabled:opacity-60"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          {signingOut ? "Signing out..." : "Sign out"}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-brand-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside className="hidden w-72 shrink-0 border-r border-slate-200 bg-white lg:block">
          {navContent}
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen ? (
          <div
            className="fixed inset-0 z-40 flex lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile workspace navigation"
          >
            <div
              className="fixed inset-0 bg-slate-900/40"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-50 w-72 max-w-[85vw] bg-white shadow-xl">
              <div className="flex justify-end p-2">
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-600"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {navContent}
            </div>
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
            <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  aria-label="Open navigation menu"
                  aria-expanded={mobileOpen}
                  className="rounded-lg border border-slate-300 p-2 text-slate-700 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-600 lg:hidden"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <div>
                  <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                    {layoutTitle}
                  </h1>
                  <p className="text-xs text-slate-600 sm:text-sm">
                    {layoutSubtitle}
                  </p>
                </div>
              </div>

              <div className="hidden items-center gap-2 sm:flex">
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                  {user.organizationName}
                </span>
              </div>
            </div>
          </header>

          <main
            id="main-content"
            className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8"
          >
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
