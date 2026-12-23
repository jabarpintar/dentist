import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { StaffManager } from "@/features/staff/components/StaffManager";
import { listClinicStaff } from "@/features/staff/queries/staff-queries";
import { getActiveClinicContext } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Staff",
};

export default async function DashboardStaffPage() {
  const context = await getActiveClinicContext();
  if (!context) {
    redirect("/onboarding");
  }

  const staff = await listClinicStaff(context.clinicId);

  return (
    <>
      <PageHeader
        title="Staff & Roles"
        description="View clinic team members and manage role assignments."
      />
      <StaffManager
        staff={staff}
        currentUserId={context.user.id}
        canManage={context.role === "clinic_admin"}
      />
    </>
  );
}
