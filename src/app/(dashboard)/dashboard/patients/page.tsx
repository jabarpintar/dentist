import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { PatientsManager } from "@/features/patients/components/PatientsManager";
import { listClinicPatients } from "@/features/patients/queries/patient-queries";
import { getActiveClinicContext } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Patients",
};

export default async function DashboardPatientsPage() {
  const context = await getActiveClinicContext();
  if (!context) {
    redirect("/onboarding");
  }

  const patients = await listClinicPatients(context.clinicId);
  const canManage = context.role === "clinic_admin" || context.role === "receptionist";

  return (
    <>
      <PageHeader
        title="Patients"
        description="Clinic-scoped patient contact directory and booking history summary."
      />
      <PatientsManager
        patients={patients}
        clinicTimezone={context.clinicTimezone}
        canManage={canManage}
      />
    </>
  );
}
