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

export type CreateClinicInput = z.infer<typeof createClinicSchema>;
