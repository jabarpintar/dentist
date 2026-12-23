import "server-only";
import { getActiveClinicContext, type ActiveClinicContext } from "@/lib/auth/session";
import { fail, type ActionFailure } from "@/types/action";
import type { ClinicRole } from "@/types/database.types";

export type ActionAuthGuardResult =
  | { ok: true; context: ActiveClinicContext }
  | ActionFailure;

export async function requireActionClinicContext(
  allowedRoles?: readonly ClinicRole[],
  forbiddenMessage = "You do not have permission to perform this action."
): Promise<ActionAuthGuardResult> {
  const context = await getActiveClinicContext();
  if (!context) {
    return fail("UNAUTHORIZED", "Please sign in to continue.");
  }

  if (allowedRoles && !allowedRoles.includes(context.role)) {
    return fail("FORBIDDEN", forbiddenMessage);
  }

  return { ok: true, context };
}
