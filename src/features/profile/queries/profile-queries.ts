import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getUserAvatarPublicUrl } from "@/lib/supabase/storage";

export interface CurrentUserProfile {
  id: string;
  email: string;
  full_name: string;
  avatar_path: string | null;
  avatar_url: string | null;
  auth_provider: string;
}

export async function getCurrentUserProfile(): Promise<CurrentUserProfile | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, avatar_path")
    .eq("id", user.id)
    .maybeSingle();

  const metaName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : typeof user.user_metadata?.name === "string"
        ? user.user_metadata.name
        : "";

  const provider =
    typeof user.app_metadata?.provider === "string" ? user.app_metadata.provider : "email";

  return {
    id: user.id,
    email: user.email ?? "",
    full_name: profile?.full_name || metaName || "",
    avatar_path: profile?.avatar_path ?? null,
    avatar_url: getUserAvatarPublicUrl(profile?.avatar_path ?? null),
    auth_provider: provider,
  };
}
