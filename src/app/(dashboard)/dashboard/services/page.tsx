import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { ServicesManager } from "@/features/services/components/ServicesManager";
import { listClinicServices } from "@/features/services/queries/service-queries";
import { getActiveClinicContext } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Services",
};

export default async function DashboardServicesPage() {
  const context = await getActiveClinicContext();
  if (!context) {
    redirect("/onboarding");
  }

  const services = await listClinicServices(context.clinicId);

  return (
    <>
      <PageHeader
        title="Services"
        description="Manage bookable dental treatments, appointment durations, and informational pricing."
      />
      <ServicesManager services={services} canManage={context.role === "clinic_admin"} />
    </>
  );
}
