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
  pending: "Menunggu Konfirmasi",
  confirmed: "Terkonfirmasi",
  checked_in: "Sudah Check-in",
  completed: "Selesai",
  cancelled: "Dibatalkan",
  no_show: "Tidak Hadir",
};

export const CLINIC_ROLE_LABELS: Record<ClinicRole, string> = {
  clinic_admin: "Admin Klinik",
  doctor: "Dokter",
  receptionist: "Resepsionis",
};
