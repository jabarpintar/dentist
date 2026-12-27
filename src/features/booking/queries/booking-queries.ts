import "server-only";
import { unstable_cache } from "next/cache";
import { getPublicCatalogTag } from "@/lib/cache/public-tags";
import { createSupabasePublicClient, createSupabaseServerClient } from "@/lib/supabase/server";
import { slugSchema, uuidSchema } from "@/lib/validation/primitives";
import {
  publicClinicCatalogSchema,
  type PublicClinicCatalog,
} from "@/features/booking/schemas/booking-schemas";
import type { AppointmentStatus } from "@/types/database.types";

export interface PublicBookingConfirmation {
  appointment_id: string;
  clinic_name: string;
  clinic_slug: string;
  clinic_timezone: string;
  clinic_address: string | null;
  clinic_phone: string | null;
  doctor_name: string;
  service_name: string;
  duration_minutes: number;
  patient_name: string;
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
}

async function fetchPublicClinicCatalog(slug: string): Promise<PublicClinicCatalog | null> {
  const supabase = createSupabasePublicClient();
  const { data, error } = await supabase.rpc("get_public_clinic_catalog", {
    p_slug: slug,
  });

  if (error || !data) {
    return null;
  }

  const parsedCatalog = publicClinicCatalogSchema.safeParse(data);
  if (!parsedCatalog.success) {
    return null;
  }

  return parsedCatalog.data;
}

export async function getPublicClinicCatalog(rawSlug: string): Promise<PublicClinicCatalog | null> {
  const parsedSlug = slugSchema.safeParse(rawSlug);
  if (!parsedSlug.success) {
    return null;
  }

  const slug = parsedSlug.data;
  const cachedQuery = unstable_cache(
    () => fetchPublicClinicCatalog(slug),
    ["public-clinic-catalog", slug],
    {
      revalidate: 300,
      tags: [getPublicCatalogTag(slug)],
    }
  );

  return cachedQuery();
}

export async function getPublicBookingConfirmation(
  rawSlug: string,
  rawAppointmentId: string,
  rawToken: string
): Promise<PublicBookingConfirmation | null> {
  const parsedSlug = slugSchema.safeParse(rawSlug);
  const parsedId = uuidSchema.safeParse(rawAppointmentId);
  const trimmedToken = rawToken.trim();

  if (!parsedSlug.success || !parsedId.success || trimmedToken.length < 16) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("get_public_booking_confirmation", {
    p_slug: parsedSlug.data,
    p_appointment_id: parsedId.data,
    p_booking_token: trimmedToken,
  });

  if (error || !data || data.length === 0) {
    return null;
  }

  return data[0] ?? null;
}

export interface PublicBookingRescheduleContext {
  doctor_id: string;
  service_id: string;
  max_booking_advance_days: number;
}

export async function getPublicBookingRescheduleContext(
  rawSlug: string,
  rawAppointmentId: string,
  rawToken: string
): Promise<PublicBookingRescheduleContext | null> {
  const parsedSlug = slugSchema.safeParse(rawSlug);
  const parsedId = uuidSchema.safeParse(rawAppointmentId);
  const trimmedToken = rawToken.trim();

  if (!parsedSlug.success || !parsedId.success || trimmedToken.length < 16) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("get_public_booking_reschedule_context", {
    p_slug: parsedSlug.data,
    p_appointment_id: parsedId.data,
    p_booking_token: trimmedToken,
  });

  if (error || !data || data.length === 0) {
    return null;
  }

  return data[0] ?? null;
}
