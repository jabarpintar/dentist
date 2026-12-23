import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ClinicLogoCard } from "@/features/clinics/components/ClinicLogoCard";
import { ClinicSettingsForm } from "@/features/clinics/components/ClinicSettingsForm";
import { ShareBookingCard } from "@/features/clinics/components/ShareBookingCard";
import { getClinicSettings } from "@/features/clinics/queries/clinic-queries";
import { getActiveClinicContext } from "@/lib/auth/session";
import { getClinicAssetPublicUrl } from "@/lib/supabase/storage";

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

  const logoUrl = getClinicAssetPublicUrl(clinic.logo_path);

  return (
    <>
      <PageHeader
        title="Clinic Settings"
        description="Configure your public clinic identity, contact details, and booking window rules."
      />
      <ShareBookingCard clinicSlug={clinic.slug} />
      <ClinicLogoCard clinicName={clinic.name} logoUrl={logoUrl} />
      <ClinicSettingsForm clinic={clinic} />
    </>
  );
}
