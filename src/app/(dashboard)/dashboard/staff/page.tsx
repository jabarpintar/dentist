import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { StaffManager } from "@/features/staff/components/StaffManager";
import {
  listClinicStaff,
  listPendingStaffInvitations,
} from "@/features/staff/queries/staff-queries";
import { canAccessDashboardRoute } from "@/lib/auth/rbac";
import { getActiveClinicContext } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Tim & Peran",
};

export default async function DashboardStaffPage() {
  const context = await getActiveClinicContext();
  if (!context) {
    redirect("/onboarding");
  }
  if (!canAccessDashboardRoute(context.role, "/dashboard/staff")) {
    redirect("/dashboard");
  }

  const canManage = context.role === "clinic_admin";
  const [staff, invitations] = await Promise.all([
    listClinicStaff(context.clinicId),
    canManage ? listPendingStaffInvitations(context.clinicId) : Promise.resolve([]),
  ]);

  return (
    <>
      <PageHeader
        title="Tim & Peran Klinik"
        description="Undang anggota tim baru dan atur peran akses di klinik Anda."
      />
      <StaffManager
        staff={staff}
        invitations={invitations}
        currentUserId={context.user.id}
        canManage={canManage}
      />
    </>
  );
}
