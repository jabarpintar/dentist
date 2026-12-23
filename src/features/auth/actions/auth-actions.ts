"use server";

import { redirect } from "next/navigation";
import { getPublicEnv } from "@/lib/env/public";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSafeInternalRedirect } from "@/lib/utils/safe-redirect";
import { fail, type ActionResult } from "@/types/action";
import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
  type ForgotPasswordInput,
  type LoginInput,
  type ResetPasswordInput,
  type SignupInput,
} from "@/features/auth/schemas/auth-schemas";

export async function loginAction(
  input: LoginInput,
  nextPath?: string
): Promise<ActionResult<{ redirectTo: string }>> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "VALIDATION_ERROR",
      "Please check the form fields.",
      parsed.error.flatten().fieldErrors
    );
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return fail("UNAUTHORIZED", "Invalid email or password.");
  }

  return {
    ok: true,
    data: {
      redirectTo: getSafeInternalRedirect(nextPath, "/dashboard"),
    },
  };
}

export async function signupAction(
  input: SignupInput
): Promise<ActionResult<{ requiresEmailConfirmation: boolean; redirectTo?: string }>> {
  const parsed = signupSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "VALIDATION_ERROR",
      "Please check the form fields.",
      parsed.error.flatten().fieldErrors
    );
  }

  const env = getPublicEnv();
  const supabase = await createSupabaseServerClient();
  const emailRedirectTo = new URL("/callback?next=/onboarding", env.NEXT_PUBLIC_APP_URL).toString();

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        full_name: parsed.data.fullName,
      },
      emailRedirectTo,
    },
  });

  if (error) {
    if (error.status === 429) {
      return fail("RATE_LIMITED", "Too many attempts. Please wait a moment and try again.");
    }
    return fail("VALIDATION_ERROR", "Unable to create account with the provided details.");
  }

  if (data.session) {
    return {
      ok: true,
      data: {
        requiresEmailConfirmation: false,
        redirectTo: "/onboarding",
      },
    };
  }

  return {
    ok: true,
    data: {
      requiresEmailConfirmation: true,
    },
  };
}

export async function forgotPasswordAction(
  input: ForgotPasswordInput
): Promise<ActionResult<{ sent: true }>> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "VALIDATION_ERROR",
      "Enter a valid email address.",
      parsed.error.flatten().fieldErrors
    );
  }

  const env = getPublicEnv();
  const supabase = await createSupabaseServerClient();
  const redirectTo = new URL("/callback?next=/reset-password", env.NEXT_PUBLIC_APP_URL).toString();

  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo,
  });

  if (error?.status === 429) {
    return fail("RATE_LIMITED", "Too many attempts. Please wait a moment and try again.");
  }

  return {
    ok: true,
    data: { sent: true },
  };
}

export async function resetPasswordAction(
  input: ResetPasswordInput
): Promise<ActionResult<{ redirectTo: string }>> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "VALIDATION_ERROR",
      "Please check the form fields.",
      parsed.error.flatten().fieldErrors
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return fail("UNAUTHORIZED", "Your reset link has expired. Request a new one.");
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return fail("INTERNAL_ERROR", "Unable to update password. Please try again.");
  }

  return {
    ok: true,
    data: { redirectTo: "/dashboard" },
  };
}

export async function signOutAction(): Promise<never> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}
