import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AppointmentStatus } from "@/types/database.types";

export interface PatientPortalAppointment {
  appointment_id: string;
  booking_token: string;
  clinic_name: string;
  clinic_slug: string;
  clinic_timezone: string;
  clinic_address: string | null;
  clinic_phone: string | null;
  doctor_name: string;
  service_name: string;
  duration_minutes: number;
  patient_name: string;
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
}

export async function listMyPatientAppointments(): Promise<PatientPortalAppointment[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("get_my_patient_appointments");

  if (error || !data) {
    return [];
  }

  return data;
}
