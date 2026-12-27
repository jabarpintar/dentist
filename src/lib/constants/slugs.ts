export const RESERVED_SLUGS = [
  "api",
  "auth",
  "login",
  "signup",
  "forgot-password",
  "reset-password",
  "onboarding",
  "invite",
  "portal",
  "callback",
  "dashboard",
  "admin",
  "settings",
  "book",
  "booking",
  "privasi",
  "syarat-booking",
  "kebijakan-pembatalan",
  "static",
  "assets",
  "health",
  "www",
  "app",
] as const;

const reservedSlugSet = new Set<string>(RESERVED_SLUGS);

export function isReservedSlug(slug: string): boolean {
  return reservedSlugSet.has(slug.toLowerCase());
}
