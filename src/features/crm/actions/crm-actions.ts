"use server";

import { revalidatePath } from "next/cache";
import { requireActionClinicContext } from "@/lib/auth/action-guard";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { fail, mapPostgresError, type ActionResult } from "@/types/action";
import {
  createCrmFollowupSchema,
  updateCrmFollowupStatusSchema,
  updatePatientCrmSchema,
  type CreateCrmFollowupInput,
  type UpdateCrmFollowupStatusInput,
  type UpdatePatientCrmInput,
} from "@/features/crm/schemas/crm-schemas";

export async function createCrmFollowupAction(
  input: CreateCrmFollowupInput
): Promise<ActionResult<{ id: string }>> {
  const parsed = createCrmFollowupSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "VALIDATION_ERROR",
      "Mohon lengkapi data pengingat kontrol dengan benar.",
      parsed.error.flatten().fieldErrors
    );
  }

  const guard = await requireActionClinicContext(
    ["clinic_admin", "receptionist"],
    "Hanya Admin Klinik atau Resepsionis yang dapat menjadwalkan follow-up CRM."
  );
  if (!guard.ok) {
    return guard;
  }
  const { context } = guard;

  const supabase = await createSupabaseServerClient();
  const { data: created, error } = await supabase
    .from("crm_followups")
    .insert({
      clinic_id: context.clinicId,
      patient_id: parsed.data.patient_id,
      reason: parsed.data.reason,
      due_date: parsed.data.due_date,
      notes: parsed.data.notes || null,
      created_by_user_id: context.user.id,
    })
    .select("id")
    .single();

  if (error || !created) {
    return mapPostgresError(error ?? {});
  }

  revalidatePath("/dashboard/crm");
  return { ok: true, data: { id: created.id } };
}

export async function updateCrmFollowupStatusAction(
  input: UpdateCrmFollowupStatusInput
): Promise<ActionResult<{ id: string }>> {
  const parsed = updateCrmFollowupStatusSchema.safeParse(input);
  if (!parsed.success) {
    return fail("VALIDATION_ERROR", "Status follow-up tidak valid.");
  }

  const guard = await requireActionClinicContext(
    ["clinic_admin", "receptionist"],
    "Hanya Admin Klinik atau Resepsionis yang dapat memperbarui status follow-up."
  );
  if (!guard.ok) {
    return guard;
  }
  const { context } = guard;

  const supabase = await createSupabaseServerClient();
  const updatePayload: { status: string; contacted_at?: string } = {
    status: parsed.data.status,
  };
  if (parsed.data.status === "contacted") {
    updatePayload.contacted_at = new Date().toISOString();
  }

  const { data: updated, error } = await supabase
    .from("crm_followups")
    .update(updatePayload)
    .eq("id", parsed.data.id)
    .eq("clinic_id", context.clinicId)
    .select("id")
    .maybeSingle();

  if (error) {
    return mapPostgresError(error);
  }
  if (!updated) {
    return fail("NOT_FOUND", "Data follow-up tidak ditemukan.");
  }

  revalidatePath("/dashboard/crm");
  return { ok: true, data: { id: updated.id } };
}

export async function updatePatientCrmAction(
  input: UpdatePatientCrmInput
): Promise<ActionResult<{ id: string }>> {
  const parsed = updatePatientCrmSchema.safeParse(input);
  if (!parsed.success) {
    return fail("VALIDATION_ERROR", "Data tag atau catatan pasien tidak valid.");
  }

  const guard = await requireActionClinicContext(
    ["clinic_admin", "receptionist"],
    "Hanya Admin Klinik atau Resepsionis yang dapat mengubah tag CRM pasien."
  );
  if (!guard.ok) {
    return guard;
  }
  const { context } = guard;

  const supabase = await createSupabaseServerClient();
  const { data: updated, error } = await supabase
    .from("patients")
    .update({
      crm_tags: Array.from(new Set(parsed.data.crm_tags)),
      crm_notes: parsed.data.crm_notes || null,
    })
    .eq("id", parsed.data.patient_id)
    .eq("clinic_id", context.clinicId)
    .select("id")
    .maybeSingle();

  if (error) {
    return mapPostgresError(error);
  }
  if (!updated) {
    return fail("NOT_FOUND", "Pasien tidak ditemukan.");
  }

  revalidatePath("/dashboard/crm");
  revalidatePath("/dashboard/patients");
  return { ok: true, data: { id: updated.id } };
}
