import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ClinicSettingsForm } from "@/features/clinics/components/ClinicSettingsForm";
import { getClinicSettings } from "@/features/clinics/queries/clinic-queries";
import { getActiveClinicContext } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Clinic Settings",
};

export default async function DashboardSettingsPage() {
  const context = await getActiveClinicContext();
  if (!context) {
    redirect("/onboarding");
  }

  if (context.role !== "clinic_admin") {
    return (
      <>
        <PageHeader
          title="Clinic Settings"
          description="Only clinic administrators can update clinic profile and booking rules."
        />
        <Alert variant="destructive">
          <AlertDescription>
            You do not have permission to manage clinic settings. Contact a clinic administrator if
            changes are needed.
          </AlertDescription>
        </Alert>
      </>
    );
  }

  const clinic = await getClinicSettings(context.clinicId);
  if (!clinic) {
    notFound();
  }

  return (
    <>
      <PageHeader
        title="Clinic Settings"
        description="Configure your public clinic identity, contact details, and booking window rules."
      />
      <ClinicSettingsForm clinic={clinic} />
    </>
  );
}
