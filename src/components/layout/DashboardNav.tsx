"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BriefcaseMedical,
  CalendarCheck2,
  CalendarClock,
  ExternalLink,
  HeartHandshake,
  LayoutDashboard,
  ReceiptText,
  Settings,
  Stethoscope,
  UserCircle,
  UserCog,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { ClinicRole } from "@/types/database.types";

interface DashboardNavProps {
  role: ClinicRole;
  clinicSlug: string;
  onNavigate?: () => void;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
  adminOnly?: boolean;
}

const NAV_ITEMS: readonly NavItem[] = [
  { href: "/dashboard", label: "Ringkasan", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/appointments", label: "Janji Temu", icon: CalendarCheck2 },
  { href: "/dashboard/patients", label: "Pasien", icon: Users },
  { href: "/dashboard/billing", label: "Kasir & Kuitansi", icon: ReceiptText },
  { href: "/dashboard/reports", label: "Laporan", icon: BarChart3, adminOnly: true },
  { href: "/dashboard/crm", label: "CRM & Recall", icon: HeartHandshake },
  { href: "/dashboard/doctors", label: "Dokter", icon: Stethoscope },
  { href: "/dashboard/services", label: "Layanan", icon: BriefcaseMedical },
  { href: "/dashboard/schedules", label: "Jadwal Praktik", icon: CalendarClock },
  { href: "/dashboard/staff", label: "Tim & Peran", icon: UserCog },
  { href: "/dashboard/settings", label: "Pengaturan Klinik", icon: Settings, adminOnly: true },
  { href: "/dashboard/profile", label: "Profil Saya", icon: UserCircle },
];

export function DashboardNav({ role, clinicSlug, onNavigate }: DashboardNavProps) {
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
            onClick={onNavigate}
            className={cn(
              "flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-primary text-primary-foreground shadow-xs"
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
          <span>Halaman Booking Publik</span>
        </Link>
      </div>
    </nav>
  );
}
