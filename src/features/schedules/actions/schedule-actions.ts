"use server";

import { revalidatePath } from "next/cache";
import { getActiveClinicContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { fail, mapPostgresError, type ActionResult } from "@/types/action";
import {
  createScheduleOverrideSchema,
  createWeeklyScheduleSchema,
  deleteScheduleOverrideSchema,
  deleteScheduleSchema,
  type CreateScheduleOverrideInput,
  type CreateWeeklyScheduleInput,
  type DeleteScheduleInput,
  type DeleteScheduleOverrideInput,
} from "@/features/schedules/schemas/schedule-schemas";

function revalidateSchedulePaths(clinicSlug: string): void {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/schedules");
  revalidatePath(`/${clinicSlug}`);
}

export async function createWeeklyScheduleAction(
  input: CreateWeeklyScheduleInput
): Promise<ActionResult<{ id: string }>> {
  const parsed = createWeeklyScheduleSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "VALIDATION_ERROR",
      "Please check the weekly schedule fields.",
      parsed.error.flatten().fieldErrors
    );
  }

  const context = await getActiveClinicContext();
  if (!context) {
    return fail("UNAUTHORIZED", "Please sign in to manage schedules.");
  }
  if (context.role !== "clinic_admin") {
    return fail("FORBIDDEN", "Only clinic administrators can manage weekly schedules.");
  }

  const supabase = await createSupabaseServerClient();
  const { data: created, error } = await supabase
    .from("doctor_schedules")
    .insert({
      clinic_id: context.clinicId,
      doctor_id: parsed.data.doctor_id,
      day_of_week: parsed.data.day_of_week,
      start_time: parsed.data.start_time,
      end_time: parsed.data.end_time,
      is_active: true,
    })
    .select("id")
    .single();

  if (error || !created) {
    if (error?.code === "23P01") {
      return fail("CONFLICT", "This time block overlaps with an existing weekly schedule.");
    }
    return mapPostgresError(error ?? {});
  }

  revalidateSchedulePaths(context.clinicSlug);
  return { ok: true, data: { id: created.id } };
}

export async function deleteWeeklyScheduleAction(
  input: DeleteScheduleInput
): Promise<ActionResult<{ id: string }>> {
  const parsed = deleteScheduleSchema.safeParse(input);
  if (!parsed.success) {
    return fail("VALIDATION_ERROR", "Invalid schedule identifier.");
  }

  const context = await getActiveClinicContext();
  if (!context) {
    return fail("UNAUTHORIZED", "Please sign in to manage schedules.");
  }
  if (context.role !== "clinic_admin") {
    return fail("FORBIDDEN", "Only clinic administrators can delete weekly schedules.");
  }

  const supabase = await createSupabaseServerClient();
  const { data: deleted, error } = await supabase
    .from("doctor_schedules")
    .delete()
    .eq("id", parsed.data.id)
    .eq("clinic_id", context.clinicId)
    .select("id")
    .maybeSingle();

  if (error) {
    return mapPostgresError(error);
  }
  if (!deleted) {
    return fail("NOT_FOUND", "Weekly schedule block not found.");
  }

  revalidateSchedulePaths(context.clinicSlug);
  return { ok: true, data: { id: deleted.id } };
}

async function canManageDoctorOverride(
  clinicId: string,
  role: "clinic_admin" | "doctor" | "receptionist",
  memberId: string,
  doctorId: string
): Promise<boolean> {
  if (role === "clinic_admin") {
    return true;
  }
  if (role !== "doctor") {
    return false;
  }

  const supabase = await createSupabaseServerClient();
  const [clinicRes, doctorRes] = await Promise.all([
    supabase
      .from("clinics")
      .select("doctor_can_manage_own_overrides")
      .eq("id", clinicId)
      .maybeSingle(),
    supabase
      .from("doctors")
      .select("id")
      .eq("clinic_id", clinicId)
      .eq("id", doctorId)
      .eq("member_id", memberId)
      .maybeSingle(),
  ]);

  return Boolean(clinicRes.data?.doctor_can_manage_own_overrides && doctorRes.data);
}

export async function createScheduleOverrideAction(
  input: CreateScheduleOverrideInput
): Promise<ActionResult<{ id: string }>> {
  const parsed = createScheduleOverrideSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "VALIDATION_ERROR",
      "Please check the schedule override fields.",
      parsed.error.flatten().fieldErrors
    );
  }

  const context = await getActiveClinicContext();
  if (!context) {
    return fail("UNAUTHORIZED", "Please sign in to manage schedule overrides.");
  }

  const allowed = await canManageDoctorOverride(
    context.clinicId,
    context.role,
    context.memberId,
    parsed.data.doctor_id
  );
  if (!allowed) {
    return fail("FORBIDDEN", "You do not have permission to manage overrides for this doctor.");
  }

  const supabase = await createSupabaseServerClient();
  const { data: created, error } = await supabase
    .from("schedule_overrides")
    .insert({
      clinic_id: context.clinicId,
      doctor_id: parsed.data.doctor_id,
      override_date: parsed.data.override_date,
      is_day_off: parsed.data.is_day_off,
      start_time: parsed.data.is_day_off ? null : parsed.data.start_time || null,
      end_time: parsed.data.is_day_off ? null : parsed.data.end_time || null,
      reason: parsed.data.reason || null,
    })
    .select("id")
    .single();

  if (error || !created) {
    if (error?.code === "23P01" || error?.code === "23505") {
      return fail(
        "CONFLICT",
        "This override conflicts with an existing day off or custom hours on that date."
      );
    }
    return mapPostgresError(error ?? {});
  }

  revalidateSchedulePaths(context.clinicSlug);
  return { ok: true, data: { id: created.id } };
}

export async function deleteScheduleOverrideAction(
  input: DeleteScheduleOverrideInput
): Promise<ActionResult<{ id: string }>> {
  const parsed = deleteScheduleOverrideSchema.safeParse(input);
  if (!parsed.success) {
    return fail("VALIDATION_ERROR", "Invalid override identifier.");
  }

  const context = await getActiveClinicContext();
  if (!context) {
    return fail("UNAUTHORIZED", "Please sign in to manage schedule overrides.");
  }

  const supabase = await createSupabaseServerClient();
  const { data: existing, error: fetchError } = await supabase
    .from("schedule_overrides")
    .select("id, doctor_id")
    .eq("id", parsed.data.id)
    .eq("clinic_id", context.clinicId)
    .maybeSingle();

  if (fetchError) {
    return mapPostgresError(fetchError);
  }
  if (!existing) {
    return fail("NOT_FOUND", "Schedule override not found.");
  }

  const allowed = await canManageDoctorOverride(
    context.clinicId,
    context.role,
    context.memberId,
    existing.doctor_id
  );
  if (!allowed) {
    return fail("FORBIDDEN", "You do not have permission to delete this override.");
  }

  const { error: deleteError } = await supabase
    .from("schedule_overrides")
    .delete()
    .eq("id", existing.id)
    .eq("clinic_id", context.clinicId);

  if (deleteError) {
    return mapPostgresError(deleteError);
  }

  revalidateSchedulePaths(context.clinicSlug);
  return { ok: true, data: { id: existing.id } };
}
