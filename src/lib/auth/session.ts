import "server-only";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ClinicRole } from "@/types/database.types";
import type { User } from "@supabase/supabase-js";

export interface ActiveClinicContext {
  user: User;
  memberId: string;
  clinicId: string;
  clinicSlug: string;
  clinicName: string;
  clinicTimezone: string;
  role: ClinicRole;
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

export async function getActiveClinicContext(): Promise<ActiveClinicContext | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return null;
  }

  const { data: membership, error: membershipError } = await supabase
    .from("clinic_members")
    .select("id, clinic_id, role, clinics!inner(slug, name, timezone, is_active)")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (membershipError || !membership) {
    return null;
  }

  const clinic = Array.isArray(membership.clinics) ? membership.clinics[0] : membership.clinics;
  if (!clinic || !clinic.is_active) {
    return null;
  }

  return {
    user,
    memberId: membership.id,
    clinicId: membership.clinic_id,
    clinicSlug: clinic.slug,
    clinicName: clinic.name,
    clinicTimezone: clinic.timezone,
    role: membership.role,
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
