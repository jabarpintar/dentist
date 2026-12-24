import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ClinicRole } from "@/types/database.types";
import type { User } from "@supabase/supabase-js";

export const ACTIVE_CLINIC_COOKIE = "dentist_active_clinic_id";

export interface UserClinicMembership {
  memberId: string;
  clinicId: string;
  clinicSlug: string;
  clinicName: string;
  clinicTimezone: string;
  role: ClinicRole;
}

export interface ActiveClinicContext extends UserClinicMembership {
  user: User;
}

export async function requireAuthenticatedUser(): Promise<User> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  return user;
}

async function fetchActiveMembershipsForUser(userId: string): Promise<UserClinicMembership[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("clinic_members")
    .select("id, clinic_id, role, clinics!inner(slug, name, timezone, is_active)")
    .eq("user_id", userId)
    .eq("is_active", true)
    .order("created_at", { ascending: true });

  if (error || !data) {
    return [];
  }

  const memberships: UserClinicMembership[] = [];
  for (const row of data) {
    const clinic = Array.isArray(row.clinics) ? row.clinics[0] : row.clinics;
    if (!clinic || !clinic.is_active) {
      continue;
    }
    memberships.push({
      memberId: row.id,
      clinicId: row.clinic_id,
      clinicSlug: clinic.slug,
      clinicName: clinic.name,
      clinicTimezone: clinic.timezone,
      role: row.role,
    });
  }

  return memberships;
}

export async function listUserClinics(): Promise<UserClinicMembership[]> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return [];
  }

  return fetchActiveMembershipsForUser(user.id);
}

export async function getActiveClinicContext(): Promise<ActiveClinicContext | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return null;
  }

  const memberships = await fetchActiveMembershipsForUser(user.id);
  if (memberships.length === 0) {
    return null;
  }

  const cookieStore = await cookies();
  const preferredClinicId = cookieStore.get(ACTIVE_CLINIC_COOKIE)?.value;
  // Always validate the cookie value against the authenticated user's own active memberships.
  const activeMembership =
    (preferredClinicId
      ? memberships.find((item) => item.clinicId === preferredClinicId)
      : undefined) ?? memberships[0];

  if (!activeMembership) {
    return null;
  }

  return {
    user,
    ...activeMembership,
  };
}

export async function requireClinicRole(
  allowedRoles: readonly ClinicRole[]
): Promise<ActiveClinicContext> {
  const context = await getActiveClinicContext();
  if (!context) {
    redirect("/login");
  }

  if (!allowedRoles.includes(context.role)) {
    throw new Error("FORBIDDEN");
  }

  return context;
}
