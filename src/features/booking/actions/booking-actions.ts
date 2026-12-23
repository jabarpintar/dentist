"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { fail, mapPostgresError, type ActionResult } from "@/types/action";
import {
  createPublicBookingSchema,
  fetchAvailableSlotsSchema,
  type CreatePublicBookingInput,
  type FetchAvailableSlotsInput,
} from "@/features/booking/schemas/booking-schemas";

export interface AvailableSlot {
  starts_at: string;
  ends_at: string;
}

export async function getAvailableSlotsAction(
  input: FetchAvailableSlotsInput
): Promise<ActionResult<AvailableSlot[]>> {
  const parsed = fetchAvailableSlotsSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "VALIDATION_ERROR",
      "Please select a service, doctor, and valid date.",
      parsed.error.flatten().fieldErrors
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("get_available_slots", {
    p_slug: parsed.data.slug,
    p_doctor_id: parsed.data.doctor_id,
    p_service_id: parsed.data.service_id,
    p_date: parsed.data.date,
  });

  if (error) {
    return mapPostgresError(error);
  }

  return {
    ok: true,
    data: data ?? [],
  };
}

export async function createPublicBookingAction(
  input: CreatePublicBookingInput
): Promise<
  ActionResult<{
    appointment_id: string;
    booking_token: string;
    clinic_slug: string;
  }>
> {
  const parsed = createPublicBookingSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "VALIDATION_ERROR",
      "Please check your booking details.",
      parsed.error.flatten().fieldErrors
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("create_public_booking", {
    p_slug: parsed.data.slug,
    p_doctor_id: parsed.data.doctor_id,
    p_service_id: parsed.data.service_id,
    p_starts_at: parsed.data.starts_at,
    p_patient_name: parsed.data.patient_name,
    p_patient_phone: parsed.data.patient_phone,
    p_patient_email: parsed.data.patient_email || null,
    p_patient_notes: parsed.data.patient_notes || null,
  });

  if (error) {
    if (error.code === "23P01") {
      return fail(
        "CONFLICT",
        "That time slot was just taken. Please pick another available slot."
      );
    }
    return mapPostgresError(error);
  }

  const created = data?.[0];
  if (!created) {
    return fail("INTERNAL_ERROR", "Unable to complete booking. Please try again.");
  }

  return {
    ok: true,
    data: {
      appointment_id: created.appointment_id,
      booking_token: created.booking_token,
      clinic_slug: created.clinic_slug,
    },
  };
}
