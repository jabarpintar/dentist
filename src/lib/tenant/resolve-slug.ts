import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { slugSchema } from "@/lib/validation/primitives";

export interface PublicClinicProfile {
  id: string;
  name: string;
  slug: string;
  timezone: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  description: string | null;
  logo_path: string | null;
  slot_interval_minutes: number;
  min_booking_notice_minutes: number;
  max_booking_advance_days: number;
}

export async function getPublicClinicBySlug(rawSlug: string): Promise<PublicClinicProfile | null> {
  const parsedSlug = slugSchema.safeParse(rawSlug);
  if (!parsedSlug.success) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("get_public_clinic_by_slug", {
    p_slug: parsedSlug.data,
  });

  if (error || !data || data.length === 0) {
    return null;
  }

  return data[0] ?? null;
}
