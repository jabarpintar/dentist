"use server";

import { revalidatePath } from "next/cache";
import { getActiveClinicContext } from "@/lib/auth/session";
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
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/services");
  revalidatePath("/dashboard/doctors");
  revalidatePath(`/${clinicSlug}`);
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
