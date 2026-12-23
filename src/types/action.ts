export type ActionErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR";

export type ActionFailure = {
  ok: false;
  code: ActionErrorCode;
  message: string;
  fieldErrors?: Record<string, string[]>;
};

export type ActionResult<T = void> = { ok: true; data: T } | ActionFailure;

export function fail(
  code: ActionErrorCode,
  message: string,
  fieldErrors?: Record<string, string[]>
): ActionFailure {
  return fieldErrors ? { ok: false, code, message, fieldErrors } : { ok: false, code, message };
}

export function mapPostgresError(error: { code?: string | null }): ActionFailure {
  switch (error.code) {
    case "23505":
      return fail("CONFLICT", "A record with the same unique value already exists.");
    case "23P01":
      return fail("CONFLICT", "The requested time slot conflicts with an existing record.");
    case "23503":
    case "22023":
    case "23514":
      return fail("VALIDATION_ERROR", "The submitted data violates a domain constraint.");
    case "42501":
      return fail("FORBIDDEN", "You do not have permission to perform this action.");
    case "P0002":
      return fail("NOT_FOUND", "The requested resource was not found.");
    default:
      return fail("INTERNAL_ERROR", "An unexpected error occurred. Please try again.");
  }
}
