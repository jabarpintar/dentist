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

export interface PendingStaffInvitation {
  id: string;
  email: string;
  role: ClinicRole;
  invite_token: string;
  expires_at: string;
  created_at: string;
}

export async function listPendingStaffInvitations(
  clinicId: string
): Promise<PendingStaffInvitation[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("clinic_invitations")
    .select("id, email, role, invite_token, expires_at, created_at")
    .eq("clinic_id", clinicId)
    .is("accepted_at", null)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error || !data) {
    return [];
  }

  return data;
}

export interface ClinicInvitationPreview {
  clinic_name: string;
  clinic_slug: string;
  email: string;
  role: ClinicRole;
  expires_at: string;
  is_accepted: boolean;
  is_expired: boolean;
}

export async function getClinicInvitationPreview(
  rawToken: string
): Promise<ClinicInvitationPreview | null> {
  const trimmed = rawToken.trim();
  if (trimmed.length < 16) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("get_clinic_invitation_preview", {
    p_token: trimmed,
  });

  if (error || !data || data.length === 0) {
    return null;
  }

  return data[0] ?? null;
}
