import type { ClinicRole } from "@/types/database.types";

export type DashboardRouteKey =
  | "/dashboard"
  | "/dashboard/appointments"
  | "/dashboard/patients"
  | "/dashboard/billing"
  | "/dashboard/crm"
  | "/dashboard/schedules"
  | "/dashboard/reports"
  | "/dashboard/doctors"
  | "/dashboard/services"
  | "/dashboard/staff"
  | "/dashboard/settings"
  | "/dashboard/profile";

export const ROUTE_ALLOWED_ROLES: Record<DashboardRouteKey, readonly ClinicRole[]> = {
  "/dashboard": ["clinic_admin", "doctor", "receptionist"],
  "/dashboard/appointments": ["clinic_admin", "doctor", "receptionist"],
  "/dashboard/patients": ["clinic_admin", "doctor", "receptionist"],
  "/dashboard/billing": ["clinic_admin", "receptionist"],
  "/dashboard/crm": ["clinic_admin", "receptionist"],
  "/dashboard/schedules": ["clinic_admin", "doctor", "receptionist"],
  "/dashboard/reports": ["clinic_admin"],
  "/dashboard/doctors": ["clinic_admin"],
  "/dashboard/services": ["clinic_admin"],
  "/dashboard/staff": ["clinic_admin"],
  "/dashboard/settings": ["clinic_admin"],
  "/dashboard/profile": ["clinic_admin", "doctor", "receptionist"],
};

export function canAccessDashboardRoute(
  role: ClinicRole,
  route: DashboardRouteKey
): boolean {
  return ROUTE_ALLOWED_ROLES[route].includes(role);
}

export function canAccessEmr(role: ClinicRole): boolean {
  return role === "clinic_admin" || role === "doctor";
}

export function canManageFrontOffice(role: ClinicRole): boolean {
  return role === "clinic_admin" || role === "receptionist";
}
