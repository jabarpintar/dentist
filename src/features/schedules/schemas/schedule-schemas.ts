import { z } from "zod";
import { isoDateSchema, timeOfDaySchema, uuidSchema } from "@/lib/validation/primitives";

export const DAY_OF_WEEK_LABELS: readonly string[] = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

function normalizeTimeForComparison(value: string): string {
  return value.length === 5 ? `${value}:00` : value;
}

export const createWeeklyScheduleSchema = z
  .object({
    doctor_id: uuidSchema,
    day_of_week: z.coerce.number().int().min(0).max(6),
    start_time: timeOfDaySchema,
    end_time: timeOfDaySchema,
  })
  .refine(
    (data) =>
      normalizeTimeForComparison(data.end_time) > normalizeTimeForComparison(data.start_time),
    {
      message: "End time must be after start time.",
      path: ["end_time"],
    }
  );

export const deleteScheduleSchema = z.object({
  id: uuidSchema,
});

export const createScheduleOverrideSchema = z
  .object({
    doctor_id: uuidSchema,
    override_date: isoDateSchema,
    is_day_off: z.boolean(),
    start_time: timeOfDaySchema.optional().or(z.literal("")),
    end_time: timeOfDaySchema.optional().or(z.literal("")),
    reason: z.string().trim().max(250).optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (!data.is_day_off) {
      if (!data.start_time) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Start time is required for custom hours.",
          path: ["start_time"],
        });
      }
      if (!data.end_time) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "End time is required for custom hours.",
          path: ["end_time"],
        });
      }
      if (
        data.start_time &&
        data.end_time &&
        normalizeTimeForComparison(data.end_time) <= normalizeTimeForComparison(data.start_time)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "End time must be after start time.",
          path: ["end_time"],
        });
      }
    }
  });

export const deleteScheduleOverrideSchema = z.object({
  id: uuidSchema,
});

export type CreateWeeklyScheduleInput = z.infer<typeof createWeeklyScheduleSchema>;
export type DeleteScheduleInput = z.infer<typeof deleteScheduleSchema>;
export type CreateScheduleOverrideInput = z.infer<typeof createScheduleOverrideSchema>;
export type DeleteScheduleOverrideInput = z.infer<typeof deleteScheduleOverrideSchema>;
