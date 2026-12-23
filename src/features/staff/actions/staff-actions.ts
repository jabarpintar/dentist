"use server";

import { revalidatePath } from "next/cache";
import { requireActionClinicContext } from "@/lib/auth/action-guard";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { fail, mapPostgresError, type ActionResult } from "@/types/action";
import {
  acceptStaffInvitationSchema,
  createStaffInvitationSchema,
  revokeStaffInvitationSchema,
  updateStaffMemberSchema,
  type AcceptStaffInvitationInput,
  type CreateStaffInvitationInput,
  type RevokeStaffInvitationInput,
  type UpdateStaffMemberInput,
} from "@/features/staff/schemas/staff-schemas";

export async function updateStaffMemberAction(
  input: UpdateStaffMemberInput
): Promise<ActionResult<{ id: string }>> {
  const parsed = updateStaffMemberSchema.safeParse(input);
  if (!parsed.success) {
    return fail("VALIDATION_ERROR", "Invalid staff membership update.");
  }

  const guard = await requireActionClinicContext(
    ["clinic_admin"],
    "Only clinic administrators can manage staff roles."
  );
  if (!guard.ok) {
    return guard;
  }
  const { context } = guard;

  const supabase = await createSupabaseServerClient();
  const { data: updated, error } = await supabase
    .from("clinic_members")
    .update({
      role: parsed.data.role,
      is_active: parsed.data.is_active,
    })
    .eq("id", parsed.data.id)
    .eq("clinic_id", context.clinicId)
    .select("id")
    .maybeSingle();

  if (error) {
    if (error.code === "23514") {
      return fail(
        "CONFLICT",
        "Cannot demote or deactivate the last active clinic administrator."
      );
    }
    return mapPostgresError(error);
  }
  if (!updated) {
    return fail("NOT_FOUND", "Staff member not found.");
  }

  revalidatePath("/dashboard/staff");
  revalidatePath("/dashboard/doctors");
  return { ok: true, data: { id: updated.id } };
}

export async function createStaffInvitationAction(
  input: CreateStaffInvitationInput
): Promise<ActionResult<{ id: string; invite_token: string }>> {
  const parsed = createStaffInvitationSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "VALIDATION_ERROR",
      "Please enter a valid email address and role.",
      parsed.error.flatten().fieldErrors
    );
  }

  const guard = await requireActionClinicContext(
    ["clinic_admin"],
    "Only clinic administrators can invite staff."
  );
  if (!guard.ok) {
    return guard;
  }
  const { context } = guard;

  const supabase = await createSupabaseServerClient();
  const { data: created, error } = await supabase
    .from("clinic_invitations")
    .insert({
      clinic_id: context.clinicId,
      email: parsed.data.email,
      role: parsed.data.role,
      invited_by_user_id: context.user.id,
    })
    .select("id, invite_token")
    .single();

  if (error || !created) {
    return mapPostgresError(error ?? {});
  }

  revalidatePath("/dashboard/staff");
  return { ok: true, data: created };
}

export async function revokeStaffInvitationAction(
  input: RevokeStaffInvitationInput
): Promise<ActionResult<{ id: string }>> {
  const parsed = revokeStaffInvitationSchema.safeParse(input);
  if (!parsed.success) {
    return fail("VALIDATION_ERROR", "Invalid invitation identifier.");
  }

  const guard = await requireActionClinicContext(
    ["clinic_admin"],
    "Only clinic administrators can revoke invitations."
  );
  if (!guard.ok) {
    return guard;
  }
  const { context } = guard;

  const supabase = await createSupabaseServerClient();
  const { data: deleted, error } = await supabase
    .from("clinic_invitations")
    .delete()
    .eq("id", parsed.data.id)
    .eq("clinic_id", context.clinicId)
    .select("id")
    .maybeSingle();

  if (error) {
    return mapPostgresError(error);
  }
  if (!deleted) {
    return fail("NOT_FOUND", "Invitation not found.");
  }

  revalidatePath("/dashboard/staff");
  return { ok: true, data: { id: deleted.id } };
}

export async function acceptStaffInvitationAction(
  input: AcceptStaffInvitationInput
): Promise<ActionResult<{ clinic_id: string; clinic_slug: string }>> {
  const parsed = acceptStaffInvitationSchema.safeParse(input);
  if (!parsed.success) {
    return fail("VALIDATION_ERROR", "Invalid invitation link.");
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return fail("UNAUTHORIZED", "Please sign in to accept this clinic invitation.");
  }

  const { data, error } = await supabase.rpc("accept_clinic_invitation", {
    p_token: parsed.data.token,
  });

  if (error) {
    if (error.code === "22023") {
      return fail("VALIDATION_ERROR", "This invitation has already been used or expired.");
    }
    return mapPostgresError(error);
  }

  const accepted = data?.[0];
  if (!accepted) {
    return fail("NOT_FOUND", "Invitation not found.");
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/staff");
  return {
    ok: true,
    data: {
      clinic_id: accepted.clinic_id,
      clinic_slug: accepted.clinic_slug,
    },
  };
}
