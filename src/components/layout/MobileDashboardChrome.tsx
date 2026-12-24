"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  CalendarCheck2,
  CalendarClock,
  LayoutDashboard,
  LogOut,
  Menu,
  ReceiptText,
  Users,
  X,
} from "lucide-react";
import { DashboardNav } from "@/components/layout/DashboardNav";
import { RehaniLogo } from "@/components/shared/RehaniLogo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { signOutAction } from "@/features/auth/actions/auth-actions";
import type { DashboardRouteKey } from "@/lib/auth/rbac";
import { CLINIC_ROLE_LABELS } from "@/lib/constants/clinic";
import { cn } from "@/lib/utils/cn";
import type { ClinicRole } from "@/types/database.types";

interface MobileDashboardChromeProps {
  clinicName: string;
  clinicSlug: string;
  role: ClinicRole;
  userEmail: string;
}

interface MobileTabItem {
  href: DashboardRouteKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
}

const BOTTOM_TABS_BY_ROLE: Record<ClinicRole, readonly MobileTabItem[]> = {
  clinic_admin: [
    { href: "/dashboard", label: "Ringkasan", icon: LayoutDashboard, exact: true },
    { href: "/dashboard/appointments", label: "Kalender", icon: CalendarCheck2 },
    { href: "/dashboard/billing", label: "Kasir", icon: ReceiptText },
    { href: "/dashboard/reports", label: "Laporan", icon: BarChart3 },
  ],
  receptionist: [
    { href: "/dashboard", label: "Ringkasan", icon: LayoutDashboard, exact: true },
    { href: "/dashboard/appointments", label: "Antrean", icon: CalendarCheck2 },
    { href: "/dashboard/patients", label: "Pasien", icon: Users },
    { href: "/dashboard/billing", label: "Kasir", icon: ReceiptText },
  ],
  doctor: [
    { href: "/dashboard", label: "Ringkasan", icon: LayoutDashboard, exact: true },
    { href: "/dashboard/appointments", label: "Jadwal", icon: CalendarCheck2 },
    { href: "/dashboard/patients", label: "Pasien", icon: Users },
    { href: "/dashboard/schedules", label: "Cuti", icon: CalendarClock },
  ],
};

export function MobileDashboardChrome({
  clinicName,
  clinicSlug,
  role,
  userEmail,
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

  const bottomTabs = BOTTOM_TABS_BY_ROLE[role];
  const isRehani = clinicSlug === "rehani-dental-boutique";

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[#E7DFD3]/90 bg-[#FAF7F2]/92 px-4 py-3 backdrop-blur-md md:hidden print:hidden">
        <div className="min-w-0">
          {isRehani ? (
            <RehaniLogo variant="dark" compact />
          ) : (
            <p className="truncate font-serif text-base font-semibold tracking-tight text-[#1C1B19]">
              {clinicName}
            </p>
          )}
          <div className="mt-1 flex items-center gap-1.5">
            <Badge
              variant="secondary"
              className="border border-[#DFC180]/60 bg-white px-2 py-0 text-[10px] font-medium text-[#7A5B24]"
            >
              {CLINIC_ROLE_LABELS[role]}
            </Badge>
            <span className="truncate text-[11px] text-[#726B62]">/{clinicSlug}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Buka menu navigasi"
          aria-expanded={drawerOpen}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DFD5C5] bg-white text-[#1C1B19] transition-colors hover:bg-[#EFE7DA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59D4E]"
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
            className="fixed inset-0 bg-[#1C1B19]/45 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-[#FAF7F2] shadow-2xl">
            <div className="flex items-start justify-between gap-2 border-b border-[#E7DFD3] px-4 py-4">
              <div className="min-w-0 space-y-1.5">
                {isRehani ? (
                  <RehaniLogo variant="dark" compact />
                ) : (
                  <p className="truncate font-serif text-base font-semibold tracking-tight text-[#1C1B19]">
                    {clinicName}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge
                    variant="secondary"
                    className="border border-[#DFC180]/60 bg-white text-[#7A5B24]"
                  >
                    {CLINIC_ROLE_LABELS[role]}
                  </Badge>
                  <span className="truncate text-xs text-[#726B62]">/{clinicSlug}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Tutup menu"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#726B62] hover:bg-[#EFE7DA] hover:text-[#1C1B19]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-4">
              <DashboardNav
                role={role}
                clinicSlug={clinicSlug}
                onNavigate={() => setDrawerOpen(false)}
              />
            </div>

            <div className="border-t border-[#E7DFD3] p-4">
              <p className="mb-2 truncate text-xs text-[#726B62]">{userEmail}</p>
              <form action={signOutAction}>
                <Button
                  type="submit"
                  variant="outline"
                  size="sm"
                  className="h-10 w-full justify-start rounded-xl border-[#D7CCBC] bg-white text-[#1C1B19]"
                >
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
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E7DFD3] bg-[#FAF7F2]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden print:hidden"
      >
        <div className="grid grid-cols-5">
          {bottomTabs.map((tab) => {
            const isActive = tab.exact
              ? pathname === tab.href
              : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium transition-colors",
                  isActive ? "text-[#1C1B19]" : "text-[#8B8378] hover:text-[#1C1B19]"
                )}
              >
                <Icon
                  className={cn("h-5 w-5 shrink-0", isActive ? "text-[#9B7532]" : "text-[#8B8378]")}
                  aria-hidden="true"
                />
                <span className="truncate">{tab.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex min-h-14 flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium text-[#8B8378] transition-colors hover:text-[#1C1B19]"
          >
            <Menu className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Menu</span>
          </button>
        </div>
      </nav>
    </>
  );
}
