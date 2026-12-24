"use client";

import * as React from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

interface GoogleSignInButtonProps {
  nextPath: string;
  label?: string;
  variant?: "default" | "outline";
  className?: string;
}

export function GoogleSignInButton({
  nextPath,
  label = "Lanjutkan dengan Google (Gmail)",
  variant = "outline",
  className,
}: GoogleSignInButtonProps) {
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);

  async function handleGoogleSignIn() {
    setErrorMessage(null);
    setIsLoading(true);

    try {
      const supabase = createSupabaseBrowserClient();
      const redirectTo = `${window.location.origin}/callback?next=${encodeURIComponent(nextPath)}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: {
            prompt: "select_account",
          },
        },
      });

      if (error) {
        setErrorMessage(
          "Login Google belum aktif atau terjadi kendala koneksi. Anda tetap bisa melanjutkan booking tanpa login."
        );
        setIsLoading(false);
      }
    } catch {
      setErrorMessage("Tidak dapat memulai login Google saat ini. Silakan coba lagi.");
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant={variant}
        className={className}
        disabled={isLoading}
        onClick={() => void handleGoogleSignIn()}
      >
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.07 7.93-2.86l-3.88-3c-1.07.72-2.45 1.15-4.05 1.15-3.12 0-5.76-2.11-6.7-4.95H1.3v3.09A12 12 0 0 0 12 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.3 14.34a7.2 7.2 0 0 1 0-4.68V6.57H1.3a12 12 0 0 0 0 10.86l4-3.09z"
          />
          <path
            fill="#EA4335"
            d="M12 4.71c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.3 6.57l4 3.09c.94-2.84 3.58-4.95 6.7-4.95z"
          />
        </svg>
        <span>{isLoading ? "Mengarahkan ke Google..." : label}</span>
      </Button>

      {errorMessage ? (
        <Alert variant="destructive">
          <AlertDescription className="text-xs">{errorMessage}</AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
}
