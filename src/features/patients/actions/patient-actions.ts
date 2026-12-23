"use server";

import { revalidatePath } from "next/cache";
import { getActiveClinicContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { fail, mapPostgresError, type ActionResult } from "@/types/action";
import {
  patientFormSchema,
  updatePatientSchema,
  type PatientFormInput,
  type UpdatePatientInput,
} from "@/features/patients/schemas/patient-schemas";

function revalidatePatientPaths(): void {
  revalidatePath("/dashboard/patients");
  revalidatePath("/dashboard/appointments");
}

export async function createPatientAction(
  input: PatientFormInput
): Promise<ActionResult<{ id: string }>> {
  const parsed = patientFormSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "VALIDATION_ERROR",
      "Please check the patient contact details.",
      parsed.error.flatten().fieldErrors
    );
  }

  const context = await getActiveClinicContext();
  if (!context) {
    return fail("UNAUTHORIZED", "Please sign in to manage patients.");
  }
  if (context.role !== "clinic_admin" && context.role !== "receptionist") {
    return fail("FORBIDDEN", "Only clinic admins and receptionists can add patients.");
  }

  const supabase = await createSupabaseServerClient();
  const { data: created, error } = await supabase
    .from("patients")
    .insert({
      clinic_id: context.clinicId,
      full_name: parsed.data.full_name,
      phone: parsed.data.phone,
      email: parsed.data.email || null,
    })
    .select("id")
    .single();

  if (error || !created) {
    if (error?.code === "23505") {
      return fail("CONFLICT", "A patient with that phone number already exists.", {
        phone: ["Use a different phone number or edit the existing patient."],
      });
    }
    return mapPostgresError(error ?? {});
  }

  revalidatePatientPaths();
  return { ok: true, data: { id: created.id } };
}

export async function updatePatientAction(
  input: UpdatePatientInput
): Promise<ActionResult<{ id: string }>> {
  const parsed = updatePatientSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "VALIDATION_ERROR",
      "Please check the patient contact details.",
      parsed.error.flatten().fieldErrors
    );
  }

  const context = await getActiveClinicContext();
  if (!context) {
    return fail("UNAUTHORIZED", "Please sign in to manage patients.");
  }
  if (context.role !== "clinic_admin" && context.role !== "receptionist") {
    return fail("FORBIDDEN", "Only clinic admins and receptionists can update patients.");
  }

  const supabase = await createSupabaseServerClient();
  const { data: updated, error } = await supabase
    .from("patients")
    .update({
      full_name: parsed.data.full_name,
      phone: parsed.data.phone,
      email: parsed.data.email || null,
    })
    .eq("id", parsed.data.id)
    .eq("clinic_id", context.clinicId)
    .select("id")
    .maybeSingle();

  if (error) {
    if (error.code === "23505") {
      return fail("CONFLICT", "Another patient already uses that phone number.", {
        phone: ["Choose a unique phone number."],
      });
    }
    return mapPostgresError(error);
  }
  if (!updated) {
    return fail("NOT_FOUND", "Patient record not found.");
  }

  revalidatePatientPaths();
  return { ok: true, data: { id: updated.id } };
}
