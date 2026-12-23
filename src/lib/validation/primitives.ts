import { z } from "zod";
import { isReservedSlug } from "@/lib/constants/slugs";

export const uuidSchema = z.string().uuid();

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Slug must be at least 3 characters.")
  .max(63, "Slug must be at most 63 characters.")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and single hyphens only.")
  .refine((value) => !isReservedSlug(value), "This slug is reserved.");

export const phoneSchema = z
  .string()
  .trim()
  .min(6, "Phone number is too short.")
  .max(32, "Phone number is too long.")
  .refine(
    (value) => value.replace(/[^0-9]/g, "").length >= 6,
    "Phone number must contain at least 6 digits."
  );

export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format.");

export const timeOfDaySchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, "Time must use HH:MM format.");

export const optionalEmailSchema = z
  .string()
  .trim()
  .email("Enter a valid email address.")
  .max(254)
  .optional()
  .or(z.literal(""));
