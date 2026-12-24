"use server";

import { revalidatePath } from "next/cache";
import { requireActionClinicContext } from "@/lib/auth/action-guard";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { fail, mapPostgresError, type ActionResult } from "@/types/action";
import { MEDICAL_ATTACHMENTS_BUCKET } from "@/features/emr/queries/emr-queries";
import {
  createMedicalRecordSchema,
  saveOdontogramMapSchema,
  upsertMedicalProfileSchema,
  type SaveOdontogramMapInput,
  type UpsertMedicalProfileInput,
} from "@/features/emr/schemas/emr-schemas";

const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
const ALLOWED_ATTACHMENT_MIMES = new Map<string, string>([
  ["image/png", "png"],
  ["image/jpeg", "jpg"],
  ["image/webp", "webp"],
  ["application/pdf", "pdf"],
]);

export async function upsertMedicalProfileAction(
  input: UpsertMedicalProfileInput
): Promise<ActionResult> {
  const parsed = upsertMedicalProfileSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "VALIDATION_ERROR",
      "Periksa kembali isian profil medis pasien.",
      parsed.error.flatten().fieldErrors
    );
  }

  const guard = await requireActionClinicContext(
    ["clinic_admin", "doctor"],
    "Hanya Dokter atau Admin Klinik yang dapat mengubah profil medis pasien."
  );
  if (!guard.ok) {
    return guard;
  }
  const { context } = guard;

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("patient_medical_profiles").upsert(
    {
      clinic_id: context.clinicId,
      patient_id: parsed.data.patient_id,
      blood_type: parsed.data.blood_type,
      allergies: parsed.data.allergies || null,
      medical_conditions: parsed.data.medical_conditions || null,
      current_medications: parsed.data.current_medications || null,
      notes: parsed.data.notes || null,
      updated_by_user_id: context.user.id,
    },
    { onConflict: "clinic_id,patient_id" }
  );

  if (error) {
    return mapPostgresError(error);
  }

  await supabase.from("medical_record_audit_logs").insert({
    clinic_id: context.clinicId,
    patient_id: parsed.data.patient_id,
    actor_user_id: context.user.id,
    action: "profile_updated",
  });

  revalidatePath(`/dashboard/patients/${parsed.data.patient_id}`);
  return { ok: true, data: undefined };
}

export async function saveOdontogramMapAction(
  input: SaveOdontogramMapInput
): Promise<ActionResult> {
  const parsed = saveOdontogramMapSchema.safeParse(input);
  if (!parsed.success) {
    return fail("VALIDATION_ERROR", "Data peta odontogram tidak valid.");
  }

  const guard = await requireActionClinicContext(
    ["clinic_admin", "doctor"],
    "Hanya Dokter atau Admin Klinik yang dapat memperbarui peta odontogram."
  );
  if (!guard.ok) {
    return guard;
  }
  const { context } = guard;

  const cleanedMap: Record<string, string> = {};
  for (const [tooth, condition] of Object.entries(parsed.data.odontogram_map)) {
    if (condition !== "healthy") {
      cleanedMap[tooth] = condition;
    }
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("patient_medical_profiles").upsert(
    {
      clinic_id: context.clinicId,
      patient_id: parsed.data.patient_id,
      odontogram_map: cleanedMap,
      updated_by_user_id: context.user.id,
    },
    { onConflict: "clinic_id,patient_id" }
  );

  if (error) {
    return mapPostgresError(error);
  }

  await supabase.from("medical_record_audit_logs").insert({
    clinic_id: context.clinicId,
    patient_id: parsed.data.patient_id,
    actor_user_id: context.user.id,
    action: "profile_updated",
  });

  revalidatePath(`/dashboard/patients/${parsed.data.patient_id}`);
  return { ok: true, data: undefined };
}

export async function createMedicalRecordAction(
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const guard = await requireActionClinicContext(
    ["clinic_admin", "doctor"],
    "Hanya Dokter atau Admin Klinik yang dapat mencatat rekam medis."
  );
  if (!guard.ok) {
    return guard;
  }
  const { context } = guard;

  const rawTeeth = formData.getAll("tooth_numbers").map((entry) => String(entry));
  const parsed = createMedicalRecordSchema.safeParse({
    patient_id: String(formData.get("patient_id") ?? ""),
    doctor_id: String(formData.get("doctor_id") ?? ""),
    visit_date: String(formData.get("visit_date") ?? ""),
    tooth_numbers: rawTeeth,
    subjective: String(formData.get("subjective") ?? ""),
    objective: String(formData.get("objective") ?? ""),
    assessment: String(formData.get("assessment") ?? ""),
    plan: String(formData.get("plan") ?? ""),
    prescription: String(formData.get("prescription") ?? ""),
  });

  if (!parsed.success) {
    return fail(
      "VALIDATION_ERROR",
      "Mohon lengkapi catatan SOAP dengan benar.",
      parsed.error.flatten().fieldErrors
    );
  }

  const supabase = await createSupabaseServerClient();
  let attachmentPath: string | null = null;
  const rawFile = formData.get("attachment");

  if (rawFile instanceof File && rawFile.size > 0) {
    const ext = ALLOWED_ATTACHMENT_MIMES.get(rawFile.type);
    if (!ext) {
      return fail("VALIDATION_ERROR", "Lampiran harus berupa PNG, JPEG, WebP, atau PDF.");
    }
    if (rawFile.size > MAX_ATTACHMENT_BYTES) {
      return fail("VALIDATION_ERROR", "Ukuran lampiran maksimal 5 MB.");
    }

    const objectPath = `${context.clinicId}/${parsed.data.patient_id}/${crypto.randomUUID()}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from(MEDICAL_ATTACHMENTS_BUCKET)
      .upload(objectPath, rawFile, {
        contentType: rawFile.type,
        upsert: false,
      });

    if (uploadError) {
      return fail("INTERNAL_ERROR", "Gagal mengunggah lampiran medis. Silakan coba lagi.");
    }
    attachmentPath = objectPath;
  }

  const { data: created, error } = await supabase
    .from("medical_records")
    .insert({
      clinic_id: context.clinicId,
      patient_id: parsed.data.patient_id,
      doctor_id: parsed.data.doctor_id || null,
      author_user_id: context.user.id,
      visit_date: parsed.data.visit_date,
      tooth_numbers: Array.from(new Set(parsed.data.tooth_numbers)),
      subjective: parsed.data.subjective,
      objective: parsed.data.objective || null,
      assessment: parsed.data.assessment,
      plan: parsed.data.plan,
      prescription: parsed.data.prescription || null,
      attachment_path: attachmentPath,
    })
    .select("id")
    .single();

  if (error || !created) {
    if (attachmentPath) {
      await supabase.storage.from(MEDICAL_ATTACHMENTS_BUCKET).remove([attachmentPath]);
    }
    return mapPostgresError(error ?? {});
  }

  await supabase.from("medical_record_audit_logs").insert({
    clinic_id: context.clinicId,
    patient_id: parsed.data.patient_id,
    medical_record_id: created.id,
    actor_user_id: context.user.id,
    action: "record_created",
  });

  revalidatePath(`/dashboard/patients/${parsed.data.patient_id}`);
  return { ok: true, data: { id: created.id } };
}
