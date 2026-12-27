"use server";

import { cookies } from "next/headers";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { ACTIVE_CLINIC_COOKIE, getActiveClinicContext } from "@/lib/auth/session";
import { getPublicClinicTag } from "@/lib/cache/public-tags";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  CLINIC_ASSETS_BUCKET,
  getLogoExtensionForMime,
  isAllowedLogoMimeType,
  MAX_CLINIC_LOGO_BYTES,
} from "@/lib/supabase/storage";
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

  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_CLINIC_COOKIE, created.clinic_id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 90,
  });

  revalidatePath("/dashboard", "layout");

  return {
    ok: true,
    data: {
      clinicId: created.clinic_id,
      slug: created.slug,
    },
  };
}

const switchClinicSchema = z.string().uuid("ID cabang klinik tidak valid.");

export async function switchActiveClinicAction(
  clinicId: string
): Promise<ActionResult<{ clinicId: string }>> {
  const parsed = switchClinicSchema.safeParse(clinicId);
  if (!parsed.success) {
    return fail("VALIDATION_ERROR", "Cabang klinik yang dipilih tidak valid.");
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return fail("UNAUTHORIZED", "Silakan masuk terlebih dahulu.");
  }

  const { data: membership, error: membershipError } = await supabase
    .from("clinic_members")
    .select("clinic_id, clinics!inner(is_active)")
    .eq("user_id", user.id)
    .eq("clinic_id", parsed.data)
    .eq("is_active", true)
    .maybeSingle();

  const clinic = membership
    ? Array.isArray(membership.clinics)
      ? membership.clinics[0]
      : membership.clinics
    : null;

  if (membershipError || !membership || !clinic?.is_active) {
    return fail("FORBIDDEN", "Anda tidak memiliki akses aktif ke cabang klinik tersebut.");
  }

  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_CLINIC_COOKIE, parsed.data, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 90,
  });

  revalidatePath("/dashboard", "layout");
  return { ok: true, data: { clinicId: parsed.data } };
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
      google_review_url: parsed.data.google_review_url || null,
      slot_interval_minutes: parsed.data.slot_interval_minutes,
      buffer_minutes: parsed.data.buffer_minutes,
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

  revalidatePath("/");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/settings");
  revalidatePath(`/${context.clinicSlug}`);
  revalidateTag(getPublicClinicTag(context.clinicSlug));
  if (parsed.data.slug !== context.clinicSlug) {
    revalidatePath(`/${parsed.data.slug}`);
    revalidateTag(getPublicClinicTag(parsed.data.slug));
  }

  return {
    ok: true,
    data: { slug: parsed.data.slug },
  };
}

export async function uploadClinicLogoAction(
  formData: FormData
): Promise<ActionResult<{ logoPath: string }>> {
  const context = await getActiveClinicContext();
  if (!context) {
    return fail("UNAUTHORIZED", "Please sign in to upload a clinic logo.");
  }
  if (context.role !== "clinic_admin") {
    return fail("FORBIDDEN", "Only clinic administrators can update the clinic logo.");
  }

  const rawFile = formData.get("file");
  if (!(rawFile instanceof File)) {
    return fail("VALIDATION_ERROR", "Please select an image file.");
  }

  if (!isAllowedLogoMimeType(rawFile.type)) {
    return fail("VALIDATION_ERROR", "Logo must be a PNG, JPEG, or WebP image.");
  }

  if (rawFile.size <= 0 || rawFile.size > MAX_CLINIC_LOGO_BYTES) {
    return fail("VALIDATION_ERROR", "Logo file size must be 2 MB or smaller.");
  }

  const supabase = await createSupabaseServerClient();
  const { data: currentClinic } = await supabase
    .from("clinics")
    .select("logo_path")
    .eq("id", context.clinicId)
    .maybeSingle();

  const extension = getLogoExtensionForMime(rawFile.type);
  const objectPath = `${context.clinicId}/logo/${crypto.randomUUID()}.${extension}`;

  const { error: uploadError } = await supabase.storage
    .from(CLINIC_ASSETS_BUCKET)
    .upload(objectPath, rawFile, {
      contentType: rawFile.type,
      upsert: false,
    });

  if (uploadError) {
    return fail("INTERNAL_ERROR", "Unable to upload clinic logo. Please try again.");
  }

  const { error: updateError } = await supabase
    .from("clinics")
    .update({ logo_path: objectPath })
    .eq("id", context.clinicId);

  if (updateError) {
    await supabase.storage.from(CLINIC_ASSETS_BUCKET).remove([objectPath]);
    return mapPostgresError(updateError);
  }

  const previousPath = currentClinic?.logo_path;
  if (previousPath && previousPath.startsWith(`${context.clinicId}/`)) {
    await supabase.storage.from(CLINIC_ASSETS_BUCKET).remove([previousPath]);
  }

  revalidatePath("/");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/settings");
  revalidatePath(`/${context.clinicSlug}`);
  revalidateTag(getPublicClinicTag(context.clinicSlug));

  return { ok: true, data: { logoPath: objectPath } };
}

export async function removeClinicLogoAction(): Promise<ActionResult> {
  const context = await getActiveClinicContext();
  if (!context) {
    return fail("UNAUTHORIZED", "Please sign in to remove the clinic logo.");
  }
  if (context.role !== "clinic_admin") {
    return fail("FORBIDDEN", "Only clinic administrators can remove the clinic logo.");
  }

  const supabase = await createSupabaseServerClient();
  const { data: currentClinic } = await supabase
    .from("clinics")
    .select("logo_path")
    .eq("id", context.clinicId)
    .maybeSingle();

  const { error: updateError } = await supabase
    .from("clinics")
    .update({ logo_path: null })
    .eq("id", context.clinicId);

  if (updateError) {
    return mapPostgresError(updateError);
  }

  const previousPath = currentClinic?.logo_path;
  if (previousPath && previousPath.startsWith(`${context.clinicId}/`)) {
    await supabase.storage.from(CLINIC_ASSETS_BUCKET).remove([previousPath]);
  }

  revalidatePath("/");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/settings");
  revalidatePath(`/${context.clinicSlug}`);
  revalidateTag(getPublicClinicTag(context.clinicSlug));

  return { ok: true, data: undefined };
}
