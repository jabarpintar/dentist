import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ClinicRole } from "@/types/database.types";

export interface DoctorListItem {
  id: string;
  full_name: string;
  specialty: string | null;
  bio: string | null;
  member_id: string | null;
  is_active: boolean;
  service_ids: string[];
}

export interface LinkableClinicMember {
  id: string;
  role: ClinicRole;
  full_name: string;
}

export async function listClinicDoctors(clinicId: string): Promise<DoctorListItem[]> {
  const supabase = await createSupabaseServerClient();

  const [doctorsRes, pairingsRes] = await Promise.all([
    supabase
      .from("doctors")
      .select("id, full_name, specialty, bio, member_id, is_active")
      .eq("clinic_id", clinicId)
      .order("is_active", { ascending: false })
      .order("full_name", { ascending: true }),
    supabase
      .from("doctor_services")
      .select("doctor_id, service_id")
      .eq("clinic_id", clinicId),
  ]);

  if (doctorsRes.error || !doctorsRes.data) {
    return [];
  }

  const servicesByDoctor = new Map<string, string[]>();
  for (const row of pairingsRes.data ?? []) {
    const existing = servicesByDoctor.get(row.doctor_id) ?? [];
    existing.push(row.service_id);
    servicesByDoctor.set(row.doctor_id, existing);
  }

  return doctorsRes.data.map((doctor) => ({
    ...doctor,
    service_ids: servicesByDoctor.get(doctor.id) ?? [],
  }));
}

export async function listLinkableClinicMembers(
  clinicId: string
): Promise<LinkableClinicMember[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("clinic_members")
    .select("id, role, profiles!inner(full_name)")
    .eq("clinic_id", clinicId)
    .eq("is_active", true)
    .order("created_at", { ascending: true });

  if (error || !data) {
    return [];
  }

  return data.map((row) => {
    const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
    return {
      id: row.id,
      role: row.role,
      full_name: profile?.full_name || "Staff member",
    };
  });
}
