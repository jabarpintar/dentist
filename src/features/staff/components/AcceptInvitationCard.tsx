"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
import { acceptStaffInvitationAction } from "@/features/staff/actions/staff-actions";
import type { ClinicInvitationPreview } from "@/features/staff/queries/staff-queries";
import { CLINIC_ROLE_LABELS } from "@/lib/constants/clinic";

interface AcceptInvitationCardProps {
  token: string;
  preview: ClinicInvitationPreview;
  signedInEmail: string | null;
}

export function AcceptInvitationCard({
  token,
  preview,
  signedInEmail,
}: AcceptInvitationCardProps) {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const nextPath = `/invite/${encodeURIComponent(token)}`;
  const isInvalid = preview.is_accepted || preview.is_expired;

  function handleAccept() {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await acceptStaffInvitationAction({ token });
      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    });
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Join {preview.clinic_name}</CardTitle>
          <Badge variant="secondary">{CLINIC_ROLE_LABELS[preview.role]}</Badge>
        </div>
        <CardDescription>
          Invitation for <span className="font-medium text-foreground">{preview.email}</span>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {errorMessage ? (
          <Alert variant="destructive">
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        ) : null}

        {preview.is_accepted ? (
          <Alert>
            <AlertDescription>This invitation has already been accepted.</AlertDescription>
          </Alert>
        ) : preview.is_expired ? (
          <Alert variant="destructive">
            <AlertDescription>
              This invitation has expired. Ask a clinic administrator for a new invite link.
            </AlertDescription>
          </Alert>
        ) : signedInEmail ? (
          <p className="text-muted-foreground">
            Signed in as <span className="font-medium text-foreground">{signedInEmail}</span>. Click
            below to join <span className="font-medium text-foreground">{preview.clinic_name}</span>{" "}
            as {CLINIC_ROLE_LABELS[preview.role]}.
          </p>
        ) : (
          <p className="text-muted-foreground">
            Sign in or create an account to accept your invitation to{" "}
            <span className="font-medium text-foreground">{preview.clinic_name}</span>.
          </p>
        )}
      </CardContent>
      <CardFooter className="flex flex-wrap justify-end gap-2">
        {isInvalid ? (
          <Button asChild variant="outline" size="sm">
            <Link href="/login">Go to sign in</Link>
          </Button>
        ) : signedInEmail ? (
          <Button type="button" onClick={handleAccept} disabled={isPending} className="w-full">
            {isPending ? "Joining clinic..." : "Accept invitation"}
          </Button>
        ) : (
          <>
            <Button asChild variant="outline" size="sm">
              <Link href={`/signup?next=${encodeURIComponent(nextPath)}`}>Create account</Link>
            </Button>
            <Button asChild size="sm">
              <Link href={`/login?next=${encodeURIComponent(nextPath)}`}>Sign in</Link>
            </Button>
          </>
        )}
      </CardFooter>
    </Card>
  );
}
