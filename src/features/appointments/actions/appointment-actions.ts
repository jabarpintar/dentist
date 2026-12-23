"use server";

import { revalidatePath } from "next/cache";
import { getActiveClinicContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { normalizeIndonesianPhone } from "@/lib/utils/whatsapp";
import { fail, mapPostgresError, type ActionResult } from "@/types/action";
import {
  createManualAppointmentSchema,
  rescheduleAppointmentSchema,
  updateAppointmentStatusSchema,
  type CreateManualAppointmentInput,
  type RescheduleAppointmentInput,
  type UpdateAppointmentStatusInput,
} from "@/features/appointments/schemas/appointment-schemas";

function revalidateAppointmentPaths(): void {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/appointments");
  revalidatePath("/dashboard/patients");
}

function addMinutesIso(isoInstant: string, minutes: number): string {
  return new Date(new Date(isoInstant).getTime() + minutes * 60_000).toISOString();
}

export async function createManualAppointmentAction(
  input: CreateManualAppointmentInput
): Promise<ActionResult<{ id: string }>> {
  const parsed = createManualAppointmentSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "VALIDATION_ERROR",
      "Please check the appointment details.",
      parsed.error.flatten().fieldErrors
    );
  }

  const context = await getActiveClinicContext();
  if (!context) {
    return fail("UNAUTHORIZED", "Please sign in to create appointments.");
  }
  if (context.role !== "clinic_admin" && context.role !== "receptionist") {
    return fail("FORBIDDEN", "Only clinic admins and receptionists can create manual bookings.");
  }

  const supabase = await createSupabaseServerClient();

  const { data: pairing, error: pairingError } = await supabase
    .from("doctor_services")
    .select("doctor_id, doctors!inner(is_active), services!inner(duration_minutes, is_active)")
    .eq("clinic_id", context.clinicId)
    .eq("doctor_id", parsed.data.doctor_id)
    .eq("service_id", parsed.data.service_id)
    .maybeSingle();

  if (pairingError) {
    return mapPostgresError(pairingError);
  }
  const pairedDoctor = Array.isArray(pairing?.doctors) ? pairing?.doctors[0] : pairing?.doctors;
  const pairedService = Array.isArray(pairing?.services) ? pairing?.services[0] : pairing?.services;
  if (!pairing || !pairedDoctor?.is_active || !pairedService?.is_active) {
    return fail("VALIDATION_ERROR", "Selected doctor and service pairing is unavailable.");
  }

  let patientId = parsed.data.patient_id || "";
  if (!patientId) {
    const phone = parsed.data.patient_phone?.trim() ?? "";
    const fullName = parsed.data.patient_name?.trim() ?? "";

    const { data: createdPatient, error: patientError } = await supabase
      .from("patients")
      .insert({
        clinic_id: context.clinicId,
        full_name: fullName,
        phone,
        email: parsed.data.patient_email || null,
      })
      .select("id")
      .single();

    if (patientError) {
      if (patientError.code === "23505") {
        // Matches public.normalize_phone(text) without interpolating raw input into .or()
        const normalizedDigits = normalizeIndonesianPhone(phone);
        const { data: existingPatient } = await supabase
          .from("patients")
          .select("id")
          .eq("clinic_id", context.clinicId)
          .eq("normalized_phone", normalizedDigits)
          .limit(1)
          .maybeSingle();

        if (!existingPatient) {
          return fail(
            "CONFLICT",
            "A patient with that phone number already exists. Select them from the existing patient list.",
            { patient_phone: ["Select the existing patient instead."] }
          );
        }
        patientId = existingPatient.id;
      } else {
        return mapPostgresError(patientError);
      }
    } else if (createdPatient) {
      patientId = createdPatient.id;
    }
  }

  const endsAt = addMinutesIso(parsed.data.starts_at, pairedService.duration_minutes);
  const { data: created, error } = await supabase
    .from("appointments")
    .insert({
      clinic_id: context.clinicId,
      doctor_id: parsed.data.doctor_id,
      service_id: parsed.data.service_id,
      patient_id: patientId,
      starts_at: parsed.data.starts_at,
      ends_at: endsAt,
      status: parsed.data.status,
      source: "dashboard",
      patient_notes: parsed.data.patient_notes || null,
      created_by_user_id: context.user.id,
    })
    .select("id")
    .single();

  if (error || !created) {
    if (error?.code === "23P01") {
      return fail("CONFLICT", "This time slot overlaps with an existing active appointment.");
    }
    return mapPostgresError(error ?? {});
  }

  revalidateAppointmentPaths();
  return { ok: true, data: { id: created.id } };
}

export async function updateAppointmentStatusAction(
  input: UpdateAppointmentStatusInput
): Promise<ActionResult<{ id: string }>> {
  const parsed = updateAppointmentStatusSchema.safeParse(input);
  if (!parsed.success) {
    return fail("VALIDATION_ERROR", "Invalid appointment status update.");
  }

  const context = await getActiveClinicContext();
  if (!context) {
    return fail("UNAUTHORIZED", "Please sign in to update appointments.");
  }

  const supabase = await createSupabaseServerClient();
  const updatePayload: { status: UpdateAppointmentStatusInput["status"]; patient_notes?: string | null } = {
    status: parsed.data.status,
  };
  if (parsed.data.patient_notes !== undefined) {
    updatePayload.patient_notes = parsed.data.patient_notes || null;
  }

  const { data: updated, error } = await supabase
    .from("appointments")
    .update(updatePayload)
    .eq("id", parsed.data.id)
    .eq("clinic_id", context.clinicId)
    .select("id")
    .maybeSingle();

  if (error) {
    if (error.code === "23P01") {
      return fail(
        "CONFLICT",
        "Cannot reactivate this appointment because another active booking occupies the slot."
      );
    }
    return mapPostgresError(error);
  }
  if (!updated) {
    return fail("NOT_FOUND", "Appointment not found or you do not have access.");
  }

  revalidateAppointmentPaths();
  return { ok: true, data: { id: updated.id } };
}

export async function rescheduleAppointmentAction(
  input: RescheduleAppointmentInput
): Promise<ActionResult<{ id: string }>> {
  const parsed = rescheduleAppointmentSchema.safeParse(input);
  if (!parsed.success) {
    return fail("VALIDATION_ERROR", "Please select a valid new time slot.");
  }

  const context = await getActiveClinicContext();
  if (!context) {
    return fail("UNAUTHORIZED", "Please sign in to reschedule appointments.");
  }
  if (context.role !== "clinic_admin" && context.role !== "receptionist") {
    return fail("FORBIDDEN", "Only clinic admins and receptionists can reschedule appointments.");
  }

  const supabase = await createSupabaseServerClient();
  const { data: existing, error: fetchError } = await supabase
    .from("appointments")
    .select("id, services!inner(duration_minutes)")
    .eq("id", parsed.data.id)
    .eq("clinic_id", context.clinicId)
    .maybeSingle();

  if (fetchError) {
    return mapPostgresError(fetchError);
  }
  if (!existing) {
    return fail("NOT_FOUND", "Appointment not found.");
  }

  const service = Array.isArray(existing.services) ? existing.services[0] : existing.services;
  const durationMinutes = service?.duration_minutes ?? 30;
  const endsAt = addMinutesIso(parsed.data.starts_at, durationMinutes);

  const { data: updated, error } = await supabase
    .from("appointments")
    .update({
      starts_at: parsed.data.starts_at,
      ends_at: endsAt,
    })
    .eq("id", existing.id)
    .eq("clinic_id", context.clinicId)
    .select("id")
    .maybeSingle();

  if (error) {
    if (error.code === "23P01") {
      return fail("CONFLICT", "The selected time slot conflicts with another active booking.");
    }
    return mapPostgresError(error);
  }
  if (!updated) {
    return fail("NOT_FOUND", "Appointment not found.");
  }

  revalidateAppointmentPaths();
  return { ok: true, data: { id: updated.id } };
}
