import { z } from "zod";
import { isoDateSchema, uuidSchema } from "@/lib/validation/primitives";

export const BLOOD_TYPES = ["unknown", "A", "B", "AB", "O"] as const;

export const TOOTH_CONDITIONS = [
  "healthy",
  "caries",
  "filling",
  "root_canal",
  "crown",
  "missing",
] as const;

export type ToothCondition = (typeof TOOTH_CONDITIONS)[number];

export const TOOTH_CONDITION_LABELS: Record<ToothCondition, string> = {
  healthy: "Sehat",
  caries: "Karies / Berlubang",
  filling: "Tambalan",
  root_canal: "Saluran Akar",
  crown: "Crown / Mahkota",
  missing: "Hilang / Dicabut",
};

export const odontogramMapSchema = z.record(z.string(), z.enum(TOOTH_CONDITIONS));

export const BLOOD_TYPE_LABELS: Record<(typeof BLOOD_TYPES)[number], string> = {
  unknown: "Belum diketahui",
  A: "A",
  B: "B",
  AB: "AB",
  O: "O",
};

export const FDI_UPPER_RIGHT = ["18", "17", "16", "15", "14", "13", "12", "11"] as const;
export const FDI_UPPER_LEFT = ["21", "22", "23", "24", "25", "26", "27", "28"] as const;
export const FDI_LOWER_RIGHT = ["48", "47", "46", "45", "44", "43", "42", "41"] as const;
export const FDI_LOWER_LEFT = ["31", "32", "33", "34", "35", "36", "37", "38"] as const;

export const ALL_FDI_TEETH = [
  ...FDI_UPPER_RIGHT,
  ...FDI_UPPER_LEFT,
  ...FDI_LOWER_RIGHT,
  ...FDI_LOWER_LEFT,
] as const;

const validTeethSet = new Set<string>(ALL_FDI_TEETH);

export const upsertMedicalProfileSchema = z.object({
  patient_id: uuidSchema,
  blood_type: z.enum(BLOOD_TYPES),
  allergies: z.string().trim().max(1000).optional().or(z.literal("")),
  medical_conditions: z.string().trim().max(1000).optional().or(z.literal("")),
  current_medications: z.string().trim().max(1000).optional().or(z.literal("")),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const saveOdontogramMapSchema = z.object({
  patient_id: uuidSchema,
  odontogram_map: odontogramMapSchema,
});

export const createMedicalRecordSchema = z.object({
  patient_id: uuidSchema,
  doctor_id: uuidSchema.optional().or(z.literal("")),
  visit_date: isoDateSchema,
  tooth_numbers: z
    .array(z.string().refine((code) => validTeethSet.has(code), "Nomor gigi FDI tidak valid."))
    .max(32),
  subjective: z.string().trim().min(2, "Keluhan utama wajib diisi.").max(2000),
  objective: z.string().trim().max(2000).optional().or(z.literal("")),
  assessment: z.string().trim().min(2, "Diagnosis wajib diisi.").max(2000),
  plan: z.string().trim().min(2, "Tindakan atau rencana perawatan wajib diisi.").max(2000),
  prescription: z.string().trim().max(2000).optional().or(z.literal("")),
});

export type UpsertMedicalProfileInput = z.infer<typeof upsertMedicalProfileSchema>;
export type SaveOdontogramMapInput = z.infer<typeof saveOdontogramMapSchema>;
export type CreateMedicalRecordInput = z.infer<typeof createMedicalRecordSchema>;
