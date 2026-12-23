import { z } from "zod";
import {
  isoDateSchema,
  optionalEmailSchema,
  phoneSchema,
  slugSchema,
  uuidSchema,
} from "@/lib/validation/primitives";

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

export const fetchNextAvailableDatesSchema = z.object({
  slug: slugSchema,
  doctor_id: uuidSchema,
  service_id: uuidSchema,
  from_date: isoDateSchema.optional(),
});

export const cancelPublicBookingSchema = z.object({
  slug: slugSchema,
  appointment_id: uuidSchema,
  booking_token: z.string().trim().min(16, "Invalid booking token."),
});

export const reschedulePublicBookingSchema = z.object({
  slug: slugSchema,
  appointment_id: uuidSchema,
  booking_token: z.string().trim().min(16, "Invalid booking token."),
  new_starts_at: z
    .string()
    .datetime({ offset: true, message: "Please select a new available time slot." }),
});

export const createPublicBookingSchema = z.object({
  slug: slugSchema,
  doctor_id: uuidSchema,
  service_id: uuidSchema,
  starts_at: z.string().datetime({ offset: true, message: "Please select an available time slot." }),
  patient_name: z.string().trim().min(2, "Full name must be at least 2 characters.").max(120),
  patient_phone: phoneSchema,
  patient_email: optionalEmailSchema,
  patient_notes: z.string().trim().max(500).optional().or(z.literal("")),
});

export type PublicDoctor = z.infer<typeof publicDoctorSchema>;
export type PublicService = z.infer<typeof publicServiceSchema>;
export type PublicDoctorService = z.infer<typeof publicDoctorServiceSchema>;
export type PublicClinicCatalog = z.infer<typeof publicClinicCatalogSchema>;
export type FetchAvailableSlotsInput = z.infer<typeof fetchAvailableSlotsSchema>;
export type FetchNextAvailableDatesInput = z.infer<typeof fetchNextAvailableDatesSchema>;
export type CancelPublicBookingInput = z.infer<typeof cancelPublicBookingSchema>;
export type ReschedulePublicBookingInput = z.infer<typeof reschedulePublicBookingSchema>;
export type CreatePublicBookingInput = z.infer<typeof createPublicBookingSchema>;
