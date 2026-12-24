import { z } from "zod";
import { optionalEmailSchema, phoneSchema, slugSchema } from "@/lib/validation/primitives";

function isValidTimeZone(value: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export const COMMON_TIMEZONES = [
  "Asia/Jakarta",
  "Asia/Makassar",
  "Asia/Jayapura",
  "Asia/Singapore",
  "UTC",
] as const;

export const SLOT_INTERVAL_OPTIONS = [5, 10, 15, 20, 30, 60] as const;
export const BUFFER_MINUTE_OPTIONS = [0, 5, 10, 15, 20, 30] as const;

export const createClinicSchema = z.object({
  name: z.string().trim().min(2, "Clinic name must be at least 2 characters.").max(120),
  slug: slugSchema,
  timezone: z
    .string()
    .trim()
    .min(1, "Timezone is required.")
    .refine(isValidTimeZone, "Enter a valid IANA timezone."),
  phone: phoneSchema.optional().or(z.literal("")),
  email: optionalEmailSchema,
  address: z.string().trim().max(500).optional().or(z.literal("")),
});

export const updateClinicSettingsSchema = createClinicSchema.extend({
  description: z.string().trim().max(1000).optional().or(z.literal("")),
  google_review_url: z
    .string()
    .trim()
    .url("Masukkan URL Google Review yang valid (diawali https://).")
    .max(500)
    .optional()
    .or(z.literal("")),
  slot_interval_minutes: z.coerce
    .number()
    .int()
    .refine(
      (value) => (SLOT_INTERVAL_OPTIONS as readonly number[]).includes(value),
      "Slot interval must be 5, 10, 15, 20, 30, or 60 minutes."
    ),
  buffer_minutes: z.coerce
    .number()
    .int()
    .min(0, "Buffer time cannot be negative.")
    .max(60, "Buffer time cannot exceed 60 minutes."),
  min_booking_notice_minutes: z.coerce
    .number()
    .int()
    .min(0, "Minimum notice cannot be negative.")
    .max(10080, "Minimum notice cannot exceed 7 days (10080 minutes)."),
  max_booking_advance_days: z.coerce
    .number()
    .int()
    .min(1, "Advance booking window must be at least 1 day.")
    .max(365, "Advance booking window cannot exceed 365 days."),
  doctor_can_manage_own_overrides: z.boolean(),
});

export type CreateClinicInput = z.infer<typeof createClinicSchema>;
export type UpdateClinicSettingsInput = z.infer<typeof updateClinicSettingsSchema>;
