import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { signOutAction } from "@/features/auth/actions/auth-actions";
import { getActiveClinicContext, requireAuthenticatedUser } from "@/lib/auth/session";
import { CLINIC_ROLE_LABELS } from "@/lib/constants/clinic";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function DashboardHomePage() {
  await requireAuthenticatedUser();
  const context = await getActiveClinicContext();

  if (!context) {
    redirect("/onboarding");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col gap-6 px-6 py-12">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">{context.clinicName}</h1>
            <Badge variant="secondary">{CLINIC_ROLE_LABELS[context.role]}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {context.clinicTimezone} · Public slug: /{context.clinicSlug}
          </p>
        </div>
        <form action={signOutAction}>
          <Button type="submit" variant="outline" size="sm">
            Sign out
          </Button>
        </form>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Workspace ready</CardTitle>
          <CardDescription>
            Signed in as {context.user.email}. Clinic management modules (doctors, services,
            schedules, and appointments) will be added in the next stage.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline" size="sm">
            <Link href={`/${context.clinicSlug}`}>Preview booking URL</Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
