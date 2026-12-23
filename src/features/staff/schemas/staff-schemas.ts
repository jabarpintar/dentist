import { z } from "zod";
import { uuidSchema } from "@/lib/validation/primitives";

export const updateStaffMemberSchema = z.object({
  id: uuidSchema,
  role: z.enum(["clinic_admin", "doctor", "receptionist"]),
  is_active: z.boolean(),
});

export type UpdateStaffMemberInput = z.infer<typeof updateStaffMemberSchema>;
