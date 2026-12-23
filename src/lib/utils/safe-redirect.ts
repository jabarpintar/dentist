export function getSafeInternalRedirect(rawPath: string | null | undefined, fallback = "/dashboard"): string {
  if (!rawPath || !rawPath.startsWith("/") || rawPath.startsWith("//")) {
    return fallback;
  }
  return rawPath;
}
