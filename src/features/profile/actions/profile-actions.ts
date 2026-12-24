"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  getLogoExtensionForMime,
  isAllowedLogoMimeType,
  MAX_CLINIC_LOGO_BYTES,
  USER_AVATARS_BUCKET,
} from "@/lib/supabase/storage";
import { fail, mapPostgresError, type ActionResult } from "@/types/action";
import {
  changePasswordSchema,
  updateProfileSchema,
  type ChangePasswordInput,
  type UpdateProfileInput,
} from "@/features/profile/schemas/profile-schemas";

function revalidateProfilePaths(): void {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/profile");
  revalidatePath("/dashboard/staff");
  revalidatePath("/portal");
}

export async function updateOwnProfileAction(input: UpdateProfileInput): Promise<ActionResult> {
  const parsed = updateProfileSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "VALIDATION_ERROR",
      "Periksa kembali data profil Anda.",
      parsed.error.flatten().fieldErrors
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return fail("UNAUTHORIZED", "Silakan masuk terlebih dahulu.");
  }

  const { error } = await supabase
    .from("profiles")
    .upsert({ id: user.id, full_name: parsed.data.full_name }, { onConflict: "id" });

  if (error) {
    return mapPostgresError(error);
  }

  await supabase.auth.updateUser({
    data: { full_name: parsed.data.full_name },
  });

  revalidateProfilePaths();
  return { ok: true, data: undefined };
}

export async function uploadOwnAvatarAction(
  formData: FormData
): Promise<ActionResult<{ avatarPath: string }>> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return fail("UNAUTHORIZED", "Silakan masuk terlebih dahulu.");
  }

  const rawFile = formData.get("file");
  if (!(rawFile instanceof File)) {
    return fail("VALIDATION_ERROR", "Pilih file foto terlebih dahulu.");
  }
  if (!isAllowedLogoMimeType(rawFile.type)) {
    return fail("VALIDATION_ERROR", "Foto profil harus berformat PNG, JPEG, atau WebP.");
  }
  if (rawFile.size <= 0 || rawFile.size > MAX_CLINIC_LOGO_BYTES) {
    return fail("VALIDATION_ERROR", "Ukuran foto profil maksimal 2 MB.");
  }

  const { data: current } = await supabase
    .from("profiles")
    .select("avatar_path")
    .eq("id", user.id)
    .maybeSingle();

  const ext = getLogoExtensionForMime(rawFile.type);
  const objectPath = `${user.id}/avatar-${crypto.randomUUID()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(USER_AVATARS_BUCKET)
    .upload(objectPath, rawFile, {
      contentType: rawFile.type,
      upsert: false,
    });

  if (uploadError) {
    return fail("INTERNAL_ERROR", "Gagal mengunggah foto profil. Silakan coba lagi.");
  }

  const { error: updateError } = await supabase
    .from("profiles")
    .upsert({ id: user.id, avatar_path: objectPath }, { onConflict: "id" });

  if (updateError) {
    await supabase.storage.from(USER_AVATARS_BUCKET).remove([objectPath]);
    return mapPostgresError(updateError);
  }

  if (current?.avatar_path && current.avatar_path.startsWith(`${user.id}/`)) {
    await supabase.storage.from(USER_AVATARS_BUCKET).remove([current.avatar_path]);
  }

  revalidateProfilePaths();
  return { ok: true, data: { avatarPath: objectPath } };
}

export async function removeOwnAvatarAction(): Promise<ActionResult> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return fail("UNAUTHORIZED", "Silakan masuk terlebih dahulu.");
  }

  const { data: current } = await supabase
    .from("profiles")
    .select("avatar_path")
    .eq("id", user.id)
    .maybeSingle();

  const { error } = await supabase
    .from("profiles")
    .update({ avatar_path: null })
    .eq("id", user.id);

  if (error) {
    return mapPostgresError(error);
  }

  if (current?.avatar_path && current.avatar_path.startsWith(`${user.id}/`)) {
    await supabase.storage.from(USER_AVATARS_BUCKET).remove([current.avatar_path]);
  }

  revalidateProfilePaths();
  return { ok: true, data: undefined };
}

export async function changeOwnPasswordAction(input: ChangePasswordInput): Promise<ActionResult> {
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "VALIDATION_ERROR",
      "Periksa kembali isian kata sandi baru Anda.",
      parsed.error.flatten().fieldErrors
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return fail("UNAUTHORIZED", "Silakan masuk terlebih dahulu.");
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.new_password,
  });

  if (error) {
    return fail("INTERNAL_ERROR", "Gagal memperbarui kata sandi. Silakan coba lagi.");
  }

  return { ok: true, data: undefined };
}
