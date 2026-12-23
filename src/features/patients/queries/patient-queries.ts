import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface PatientListItem {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  appointments_count: number;
  last_appointment_at: string | null;
}

export async function listClinicPatients(clinicId: string): Promise<PatientListItem[]> {
  const supabase = await createSupabaseServerClient();

  const [patientsRes, appointmentsRes] = await Promise.all([
    supabase
      .from("patients")
      .select("id, full_name, phone, email")
      .eq("clinic_id", clinicId)
      .order("full_name", { ascending: true })
      .limit(300),
    supabase
      .from("appointments")
      .select("patient_id, starts_at")
      .eq("clinic_id", clinicId)
      .order("starts_at", { ascending: false })
      .limit(1000),
  ]);

  if (patientsRes.error || !patientsRes.data) {
    return [];
  }

  const statsByPatient = new Map<string, { count: number; latest: string | null }>();
  for (const appt of appointmentsRes.data ?? []) {
    const existing = statsByPatient.get(appt.patient_id);
    if (!existing) {
      statsByPatient.set(appt.patient_id, { count: 1, latest: appt.starts_at });
    } else {
      existing.count += 1;
    }
  }

  return patientsRes.data.map((patient) => {
    const stats = statsByPatient.get(patient.id);
    return {
      ...patient,
      appointments_count: stats?.count ?? 0,
      last_appointment_at: stats?.latest ?? null,
    };
  });
}
