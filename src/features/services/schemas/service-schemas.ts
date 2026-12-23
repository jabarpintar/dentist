import { z } from "zod";
import { uuidSchema } from "@/lib/validation/primitives";

export const CURRENCY_OPTIONS = ["IDR", "USD", "SGD"] as const;

export const serviceFormSchema = z.object({
  name: z.string().trim().min(2, "Service name must be at least 2 characters.").max(120),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
  duration_minutes: z.coerce
    .number()
    .int()
    .min(5, "Duration must be at least 5 minutes.")
    .max(480, "Duration cannot exceed 480 minutes."),
  display_price_amount: z
    .union([
      z.literal(""),
      z.coerce
        .number()
        .min(0, "Price cannot be negative.")
        .max(9999999999, "Price is too large."),
    ])
    .optional(),
  display_price_currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, "Currency must be a 3-letter ISO code."),
});

export const updateServiceSchema = serviceFormSchema.extend({
  id: uuidSchema,
});

export const toggleServiceActiveSchema = z.object({
  id: uuidSchema,
  is_active: z.boolean(),
});

export type ServiceFormInput = z.infer<typeof serviceFormSchema>;
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;
export type ToggleServiceActiveInput = z.infer<typeof toggleServiceActiveSchema>;
