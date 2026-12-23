import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { StaffManager } from "@/features/staff/components/StaffManager";
import {
  listClinicStaff,
  listPendingStaffInvitations,
} from "@/features/staff/queries/staff-queries";
import { getActiveClinicContext } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Staff",
};

export default async function DashboardStaffPage() {
  const context = await getActiveClinicContext();
  if (!context) {
    redirect("/onboarding");
  }

  const canManage = context.role === "clinic_admin";
  const [staff, invitations] = await Promise.all([
    listClinicStaff(context.clinicId),
    canManage ? listPendingStaffInvitations(context.clinicId) : Promise.resolve([]),
  ]);

  return (
    <>
      <PageHeader
        title="Staff & Roles"
        description="Invite clinic team members and manage role assignments."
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
