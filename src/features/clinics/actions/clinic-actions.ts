"use server";

import { revalidatePath } from "next/cache";
import { getActiveClinicContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { fail, mapPostgresError, type ActionResult } from "@/types/action";
import {
  createClinicSchema,
  updateClinicSettingsSchema,
  type CreateClinicInput,
  type UpdateClinicSettingsInput,
} from "@/features/clinics/schemas/clinic-schemas";

export async function createClinicAction(
  input: CreateClinicInput
): Promise<ActionResult<{ clinicId: string; slug: string }>> {
  const parsed = createClinicSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "VALIDATION_ERROR",
      "Please check the form fields.",
      parsed.error.flatten().fieldErrors
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return fail("UNAUTHORIZED", "Please sign in to create a clinic workspace.");
  }

  const { data, error } = await supabase.rpc("create_clinic_with_admin", {
    p_name: parsed.data.name,
    p_slug: parsed.data.slug,
    p_timezone: parsed.data.timezone,
    p_phone: parsed.data.phone || null,
    p_email: parsed.data.email || null,
    p_address: parsed.data.address || null,
  });

  if (error) {
    if (error.code === "23505") {
      return fail("CONFLICT", "That clinic slug is already taken.", {
        slug: ["Choose a different slug."],
      });
    }
    return mapPostgresError(error);
  }

  const created = data?.[0];
  if (!created) {
    return fail("INTERNAL_ERROR", "Unable to create clinic workspace. Please try again.");
  }

  revalidatePath("/dashboard");

  return {
    ok: true,
    data: {
      clinicId: created.clinic_id,
      slug: created.slug,
    },
  };
}

export async function updateClinicSettingsAction(
  input: UpdateClinicSettingsInput
): Promise<ActionResult<{ slug: string }>> {
  const parsed = updateClinicSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "VALIDATION_ERROR",
      "Please check the clinic settings fields.",
      parsed.error.flatten().fieldErrors
    );
  }

  const context = await getActiveClinicContext();
  if (!context) {
    return fail("UNAUTHORIZED", "Please sign in to manage clinic settings.");
  }

  if (context.role !== "clinic_admin") {
    return fail("FORBIDDEN", "Only clinic administrators can update clinic settings.");
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("clinics")
    .update({
      name: parsed.data.name,
      slug: parsed.data.slug,
      timezone: parsed.data.timezone,
      phone: parsed.data.phone || null,
      email: parsed.data.email || null,
      address: parsed.data.address || null,
      description: parsed.data.description || null,
      slot_interval_minutes: parsed.data.slot_interval_minutes,
      min_booking_notice_minutes: parsed.data.min_booking_notice_minutes,
      max_booking_advance_days: parsed.data.max_booking_advance_days,
      doctor_can_manage_own_overrides: parsed.data.doctor_can_manage_own_overrides,
    })
    .eq("id", context.clinicId);

  if (error) {
    if (error.code === "23505") {
      return fail("CONFLICT", "That clinic slug is already taken.", {
        slug: ["Choose a different slug."],
      });
    }
    return mapPostgresError(error);
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/settings");
  revalidatePath(`/${context.clinicSlug}`);
  if (parsed.data.slug !== context.clinicSlug) {
    revalidatePath(`/${parsed.data.slug}`);
  }

  return {
    ok: true,
    data: { slug: parsed.data.slug },
  };
}
