import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AppointmentSource, AppointmentStatus } from "@/types/database.types";

export interface AppointmentListItem {
  id: string;
  doctor_id: string;
  doctor_name: string;
  service_id: string;
  service_name: string;
  duration_minutes: number;
  patient_id: string;
  patient_name: string;
  patient_phone: string;
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
  source: AppointmentSource;
  patient_notes: string | null;
}

export interface AppointmentBookingContext {
  doctors: Array<{ id: string; full_name: string; is_active: boolean }>;
  services: Array<{ id: string; name: string; duration_minutes: number; is_active: boolean }>;
  doctorServices: Array<{ doctor_id: string; service_id: string }>;
  patients: Array<{ id: string; full_name: string; phone: string }>;
}

export async function listClinicAppointments(clinicId: string): Promise<AppointmentListItem[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("appointments")
    .select(
      "id, doctor_id, service_id, patient_id, starts_at, ends_at, status, source, patient_notes, doctors!inner(full_name), services!inner(name, duration_minutes), patients!inner(full_name, phone)"
    )
    .eq("clinic_id", clinicId)
    .order("starts_at", { ascending: false })
    .limit(200);

  if (error || !data) {
    return [];
  }

  return data.map((row) => {
    const doctor = Array.isArray(row.doctors) ? row.doctors[0] : row.doctors;
    const service = Array.isArray(row.services) ? row.services[0] : row.services;
    const patient = Array.isArray(row.patients) ? row.patients[0] : row.patients;

    return {
      id: row.id,
      doctor_id: row.doctor_id,
      doctor_name: doctor?.full_name ?? "Doctor",
      service_id: row.service_id,
      service_name: service?.name ?? "Service",
      duration_minutes: service?.duration_minutes ?? 30,
      patient_id: row.patient_id,
      patient_name: patient?.full_name ?? "Patient",
      patient_phone: patient?.phone ?? "",
      starts_at: row.starts_at,
      ends_at: row.ends_at,
      status: row.status,
      source: row.source,
      patient_notes: row.patient_notes,
    };
  });
}

export async function getAppointmentBookingContext(
  clinicId: string
): Promise<AppointmentBookingContext> {
  const supabase = await createSupabaseServerClient();

  const [doctorsRes, servicesRes, pairingsRes, patientsRes] = await Promise.all([
    supabase
      .from("doctors")
      .select("id, full_name, is_active")
      .eq("clinic_id", clinicId)
      .order("full_name", { ascending: true }),
    supabase
      .from("services")
      .select("id, name, duration_minutes, is_active")
      .eq("clinic_id", clinicId)
      .order("name", { ascending: true }),
    supabase
      .from("doctor_services")
      .select("doctor_id, service_id")
      .eq("clinic_id", clinicId),
    supabase
      .from("patients")
      .select("id, full_name, phone")
      .eq("clinic_id", clinicId)
      .order("full_name", { ascending: true })
      .limit(200),
  ]);

  return {
    doctors: doctorsRes.data ?? [],
    services: servicesRes.data ?? [],
    doctorServices: pairingsRes.data ?? [],
    patients: patientsRes.data ?? [],
  };
}
