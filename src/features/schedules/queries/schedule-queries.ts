import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface ScheduleDoctorOption {
  id: string;
  full_name: string;
  member_id: string | null;
  is_active: boolean;
}

export interface WeeklyScheduleItem {
  id: string;
  doctor_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  is_active: boolean;
}

export interface ScheduleOverrideItem {
  id: string;
  doctor_id: string;
  override_date: string;
  is_day_off: boolean;
  start_time: string | null;
  end_time: string | null;
  reason: string | null;
}

export interface ClinicScheduleData {
  doctors: ScheduleDoctorOption[];
  weeklySchedules: WeeklyScheduleItem[];
  overrides: ScheduleOverrideItem[];
  doctorCanManageOwnOverrides: boolean;
}

export async function getClinicScheduleData(clinicId: string): Promise<ClinicScheduleData> {
  const supabase = await createSupabaseServerClient();

  const [clinicRes, doctorsRes, schedulesRes, overridesRes] = await Promise.all([
    supabase
      .from("clinics")
      .select("doctor_can_manage_own_overrides")
      .eq("id", clinicId)
      .maybeSingle(),
    supabase
      .from("doctors")
      .select("id, full_name, member_id, is_active")
      .eq("clinic_id", clinicId)
      .order("is_active", { ascending: false })
      .order("full_name", { ascending: true }),
    supabase
      .from("doctor_schedules")
      .select("id, doctor_id, day_of_week, start_time, end_time, is_active")
      .eq("clinic_id", clinicId)
      .order("day_of_week", { ascending: true })
      .order("start_time", { ascending: true }),
    supabase
      .from("schedule_overrides")
      .select("id, doctor_id, override_date, is_day_off, start_time, end_time, reason")
      .eq("clinic_id", clinicId)
      .order("override_date", { ascending: true })
      .order("start_time", { ascending: true }),
  ]);

  return {
    doctors: doctorsRes.data ?? [],
    weeklySchedules: schedulesRes.data ?? [],
    overrides: overridesRes.data ?? [],
    doctorCanManageOwnOverrides: clinicRes.data?.doctor_can_manage_own_overrides ?? false,
  };
}
