"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck2,
  LayoutDashboard,
  LogOut,
  Menu,
  ReceiptText,
  Users,
  X,
} from "lucide-react";
import { ClinicSwitcher } from "@/components/layout/ClinicSwitcher";
import { DashboardNav } from "@/components/layout/DashboardNav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { signOutAction } from "@/features/auth/actions/auth-actions";
import type { UserClinicMembership } from "@/lib/auth/session";
import { CLINIC_ROLE_LABELS } from "@/lib/constants/clinic";
import { cn } from "@/lib/utils/cn";
import type { ClinicRole } from "@/types/database.types";

interface MobileDashboardChromeProps {
  clinicId: string;
  clinicName: string;
  clinicSlug: string;
  role: ClinicRole;
  userEmail: string;
  clinics: UserClinicMembership[];
}

const BOTTOM_TABS = [
  { href: "/dashboard", label: "Ringkasan", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/appointments", label: "Janji Temu", icon: CalendarCheck2 },
  { href: "/dashboard/patients", label: "Pasien", icon: Users },
  { href: "/dashboard/billing", label: "Kasir", icon: ReceiptText },
] as const;

export function MobileDashboardChrome({
  clinicId,
  clinicName,
  clinicSlug,
  role,
  userEmail,
  clinics,
}: MobileDashboardChromeProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  React.useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    if (!drawerOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setDrawerOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border/80 bg-background/90 px-4 py-3 backdrop-blur-md md:hidden print:hidden">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold tracking-tight text-foreground">
            {clinicName}
          </p>
          <div className="mt-0.5 flex items-center gap-1.5">
            <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
              {CLINIC_ROLE_LABELS[role]}
            </Badge>
            <span className="truncate text-[11px] text-muted-foreground">/{clinicSlug}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Buka menu navigasi"
          aria-expanded={drawerOpen}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      {drawerOpen ? (
        <div
          className="fixed inset-0 z-50 md:hidden print:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu Navigasi Dashboard"
        >
          <div
            className="fixed inset-0 bg-foreground/40 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-background shadow-xl">
            <div className="flex items-start justify-between gap-2 border-b border-border px-4 py-4">
              <div className="min-w-0 space-y-1">
                <p className="truncate text-base font-semibold tracking-tight text-foreground">
                  {clinicName}
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="secondary">{CLINIC_ROLE_LABELS[role]}</Badge>
                  <span className="truncate text-xs text-muted-foreground">/{clinicSlug}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Tutup menu"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-4">
              <div className="mb-4 px-1">
                <ClinicSwitcher
                  activeClinicId={clinicId}
                  clinics={clinics}
                  canCreateBranch={role === "clinic_admin"}
                />
              </div>
              <DashboardNav
                role={role}
                clinicSlug={clinicSlug}
                onNavigate={() => setDrawerOpen(false)}
              />
            </div>

            <div className="border-t border-border p-4">
              <p className="mb-2 truncate text-xs text-muted-foreground">{userEmail}</p>
              <form action={signOutAction}>
                <Button type="submit" variant="outline" size="sm" className="h-10 w-full justify-start">
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Keluar</span>
                </Button>
              </form>
            </div>
          </div>
        </div>
      ) : null}

      <nav
        aria-label="Navigasi cepat mobile"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border/80 bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden print:hidden"
      >
        <div className="grid grid-cols-5">
          {BOTTOM_TABS.map((tab) => {
            const isActive =
              "exact" in tab && tab.exact
                ? pathname === tab.href
                : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium transition-colors",
                  isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="truncate">{tab.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex min-h-14 flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <Menu className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Menu</span>
          </button>
        </div>
      </nav>
    </>
  );
}
