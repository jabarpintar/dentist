import { z } from "zod";
import { optionalEmailSchema, phoneSchema, uuidSchema } from "@/lib/validation/primitives";

export const appointmentStatusSchema = z.enum([
  "pending",
  "confirmed",
  "checked_in",
  "completed",
  "cancelled",
  "no_show",
]);

export const createManualAppointmentSchema = z
  .object({
    service_id: uuidSchema,
    doctor_id: uuidSchema,
    starts_at: z.string().datetime({ offset: true, message: "Please select an available slot." }),
    status: z.enum(["pending", "confirmed"]),
    patient_id: uuidSchema.optional().or(z.literal("")),
    patient_name: z.string().trim().max(120).optional().or(z.literal("")),
    patient_phone: z.string().trim().max(32).optional().or(z.literal("")),
    patient_email: optionalEmailSchema,
    patient_notes: z.string().trim().max(500).optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (!data.patient_id) {
      if (!data.patient_name || data.patient_name.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Patient full name must be at least 2 characters.",
          path: ["patient_name"],
        });
      }
      const phoneCheck = phoneSchema.safeParse(data.patient_phone ?? "");
      if (!phoneCheck.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: phoneCheck.error.issues[0]?.message ?? "Enter a valid phone number.",
          path: ["patient_phone"],
        });
      }
    }
  });

export const updateAppointmentStatusSchema = z.object({
  id: uuidSchema,
  status: appointmentStatusSchema,
  patient_notes: z.string().trim().max(500).optional().or(z.literal("")),
});

export const rescheduleAppointmentSchema = z.object({
  id: uuidSchema,
  starts_at: z.string().datetime({ offset: true, message: "Please select a new time slot." }),
});

export type CreateManualAppointmentInput = z.infer<typeof createManualAppointmentSchema>;
export type UpdateAppointmentStatusInput = z.infer<typeof updateAppointmentStatusSchema>;
export type RescheduleAppointmentInput = z.infer<typeof rescheduleAppointmentSchema>;
