"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { requireActionClinicContext } from "@/lib/auth/action-guard";
import { getActiveClinicContext } from "@/lib/auth/session";
import { getPublicCatalogTag } from "@/lib/cache/public-tags";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { fail, mapPostgresError, type ActionResult } from "@/types/action";
import {
  serviceFormSchema,
  toggleServiceActiveSchema,
  updateServiceSchema,
  type ServiceFormInput,
  type ToggleServiceActiveInput,
  type UpdateServiceInput,
} from "@/features/services/schemas/service-schemas";

function revalidateServicePaths(clinicSlug: string): void {
  revalidatePath("/");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/services");
  revalidatePath("/dashboard/doctors");
  revalidatePath(`/${clinicSlug}`);
  revalidateTag(getPublicCatalogTag(clinicSlug));
}

function normalizePriceAmount(value: number | "" | undefined): number | null {
  if (value === "" || value === undefined || Number.isNaN(value)) {
    return null;
  }
  return value;
}

export async function createServiceAction(
  input: ServiceFormInput
): Promise<ActionResult<{ id: string }>> {
  const parsed = serviceFormSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "VALIDATION_ERROR",
      "Please check the service fields.",
      parsed.error.flatten().fieldErrors
    );
  }

  const context = await getActiveClinicContext();
  if (!context) {
    return fail("UNAUTHORIZED", "Please sign in to manage services.");
  }
  if (context.role !== "clinic_admin") {
    return fail("FORBIDDEN", "Only clinic administrators can add services.");
  }

  const supabase = await createSupabaseServerClient();
  const { data: created, error } = await supabase
    .from("services")
    .insert({
      clinic_id: context.clinicId,
      name: parsed.data.name,
      description: parsed.data.description || null,
      duration_minutes: parsed.data.duration_minutes,
      display_price_amount: normalizePriceAmount(parsed.data.display_price_amount),
      display_price_currency: parsed.data.display_price_currency,
    })
    .select("id")
    .single();

  if (error || !created) {
    return mapPostgresError(error ?? {});
  }

  revalidateServicePaths(context.clinicSlug);
  return { ok: true, data: { id: created.id } };
}

export async function updateServiceAction(
  input: UpdateServiceInput
): Promise<ActionResult<{ id: string }>> {
  const parsed = updateServiceSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "VALIDATION_ERROR",
      "Please check the service fields.",
      parsed.error.flatten().fieldErrors
    );
  }

  const context = await getActiveClinicContext();
  if (!context) {
    return fail("UNAUTHORIZED", "Please sign in to manage services.");
  }
  if (context.role !== "clinic_admin") {
    return fail("FORBIDDEN", "Only clinic administrators can update services.");
  }

  const supabase = await createSupabaseServerClient();
  const { data: updated, error } = await supabase
    .from("services")
    .update({
      name: parsed.data.name,
      description: parsed.data.description || null,
      duration_minutes: parsed.data.duration_minutes,
      display_price_amount: normalizePriceAmount(parsed.data.display_price_amount),
      display_price_currency: parsed.data.display_price_currency,
    })
    .eq("id", parsed.data.id)
    .eq("clinic_id", context.clinicId)
    .select("id")
    .maybeSingle();

  if (error) {
    return mapPostgresError(error);
  }
  if (!updated) {
    return fail("NOT_FOUND", "Service record not found.");
  }

  revalidateServicePaths(context.clinicSlug);
  return { ok: true, data: { id: updated.id } };
}

export async function toggleServiceActiveAction(
  input: ToggleServiceActiveInput
): Promise<ActionResult<{ id: string; is_active: boolean }>> {
  const parsed = toggleServiceActiveSchema.safeParse(input);
  if (!parsed.success) {
    return fail("VALIDATION_ERROR", "Invalid service status request.");
  }

  const context = await getActiveClinicContext();
  if (!context) {
    return fail("UNAUTHORIZED", "Please sign in to manage services.");
  }
  if (context.role !== "clinic_admin") {
    return fail("FORBIDDEN", "Only clinic administrators can change service status.");
  }

  const supabase = await createSupabaseServerClient();
  const { data: updated, error } = await supabase
    .from("services")
    .update({ is_active: parsed.data.is_active })
    .eq("id", parsed.data.id)
    .eq("clinic_id", context.clinicId)
    .select("id, is_active")
    .maybeSingle();

  if (error) {
    return mapPostgresError(error);
  }
  if (!updated) {
    return fail("NOT_FOUND", "Service record not found.");
  }

  revalidateServicePaths(context.clinicSlug);
  return { ok: true, data: updated };
}

const STARTER_DENTAL_SERVICES = [
  {
    name: "Dental Consultation & Check-up",
    description: "Routine oral examination and treatment consultation.",
    duration_minutes: 30,
    display_price_amount: 150000,
    display_price_currency: "IDR",
  },
  {
    name: "Scaling & Polishing",
    description: "Professional plaque and tartar removal with polishing.",
    duration_minutes: 45,
    display_price_amount: 350000,
    display_price_currency: "IDR",
  },
  {
    name: "Composite Tooth Filling",
    description: "Tooth-colored restoration for cavities.",
    duration_minutes: 45,
    display_price_amount: 400000,
    display_price_currency: "IDR",
  },
  {
    name: "Simple Tooth Extraction",
    description: "Standard non-surgical tooth removal.",
    duration_minutes: 30,
    display_price_amount: 350000,
    display_price_currency: "IDR",
  },
] as const;

export async function seedStarterServicesAction(): Promise<ActionResult<{ addedCount: number }>> {
  const guard = await requireActionClinicContext(
    ["clinic_admin"],
    "Only clinic administrators can load starter services."
  );
  if (!guard.ok) {
    return guard;
  }
  const { context } = guard;

  const supabase = await createSupabaseServerClient();
  const { data: existing } = await supabase
    .from("services")
    .select("name")
    .eq("clinic_id", context.clinicId);

  const existingNames = new Set((existing ?? []).map((item) => item.name.toLowerCase()));
  const toInsert = STARTER_DENTAL_SERVICES.filter(
    (item) => !existingNames.has(item.name.toLowerCase())
  ).map((item) => ({
    clinic_id: context.clinicId,
    ...item,
  }));

  if (toInsert.length === 0) {
    return { ok: true, data: { addedCount: 0 } };
  }

  const { error } = await supabase.from("services").insert(toInsert);
  if (error) {
    return mapPostgresError(error);
  }

  revalidateServicePaths(context.clinicSlug);
  return { ok: true, data: { addedCount: toInsert.length } };
}
