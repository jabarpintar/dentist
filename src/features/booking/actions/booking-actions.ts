"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { fail, mapPostgresError, type ActionResult } from "@/types/action";
import {
  cancelPublicBookingSchema,
  createPublicBookingSchema,
  fetchAvailableSlotsSchema,
  fetchNextAvailableDatesSchema,
  reschedulePublicBookingSchema,
  type CancelPublicBookingInput,
  type CreatePublicBookingInput,
  type FetchAvailableSlotsInput,
  type FetchNextAvailableDatesInput,
  type ReschedulePublicBookingInput,
} from "@/features/booking/schemas/booking-schemas";

export interface AvailableSlot {
  starts_at: string;
  ends_at: string;
}

export interface NextAvailableDate {
  available_date: string;
  slot_count: number;
  first_slot_starts_at: string;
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
    if (error.code === "P0001") {
      return fail(
        "RATE_LIMITED",
        "You already have the maximum number of active upcoming bookings at this clinic. Please contact the clinic or cancel an existing booking first."
      );
    }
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

export async function getNextAvailableDatesAction(
  input: FetchNextAvailableDatesInput
): Promise<ActionResult<NextAvailableDate[]>> {
  const parsed = fetchNextAvailableDatesSchema.safeParse(input);
  if (!parsed.success) {
    return fail("VALIDATION_ERROR", "Please select a valid service and doctor.");
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("get_next_available_dates", {
    p_slug: parsed.data.slug,
    p_doctor_id: parsed.data.doctor_id,
    p_service_id: parsed.data.service_id,
    p_from_date: parsed.data.from_date ?? null,
    p_scan_days: 21,
    p_limit: 5,
  });

  if (error) {
    return mapPostgresError(error);
  }

  return { ok: true, data: data ?? [] };
}

export async function cancelPublicBookingAction(
  input: CancelPublicBookingInput
): Promise<ActionResult<{ appointment_id: string }>> {
  const parsed = cancelPublicBookingSchema.safeParse(input);
  if (!parsed.success) {
    return fail("VALIDATION_ERROR", "Invalid cancellation request.");
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("cancel_public_booking", {
    p_slug: parsed.data.slug,
    p_appointment_id: parsed.data.appointment_id,
    p_booking_token: parsed.data.booking_token,
  });

  if (error) {
    if (error.code === "22023") {
      return fail(
        "VALIDATION_ERROR",
        "Online cancellation is only available for upcoming pending or confirmed appointments at least 2 hours before start time."
      );
    }
    return mapPostgresError(error);
  }

  const cancelled = data?.[0];
  if (!cancelled) {
    return fail("NOT_FOUND", "Booking confirmation not found.");
  }

  revalidatePath(`/${parsed.data.slug}/booking/${parsed.data.appointment_id}`);
  return { ok: true, data: { appointment_id: cancelled.appointment_id } };
}

export async function reschedulePublicBookingAction(
  input: ReschedulePublicBookingInput
): Promise<ActionResult<{ appointment_id: string; starts_at: string; ends_at: string }>> {
  const parsed = reschedulePublicBookingSchema.safeParse(input);
  if (!parsed.success) {
    return fail("VALIDATION_ERROR", "Please select a valid new time slot.");
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("reschedule_public_booking", {
    p_slug: parsed.data.slug,
    p_appointment_id: parsed.data.appointment_id,
    p_booking_token: parsed.data.booking_token,
    p_new_starts_at: parsed.data.new_starts_at,
  });

  if (error) {
    if (error.code === "P0001") {
      return fail(
        "RATE_LIMITED",
        "You already have the maximum number of active upcoming bookings at this clinic. Please contact the clinic or cancel an existing booking first."
      );
    }
    if (error.code === "23P01") {
      return fail(
        "CONFLICT",
        "That time slot was just taken. Please pick another available slot."
      );
    }
    if (error.code === "22023") {
      return fail(
        "VALIDATION_ERROR",
        "Online rescheduling is only available for upcoming pending or confirmed appointments at least 2 hours before start time."
      );
    }
    return mapPostgresError(error);
  }

  const rescheduled = data?.[0];
  if (!rescheduled) {
    return fail("NOT_FOUND", "Booking confirmation not found.");
  }

  revalidatePath(`/${parsed.data.slug}/booking/${parsed.data.appointment_id}`);
  return { ok: true, data: rescheduled };
}
