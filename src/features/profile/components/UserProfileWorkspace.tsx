"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  changeOwnPasswordAction,
  removeOwnAvatarAction,
  updateOwnProfileAction,
  uploadOwnAvatarAction,
} from "@/features/profile/actions/profile-actions";
import type { CurrentUserProfile } from "@/features/profile/queries/profile-queries";
import {
  changePasswordSchema,
  updateProfileSchema,
  type ChangePasswordInput,
  type UpdateProfileInput,
} from "@/features/profile/schemas/profile-schemas";

interface UserProfileWorkspaceProps {
  profile: CurrentUserProfile;
  roleLabel: string;
  clinicName?: string;
}

export function UserProfileWorkspace({
  profile,
  roleLabel,
  clinicName,
}: UserProfileWorkspaceProps) {
  const router = useRouter();
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const profileForm = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      full_name: profile.full_name,
    },
  });

  const passwordForm = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      new_password: "",
      confirm_password: "",
    },
  });

  function onSaveProfile(values: UpdateProfileInput) {
    setErrorMessage(null);
    setStatusMessage(null);

    startTransition(async () => {
      const result = await updateOwnProfileAction(values);
      if (!result.ok) {
        if (result.fieldErrors?.full_name?.[0]) {
          profileForm.setError("full_name", { message: result.fieldErrors.full_name[0] });
        }
        setErrorMessage(result.message);
        return;
      }

      setStatusMessage("Profil Anda berhasil diperbarui.");
      router.refresh();
    });
  }

  function handleAvatarChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setErrorMessage(null);
    setStatusMessage(null);
    const formData = new FormData();
    formData.set("file", file);

    startTransition(async () => {
      const result = await uploadOwnAvatarAction(formData);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }

      setStatusMessage("Foto profil berhasil diperbarui.");
      router.refresh();
    });
  }

  function handleRemoveAvatar() {
    setErrorMessage(null);
    setStatusMessage(null);

    startTransition(async () => {
      const result = await removeOwnAvatarAction();
      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }
      setStatusMessage("Foto profil dihapus.");
      router.refresh();
    });
  }

  function onChangePassword(values: ChangePasswordInput) {
    setErrorMessage(null);
    setStatusMessage(null);

    startTransition(async () => {
      const result = await changeOwnPasswordAction(values);
      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }
      passwordForm.reset();
      setStatusMessage("Kata sandi berhasil diperbarui.");
    });
  }

  const initials = (profile.full_name || profile.email || "U")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-6">
      {errorMessage ? (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      {statusMessage ? (
        <Alert>
          <AlertDescription>{statusMessage}</AlertDescription>
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Foto &amp; Identitas Akun</CardTitle>
              <CardDescription>
                {clinicName ? `${clinicName} · ` : ""}
                {profile.email}
              </CardDescription>
            </div>
            <Badge variant="secondary">{roleLabel}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-wrap items-center gap-4">
            {profile.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.avatar_url}
                alt={profile.full_name || "Avatar"}
                className="h-16 w-16 rounded-full border border-border object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-border bg-primary/10 text-base font-semibold text-primary">
                {initials}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={handleAvatarChange}
                disabled={isPending}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={() => fileInputRef.current?.click()}
              >
                {isPending ? "Mengunggah..." : profile.avatar_url ? "Ganti Foto" : "Unggah Foto"}
              </Button>
              {profile.avatar_url ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isPending}
                  onClick={handleRemoveAvatar}
                >
                  Hapus Foto
                </Button>
              ) : null}
            </div>
          </div>

          <Form {...profileForm}>
            <form onSubmit={profileForm.handleSubmit(onSaveProfile)} className="space-y-4" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={profileForm.control}
                  name="full_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nama Lengkap</FormLabel>
                      <FormControl>
                        <Input placeholder="Nama tampilan Anda" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">Email Akun</label>
                  <Input value={profile.email} disabled readOnly />
                </div>
              </div>

              <div className="flex justify-end">
                <Button type="submit" size="sm" disabled={isPending}>
                  {isPending ? "Menyimpan..." : "Simpan Perubahan Profil"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      {profile.auth_provider === "email" ? (
        <Card>
          <CardHeader>
            <CardTitle>Keamanan Kata Sandi</CardTitle>
            <CardDescription>
              Perbarui kata sandi akun Anda secara berkala untuk menjaga keamanan workspace klinik.
            </CardDescription>
          </CardHeader>
          <Form {...passwordForm}>
            <form onSubmit={passwordForm.handleSubmit(onChangePassword)} noValidate>
              <CardContent className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={passwordForm.control}
                  name="new_password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Kata Sandi Baru</FormLabel>
                      <FormControl>
                        <Input type="password" autoComplete="new-password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={passwordForm.control}
                  name="confirm_password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Konfirmasi Kata Sandi Baru</FormLabel>
                      <FormControl>
                        <Input type="password" autoComplete="new-password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
              <CardFooter className="justify-end">
                <Button type="submit" variant="outline" size="sm" disabled={isPending}>
                  {isPending ? "Memperbarui..." : "Perbarui Kata Sandi"}
                </Button>
              </CardFooter>
            </form>
          </Form>
        </Card>
      ) : null}
    </div>
  );
}
