import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { DoctorsManager } from "@/features/doctors/components/DoctorsManager";
import {
  listClinicDoctors,
  listLinkableClinicMembers,
} from "@/features/doctors/queries/doctor-queries";
import { listClinicServices } from "@/features/services/queries/service-queries";
import { canAccessDashboardRoute } from "@/lib/auth/rbac";
import { getActiveClinicContext } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Dokter",
};

export default async function DashboardDoctorsPage() {
  const context = await getActiveClinicContext();
  if (!context) {
    redirect("/onboarding");
  }
  if (!canAccessDashboardRoute(context.role, "/dashboard/doctors")) {
    redirect("/dashboard");
  }

  const [doctors, services, members] = await Promise.all([
    listClinicDoctors(context.clinicId),
    listClinicServices(context.clinicId),
    listLinkableClinicMembers(context.clinicId),
  ]);

  return (
    <>
      <PageHeader
        title="Tim Dokter"
        description="Kelola profil dokter gigi, status tampil di halaman publik, dan layanan yang ditangani."
      />
      <DoctorsManager
        doctors={doctors}
        services={services.map((service) => ({
          id: service.id,
          name: service.name,
          is_active: service.is_active,
        }))}
        members={members}
        canManage={context.role === "clinic_admin"}
      />
    </>
  );
}
