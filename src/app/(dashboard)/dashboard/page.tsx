import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getDashboardOverviewCounts } from "@/features/clinics/queries/clinic-queries";
import { getActiveClinicContext } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function DashboardHomePage() {
  const context = await getActiveClinicContext();
  if (!context) {
    redirect("/onboarding");
  }

  const counts = await getDashboardOverviewCounts(context.clinicId);

  return (
    <>
      <PageHeader
        title="Workspace Overview"
        description={`${context.clinicName} · Timezone: ${context.clinicTimezone}`}
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href={`/${context.clinicSlug}`} target="_blank" rel="noopener noreferrer">
              Preview booking page
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Active Doctors</CardDescription>
            <CardTitle className="text-3xl">{counts.activeDoctorsCount}</CardTitle>
          </CardHeader>
          <CardContent>
            <Button asChild variant="link" className="h-auto p-0">
              <Link href="/dashboard/doctors">Manage doctors</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Active Services</CardDescription>
            <CardTitle className="text-3xl">{counts.activeServicesCount}</CardTitle>
          </CardHeader>
          <CardContent>
            <Button asChild variant="link" className="h-auto p-0">
              <Link href="/dashboard/services">Manage services</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Weekly Schedule Blocks</CardDescription>
            <CardTitle className="text-3xl">{counts.activeSchedulesCount}</CardTitle>
          </CardHeader>
          <CardContent>
            <Button asChild variant="link" className="h-auto p-0">
              <Link href="/dashboard/schedules">Manage schedules</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Master Data Setup Checklist</CardTitle>
          <CardDescription>
            Configure doctors, services, and weekly availability so patients can book open time
            slots on /{context.clinicSlug}.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button asChild size="sm" variant="outline">
            <Link href="/dashboard/doctors">1. Add Doctors</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href="/dashboard/services">2. Add Services</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href="/dashboard/schedules">3. Set Weekly Schedules</Link>
          </Button>
          {context.role === "clinic_admin" ? (
            <Button asChild size="sm" variant="outline">
              <Link href="/dashboard/settings">4. Review Clinic Settings</Link>
            </Button>
          ) : null}
        </CardContent>
      </Card>
    </>
  );
}
