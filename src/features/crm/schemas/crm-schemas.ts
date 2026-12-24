import { z } from "zod";
import { isoDateSchema, uuidSchema } from "@/lib/validation/primitives";

export const CRM_FOLLOWUP_STATUSES = ["pending", "contacted", "booked", "dismissed"] as const;
export type CrmFollowupStatus = (typeof CRM_FOLLOWUP_STATUSES)[number];

export const CRM_FOLLOWUP_STATUS_LABELS: Record<CrmFollowupStatus, string> = {
  pending: "Belum Dihubungi",
  contacted: "Sudah Dihubungi",
  booked: "Sudah Booking Ulang",
  dismissed: "Selesai / Lewati",
};

export const PRESET_CRM_TAGS = [
  "Kontrol Rutin",
  "Pasien Behel",
  "VIP",
  "Keluarga",
  "Sensitif Nyeri",
] as const;

export const PRESET_RECALL_REASONS = [
  "Kontrol & Scaling 6 Bulanan",
  "Kontrol Behel / Ortodonti",
  "Follow-up Pasca Tambal / Cabut",
  "Pemeriksaan Gigi Berkala",
] as const;

export const createCrmFollowupSchema = z.object({
  patient_id: uuidSchema,
  reason: z.string().trim().min(2, "Alasan follow-up wajib diisi.").max(200),
  due_date: isoDateSchema,
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});

export const updateCrmFollowupStatusSchema = z.object({
  id: uuidSchema,
  status: z.enum(CRM_FOLLOWUP_STATUSES),
});

export const updatePatientCrmSchema = z.object({
  patient_id: uuidSchema,
  crm_tags: z.array(z.string().trim().min(1).max(40)).max(10),
  crm_notes: z.string().trim().max(500).optional().or(z.literal("")),
});

export type CreateCrmFollowupInput = z.infer<typeof createCrmFollowupSchema>;
export type UpdateCrmFollowupStatusInput = z.infer<typeof updateCrmFollowupStatusSchema>;
export type UpdatePatientCrmInput = z.infer<typeof updatePatientCrmSchema>;
