import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { PatientsManager } from "@/features/patients/components/PatientsManager";
import { listClinicPatients } from "@/features/patients/queries/patient-queries";
import { getActiveClinicContext } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Pasien",
};

export default async function DashboardPatientsPage() {
  const context = await getActiveClinicContext();
  if (!context) {
    redirect("/onboarding");
  }

  const patients = await listClinicPatients(context.clinicId);
  const canManage = context.role === "clinic_admin" || context.role === "receptionist";
  const canViewEmr = context.role === "clinic_admin" || context.role === "doctor";

  return (
    <>
      <PageHeader
        title="Direktori Pasien"
        description="Daftar kontak pasien klinik beserta ringkasan riwayat kunjungan."
      />
      <PatientsManager
        patients={patients}
        clinicTimezone={context.clinicTimezone}
        canManage={canManage}
        canViewEmr={canViewEmr}
      />
    </>
  );
}
