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
import { canAccessDashboardRoute, type DashboardRouteKey } from "@/lib/auth/rbac";
import { cn } from "@/lib/utils/cn";
import type { ClinicRole } from "@/types/database.types";

interface DashboardNavProps {
  role: ClinicRole;
  clinicSlug: string;
  onNavigate?: () => void;
}

interface NavItem {
  href: DashboardRouteKey;
  label: string;
  doctorLabel?: string;
  receptionistLabel?: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
}

const NAV_ITEMS: readonly NavItem[] = [
  { href: "/dashboard", label: "Ringkasan", icon: LayoutDashboard, exact: true },
  {
    href: "/dashboard/appointments",
    label: "Kalender & Janji",
    doctorLabel: "Jadwal Saya",
    receptionistLabel: "Antrean & Kalender",
    icon: CalendarCheck2,
  },
  {
    href: "/dashboard/patients",
    label: "Pasien",
    doctorLabel: "Pasien & EMR",
    icon: Users,
  },
  { href: "/dashboard/billing", label: "Kasir & Kuitansi", icon: ReceiptText },
  { href: "/dashboard/crm", label: "CRM & Recall", icon: HeartHandshake },
  {
    href: "/dashboard/schedules",
    label: "Jadwal Praktik",
    doctorLabel: "Jadwal & Cuti",
    icon: CalendarClock,
  },
  { href: "/dashboard/reports", label: "Laporan", icon: BarChart3 },
  { href: "/dashboard/doctors", label: "Dokter", icon: Stethoscope },
  { href: "/dashboard/services", label: "Layanan", icon: BriefcaseMedical },
  { href: "/dashboard/staff", label: "Tim & Peran", icon: UserCog },
  { href: "/dashboard/settings", label: "Pengaturan Klinik", icon: Settings },
  { href: "/dashboard/profile", label: "Profil Saya", icon: UserCircle },
];

function getLabelForRole(item: NavItem, role: ClinicRole): string {
  if (role === "doctor" && item.doctorLabel) return item.doctorLabel;
  if (role === "receptionist" && item.receptionistLabel) return item.receptionistLabel;
  return item.label;
}

export function DashboardNav({ role, clinicSlug, onNavigate }: DashboardNavProps) {
  const pathname = usePathname();

  const visibleItems = NAV_ITEMS.filter((item) => canAccessDashboardRoute(role, item.href));

  return (
    <nav aria-label="Navigasi dashboard" className="flex flex-col gap-1">
      {visibleItems.map((item) => {
        const isActive = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        const label = getLabelForRole(item, role);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex min-h-10 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-150",
              isActive
                ? "bg-[#1C1B19] text-[#FAF7F2] shadow-xs"
                : "text-[#5A554E] hover:bg-[#EFE7DA]/70 hover:text-[#1C1B19]"
            )}
          >
            <Icon
              className={cn("h-4 w-4 shrink-0", isActive ? "text-[#DFC180]" : "text-[#8B8378]")}
              aria-hidden="true"
            />
            <span>{label}</span>
          </Link>
        );
      })}

      <div className="mt-4 border-t border-[#E7DFD3] pt-4">
        <Link
          href={`/${clinicSlug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-10 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#5A554E] transition-colors hover:bg-[#EFE7DA]/70 hover:text-[#1C1B19]"
        >
          <ExternalLink className="h-4 w-4 shrink-0 text-[#9B7532]" aria-hidden="true" />
          <span>Halaman Booking Publik</span>
        </Link>
      </div>
    </nav>
  );
}
