"use server";

import { revalidatePath } from "next/cache";
import { getActiveClinicContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { fail, mapPostgresError, type ActionResult } from "@/types/action";
import {
  updateStaffMemberSchema,
  type UpdateStaffMemberInput,
} from "@/features/staff/schemas/staff-schemas";

export async function updateStaffMemberAction(
  input: UpdateStaffMemberInput
): Promise<ActionResult<{ id: string }>> {
  const parsed = updateStaffMemberSchema.safeParse(input);
  if (!parsed.success) {
    return fail("VALIDATION_ERROR", "Invalid staff membership update.");
  }

  const context = await getActiveClinicContext();
  if (!context) {
    return fail("UNAUTHORIZED", "Please sign in to manage staff.");
  }
  if (context.role !== "clinic_admin") {
    return fail("FORBIDDEN", "Only clinic administrators can manage staff roles.");
  }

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
