import { z } from "zod";
import { uuidSchema } from "@/lib/validation/primitives";

export const doctorFormSchema = z.object({
  full_name: z.string().trim().min(2, "Doctor name must be at least 2 characters.").max(120),
  specialty: z.string().trim().max(120).optional().or(z.literal("")),
  bio: z.string().trim().max(1000).optional().or(z.literal("")),
  member_id: uuidSchema.optional().or(z.literal("")),
  service_ids: z.array(uuidSchema),
});

export const updateDoctorSchema = doctorFormSchema.extend({
  id: uuidSchema,
});

export const toggleDoctorActiveSchema = z.object({
  id: uuidSchema,
  is_active: z.boolean(),
});

export type DoctorFormInput = z.infer<typeof doctorFormSchema>;
export type UpdateDoctorInput = z.infer<typeof updateDoctorSchema>;
export type ToggleDoctorActiveInput = z.infer<typeof toggleDoctorActiveSchema>;
