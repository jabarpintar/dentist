import type { Metadata } from "next";
import { LoginForm } from "@/features/auth/components/LoginForm";
import { getSafeInternalRedirect } from "@/lib/utils/safe-redirect";

export const metadata: Metadata = {
  title: "Sign in",
};

interface LoginPageProps {
  searchParams: Promise<{ next?: string; error?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextPath = params.next ? getSafeInternalRedirect(params.next, "/dashboard") : undefined;
  const initialError =
    params.error === "auth_callback_failed"
      ? "Authentication link is invalid or expired. Please try again."
      : undefined;

  return <LoginForm nextPath={nextPath} initialError={initialError} />;
}
