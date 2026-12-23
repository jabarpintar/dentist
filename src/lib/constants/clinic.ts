import type { AppointmentStatus, ClinicRole } from "@/types/database.types";

export const CLINIC_ROLES: readonly ClinicRole[] = [
  "clinic_admin",
  "doctor",
  "receptionist",
] as const;

export const APPOINTMENT_STATUSES: readonly AppointmentStatus[] = [
  "pending",
  "confirmed",
  "checked_in",
  "completed",
  "cancelled",
  "no_show",
] as const;

export const SLOT_BLOCKING_STATUSES: readonly AppointmentStatus[] = [
  "pending",
  "confirmed",
  "checked_in",
] as const;

export const APPOINTMENT_STATUS_LABELS: Record<AppointmentStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  checked_in: "Checked In",
  completed: "Completed",
  cancelled: "Cancelled",
  no_show: "No Show",
};

export const CLINIC_ROLE_LABELS: Record<ClinicRole, string> = {
  clinic_admin: "Clinic Admin",
  doctor: "Doctor",
  receptionist: "Receptionist",
};
