import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ClinicRole } from "@/types/database.types";

export interface StaffMemberItem {
  id: string;
  user_id: string;
  full_name: string;
  role: ClinicRole;
  is_active: boolean;
  created_at: string;
}

export async function listClinicStaff(clinicId: string): Promise<StaffMemberItem[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("clinic_members")
    .select("id, user_id, role, is_active, created_at, profiles!inner(full_name)")
    .eq("clinic_id", clinicId)
    .order("is_active", { ascending: false })
    .order("created_at", { ascending: true });

  if (error || !data) {
    return [];
  }

  return data.map((row) => {
    const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
    return {
      id: row.id,
      user_id: row.user_id,
      full_name: profile?.full_name || "Clinic Staff",
      role: row.role,
      is_active: row.is_active,
      created_at: row.created_at,
    };
  });
}
