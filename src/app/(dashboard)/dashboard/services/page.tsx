import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { ServicesManager } from "@/features/services/components/ServicesManager";
import { listClinicServices } from "@/features/services/queries/service-queries";
import { canAccessDashboardRoute } from "@/lib/auth/rbac";
import { getActiveClinicContext } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Layanan",
};

export default async function DashboardServicesPage() {
  const context = await getActiveClinicContext();
  if (!context) {
    redirect("/onboarding");
  }
  if (!canAccessDashboardRoute(context.role, "/dashboard/services")) {
    redirect("/dashboard");
  }

  const services = await listClinicServices(context.clinicId);

  return (
    <>
      <PageHeader
        title="Layanan Perawatan"
        description="Kelola daftar tindakan gigi, durasi janji temu, dan estimasi biaya."
      />
      <ServicesManager services={services} canManage={context.role === "clinic_admin"} />
    </>
  );
}
