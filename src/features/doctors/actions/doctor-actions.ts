"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { getActiveClinicContext } from "@/lib/auth/session";
import { getPublicCatalogTag } from "@/lib/cache/public-tags";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { fail, mapPostgresError, type ActionResult } from "@/types/action";
import {
  doctorFormSchema,
  toggleDoctorActiveSchema,
  updateDoctorSchema,
  type DoctorFormInput,
  type ToggleDoctorActiveInput,
  type UpdateDoctorInput,
} from "@/features/doctors/schemas/doctor-schemas";

function revalidateDoctorPaths(clinicSlug: string): void {
  revalidatePath("/");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/doctors");
  revalidatePath("/dashboard/schedules");
  revalidatePath(`/${clinicSlug}`);
  revalidateTag(getPublicCatalogTag(clinicSlug));
}

export async function createDoctorAction(
  input: DoctorFormInput
): Promise<ActionResult<{ id: string }>> {
  const parsed = doctorFormSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "VALIDATION_ERROR",
      "Please check the doctor fields.",
      parsed.error.flatten().fieldErrors
    );
  }

  const context = await getActiveClinicContext();
  if (!context) {
    return fail("UNAUTHORIZED", "Please sign in to manage doctors.");
  }
  if (context.role !== "clinic_admin") {
    return fail("FORBIDDEN", "Only clinic administrators can add doctors.");
  }

  const supabase = await createSupabaseServerClient();
  const { data: created, error } = await supabase
    .from("doctors")
    .insert({
      clinic_id: context.clinicId,
      full_name: parsed.data.full_name,
      specialty: parsed.data.specialty || null,
      bio: parsed.data.bio || null,
      member_id: parsed.data.member_id || null,
    })
    .select("id")
    .single();

  if (error || !created) {
    if (error?.code === "23505") {
      return fail("CONFLICT", "That staff member is already linked to another doctor.", {
        member_id: ["Select a different staff member or leave unlinked."],
      });
    }
    return mapPostgresError(error ?? {});
  }

  const uniqueServiceIds = Array.from(new Set(parsed.data.service_ids));
  if (uniqueServiceIds.length > 0) {
    const { error: pairingError } = await supabase.from("doctor_services").insert(
      uniqueServiceIds.map((serviceId) => ({
        clinic_id: context.clinicId,
        doctor_id: created.id,
        service_id: serviceId,
      }))
    );

    if (pairingError) {
      return mapPostgresError(pairingError);
    }
  }

  revalidateDoctorPaths(context.clinicSlug);
  return { ok: true, data: { id: created.id } };
}

export async function updateDoctorAction(
  input: UpdateDoctorInput
): Promise<ActionResult<{ id: string }>> {
  const parsed = updateDoctorSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "VALIDATION_ERROR",
      "Please check the doctor fields.",
      parsed.error.flatten().fieldErrors
    );
  }

  const context = await getActiveClinicContext();
  if (!context) {
    return fail("UNAUTHORIZED", "Please sign in to manage doctors.");
  }
  if (context.role !== "clinic_admin") {
    return fail("FORBIDDEN", "Only clinic administrators can update doctors.");
  }

  const supabase = await createSupabaseServerClient();
  const { data: updated, error } = await supabase
    .from("doctors")
    .update({
      full_name: parsed.data.full_name,
      specialty: parsed.data.specialty || null,
      bio: parsed.data.bio || null,
      member_id: parsed.data.member_id || null,
    })
    .eq("id", parsed.data.id)
    .eq("clinic_id", context.clinicId)
    .select("id")
    .maybeSingle();

  if (error) {
    if (error.code === "23505") {
      return fail("CONFLICT", "That staff member is already linked to another doctor.", {
        member_id: ["Select a different staff member or leave unlinked."],
      });
    }
    return mapPostgresError(error);
  }

  if (!updated) {
    return fail("NOT_FOUND", "Doctor record not found.");
  }

  const { error: deleteError } = await supabase
    .from("doctor_services")
    .delete()
    .eq("clinic_id", context.clinicId)
    .eq("doctor_id", parsed.data.id);

  if (deleteError) {
    return mapPostgresError(deleteError);
  }

  const uniqueServiceIds = Array.from(new Set(parsed.data.service_ids));
  if (uniqueServiceIds.length > 0) {
    const { error: insertError } = await supabase.from("doctor_services").insert(
      uniqueServiceIds.map((serviceId) => ({
        clinic_id: context.clinicId,
        doctor_id: parsed.data.id,
        service_id: serviceId,
      }))
    );

    if (insertError) {
      return mapPostgresError(insertError);
    }
  }

  revalidateDoctorPaths(context.clinicSlug);
  return { ok: true, data: { id: updated.id } };
}

export async function toggleDoctorActiveAction(
  input: ToggleDoctorActiveInput
): Promise<ActionResult<{ id: string; is_active: boolean }>> {
  const parsed = toggleDoctorActiveSchema.safeParse(input);
  if (!parsed.success) {
    return fail("VALIDATION_ERROR", "Invalid doctor status request.");
  }

  const context = await getActiveClinicContext();
  if (!context) {
    return fail("UNAUTHORIZED", "Please sign in to manage doctors.");
  }
  if (context.role !== "clinic_admin") {
    return fail("FORBIDDEN", "Only clinic administrators can change doctor status.");
  }

  const supabase = await createSupabaseServerClient();
  const { data: updated, error } = await supabase
    .from("doctors")
    .update({ is_active: parsed.data.is_active })
    .eq("id", parsed.data.id)
    .eq("clinic_id", context.clinicId)
    .select("id, is_active")
    .maybeSingle();

  if (error) {
    return mapPostgresError(error);
  }
  if (!updated) {
    return fail("NOT_FOUND", "Doctor record not found.");
  }

  revalidateDoctorPaths(context.clinicSlug);
  return { ok: true, data: updated };
}
