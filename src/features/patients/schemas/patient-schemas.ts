import { z } from "zod";
import { optionalEmailSchema, phoneSchema, uuidSchema } from "@/lib/validation/primitives";

export const patientFormSchema = z.object({
  full_name: z.string().trim().min(2, "Full name must be at least 2 characters.").max(120),
  phone: phoneSchema,
  email: optionalEmailSchema,
});

export const updatePatientSchema = patientFormSchema.extend({
  id: uuidSchema,
});

export type PatientFormInput = z.infer<typeof patientFormSchema>;
export type UpdatePatientInput = z.infer<typeof updatePatientSchema>;
