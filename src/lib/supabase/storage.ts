import { getPublicEnv } from "@/lib/env/public";

export const CLINIC_ASSETS_BUCKET = "clinic-assets";
export const USER_AVATARS_BUCKET = "user-avatars";
export const MAX_CLINIC_LOGO_BYTES = 2 * 1024 * 1024;
export const ALLOWED_LOGO_MIME_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;

export type AllowedLogoMimeType = (typeof ALLOWED_LOGO_MIME_TYPES)[number];

const EXTENSION_BY_MIME: Record<AllowedLogoMimeType, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

export function isAllowedLogoMimeType(mime: string): mime is AllowedLogoMimeType {
  return (ALLOWED_LOGO_MIME_TYPES as readonly string[]).includes(mime);
}

export function getLogoExtensionForMime(mime: AllowedLogoMimeType): string {
  return EXTENSION_BY_MIME[mime];
}

export function getClinicAssetPublicUrl(path: string | null): string | null {
  if (!path || path.includes("..") || path.startsWith("/")) {
    return null;
  }

  const baseUrl = getPublicEnv().NEXT_PUBLIC_SUPABASE_URL.replace(/\/+$/, "");
  const encodedPath = path
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");

  return `${baseUrl}/storage/v1/object/public/${CLINIC_ASSETS_BUCKET}/${encodedPath}`;
}

export function getUserAvatarPublicUrl(path: string | null): string | null {
  if (!path || path.includes("..") || path.startsWith("/")) {
    return null;
  }

  const baseUrl = getPublicEnv().NEXT_PUBLIC_SUPABASE_URL.replace(/\/+$/, "");
  const encodedPath = path
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");

  return `${baseUrl}/storage/v1/object/public/${USER_AVATARS_BUCKET}/${encodedPath}`;
}
