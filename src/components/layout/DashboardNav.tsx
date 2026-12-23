"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BriefcaseMedical,
  CalendarCheck2,
  CalendarClock,
  ExternalLink,
  LayoutDashboard,
  Settings,
  Stethoscope,
  UserCog,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { ClinicRole } from "@/types/database.types";

interface DashboardNavProps {
  role: ClinicRole;
  clinicSlug: string;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
  adminOnly?: boolean;
}

const NAV_ITEMS: readonly NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/appointments", label: "Appointments", icon: CalendarCheck2 },
  { href: "/dashboard/patients", label: "Patients", icon: Users },
  { href: "/dashboard/doctors", label: "Doctors", icon: Stethoscope },
  { href: "/dashboard/services", label: "Services", icon: BriefcaseMedical },
  { href: "/dashboard/schedules", label: "Schedules", icon: CalendarClock },
  { href: "/dashboard/staff", label: "Staff", icon: UserCog },
  { href: "/dashboard/settings", label: "Settings", icon: Settings, adminOnly: true },
];

export function DashboardNav({ role, clinicSlug }: DashboardNavProps) {
  const pathname = usePathname();

  const visibleItems = NAV_ITEMS.filter((item) => !item.adminOnly || role === "clinic_admin");

  return (
    <nav aria-label="Dashboard navigation" className="flex flex-col gap-1">
      {visibleItems.map((item) => {
        const isActive = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </Link>
        );
      })}

      <div className="mt-4 border-t border-border pt-4">
        <Link
          href={`/${clinicSlug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          <ExternalLink className="h-4 w-4 shrink-0" />
          <span>Public booking page</span>
        </Link>
      </div>
    </nav>
  );
}
