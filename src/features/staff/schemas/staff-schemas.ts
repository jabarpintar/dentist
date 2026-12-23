import { z } from "zod";
import { uuidSchema } from "@/lib/validation/primitives";

export const updateStaffMemberSchema = z.object({
  id: uuidSchema,
  role: z.enum(["clinic_admin", "doctor", "receptionist"]),
  is_active: z.boolean(),
});

export const createStaffInvitationSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(254),
  role: z.enum(["clinic_admin", "doctor", "receptionist"]),
});

export const revokeStaffInvitationSchema = z.object({
  id: uuidSchema,
});

export const acceptStaffInvitationSchema = z.object({
  token: z.string().trim().min(16, "Invalid invitation link."),
});

export type UpdateStaffMemberInput = z.infer<typeof updateStaffMemberSchema>;
export type CreateStaffInvitationInput = z.infer<typeof createStaffInvitationSchema>;
export type RevokeStaffInvitationInput = z.infer<typeof revokeStaffInvitationSchema>;
export type AcceptStaffInvitationInput = z.infer<typeof acceptStaffInvitationSchema>;
