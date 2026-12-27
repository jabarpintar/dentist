import { z } from "zod";
import {
  isoDateSchema,
  optionalEmailSchema,
  phoneSchema,
  slugSchema,
  uuidSchema,
} from "@/lib/validation/primitives";

export const indonesianWhatsAppSchema = z
  .string()
  .trim()
  .min(1, "Nomor WhatsApp wajib diisi.")
  .refine((value) => {
    const cleaned = value.replace(/[\s.\-()]/g, "");
    return /^(\+62|62|0)8\d{7,12}$/.test(cleaned);
  }, "Format nomor WhatsApp belum valid. Gunakan nomor Indonesia, contoh 0812-3456-7890.");

export const publicDoctorSchema = z.object({
  id: uuidSchema,
  full_name: z.string(),
  specialty: z.string().nullable(),
  bio: z.string().nullable(),
  avatar_path: z.string().nullable(),
});

export const publicServiceSchema = z.object({
  id: uuidSchema,
  name: z.string(),
  description: z.string().nullable(),
  duration_minutes: z.number().int(),
  display_price_amount: z.number().nullable(),
  display_price_currency: z.string(),
});

export const publicDoctorServiceSchema = z.object({
  doctor_id: uuidSchema,
  service_id: uuidSchema,
});

export const publicClinicCatalogSchema = z.object({
  doctors: z.array(publicDoctorSchema),
  services: z.array(publicServiceSchema),
  doctor_services: z.array(publicDoctorServiceSchema),
});

export const fetchAvailableSlotsSchema = z.object({
  slug: slugSchema,
  doctor_id: uuidSchema,
  service_id: uuidSchema,
  date: isoDateSchema,
});

export const fetchPublicAvailableSlotsSchema = z.object({
  slug: slugSchema,
  doctor_id: z.union([uuidSchema, z.literal("all")]).optional(),
  service_id: uuidSchema,
  date: isoDateSchema,
});

export const fetchNextAvailableDatesSchema = z.object({
  slug: slugSchema,
  doctor_id: uuidSchema,
  service_id: uuidSchema,
  from_date: isoDateSchema.optional(),
});

export const fetchPublicNextDatesSchema = z.object({
  slug: slugSchema,
  doctor_id: z.union([uuidSchema, z.literal("all")]).optional(),
  service_id: uuidSchema,
  from_date: isoDateSchema.optional(),
});

export const cancelPublicBookingSchema = z.object({
  slug: slugSchema,
  appointment_id: uuidSchema,
  booking_token: z.string().trim().min(16, "Token booking tidak valid."),
});

export const reschedulePublicBookingSchema = z.object({
  slug: slugSchema,
  appointment_id: uuidSchema,
  booking_token: z.string().trim().min(16, "Token booking tidak valid."),
  new_starts_at: z
    .string()
    .datetime({ offset: true, message: "Silakan pilih jadwal jam baru yang tersedia." }),
});

export const createPublicBookingSchema = z.object({
  slug: slugSchema,
  doctor_id: uuidSchema,
  service_id: uuidSchema,
  starts_at: z.string().datetime({ offset: true, message: "Silakan pilih jam kunjungan yang tersedia." }),
  patient_name: z.string().trim().min(2, "Nama wajib diisi (minimal 2 huruf).").max(120),
  patient_phone: phoneSchema,
  patient_email: optionalEmailSchema,
  patient_notes: z.string().trim().max(500).optional().or(z.literal("")),
});

export const createPublicBookingV2Schema = z.object({
  slug: slugSchema,
  doctor_id: z.union([uuidSchema, z.literal("all")]),
  service_id: uuidSchema,
  starts_at: z.string().datetime({ offset: true, message: "Silakan pilih jam kunjungan yang tersedia." }),
  patient_name: z.string().trim().min(3, "Nama wajib diisi (minimal 3 huruf).").max(120),
  patient_phone: indonesianWhatsAppSchema,
  patient_email: optionalEmailSchema,
  patient_notes: z.string().trim().max(300, "Catatan singkat maksimal 300 karakter.").optional().or(z.literal("")),
  idempotency_key: z.string().trim().min(8).max(100),
  privacy_consent: z.boolean().refine((val) => val === true, {
    message: "Silakan setujui kebijakan privasi dan syarat booking terlebih dahulu.",
  }),
  whatsapp_reminder_consent: z.boolean(),
});

export const lookupPublicBookingSchema = z.object({
  slug: slugSchema,
  booking_code: z
    .string()
    .trim()
    .min(4, "Masukkan kode booking yang valid.")
    .max(24, "Kode booking terlalu panjang."),
  patient_phone: indonesianWhatsAppSchema,
});

export type PublicDoctor = z.infer<typeof publicDoctorSchema>;
export type PublicService = z.infer<typeof publicServiceSchema>;
export type PublicDoctorService = z.infer<typeof publicDoctorServiceSchema>;
export type PublicClinicCatalog = z.infer<typeof publicClinicCatalogSchema>;
export type FetchAvailableSlotsInput = z.infer<typeof fetchAvailableSlotsSchema>;
export type FetchPublicAvailableSlotsInput = z.infer<typeof fetchPublicAvailableSlotsSchema>;
export type FetchNextAvailableDatesInput = z.infer<typeof fetchNextAvailableDatesSchema>;
export type FetchPublicNextDatesInput = z.infer<typeof fetchPublicNextDatesSchema>;
export type CancelPublicBookingInput = z.infer<typeof cancelPublicBookingSchema>;
export type ReschedulePublicBookingInput = z.infer<typeof reschedulePublicBookingSchema>;
export type CreatePublicBookingInput = z.infer<typeof createPublicBookingSchema>;
export type CreatePublicBookingV2Input = z.infer<typeof createPublicBookingV2Schema>;
export type LookupPublicBookingInput = z.infer<typeof lookupPublicBookingSchema>;
