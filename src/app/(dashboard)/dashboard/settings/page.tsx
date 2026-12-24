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
  title: "Pengaturan Klinik",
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
          title="Pengaturan Klinik"
          description="Hanya Admin Klinik yang dapat mengubah profil dan aturan booking klinik."
        />
        <Alert variant="destructive">
          <AlertDescription>
            Anda belum memiliki izin untuk mengelola pengaturan klinik. Hubungi Admin Klinik jika
            ada perubahan yang diperlukan.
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
        title="Pengaturan Klinik"
        description="Kelola identitas klinik publik, info kontak, logo, dan aturan jendela booking."
      />
      <ShareBookingCard clinicSlug={clinic.slug} />
      <ClinicLogoCard clinicName={clinic.name} logoUrl={logoUrl} />
      <ClinicSettingsForm clinic={clinic} />
    </>
  );
}
