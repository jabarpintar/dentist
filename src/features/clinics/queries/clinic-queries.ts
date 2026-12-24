import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database.types";

export type ClinicSettingsRecord = Pick<
  Database["public"]["Tables"]["clinics"]["Row"],
  | "id"
  | "name"
  | "slug"
  | "timezone"
  | "phone"
  | "email"
  | "address"
  | "description"
  | "logo_path"
  | "google_review_url"
  | "slot_interval_minutes"
  | "buffer_minutes"
  | "min_booking_notice_minutes"
  | "max_booking_advance_days"
  | "doctor_can_manage_own_overrides"
  | "is_active"
>;

export interface DashboardOverviewCounts {
  activeDoctorsCount: number;
  activeServicesCount: number;
  activeSchedulesCount: number;
}

export async function getClinicSettings(clinicId: string): Promise<ClinicSettingsRecord | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("clinics")
    .select(
      "id, name, slug, timezone, phone, email, address, description, logo_path, google_review_url, slot_interval_minutes, buffer_minutes, min_booking_notice_minutes, max_booking_advance_days, doctor_can_manage_own_overrides, is_active"
    )
    .eq("id", clinicId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return data;
}

export async function getDashboardOverviewCounts(
  clinicId: string
): Promise<DashboardOverviewCounts> {
  const supabase = await createSupabaseServerClient();

  const [doctorsResult, servicesResult, schedulesResult] = await Promise.all([
    supabase
      .from("doctors")
      .select("id", { count: "exact", head: true })
      .eq("clinic_id", clinicId)
      .eq("is_active", true),
    supabase
      .from("services")
      .select("id", { count: "exact", head: true })
      .eq("clinic_id", clinicId)
      .eq("is_active", true),
    supabase
      .from("doctor_schedules")
      .select("id", { count: "exact", head: true })
      .eq("clinic_id", clinicId)
      .eq("is_active", true),
  ]);

  return {
    activeDoctorsCount: doctorsResult.count ?? 0,
    activeServicesCount: servicesResult.count ?? 0,
    activeSchedulesCount: schedulesResult.count ?? 0,
  };
}
