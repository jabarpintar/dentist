"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { fail, mapPostgresError, type ActionResult } from "@/types/action";
import {
  createClinicSchema,
  type CreateClinicInput,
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
