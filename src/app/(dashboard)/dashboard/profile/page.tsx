import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { UserProfileWorkspace } from "@/features/profile/components/UserProfileWorkspace";
import { getCurrentUserProfile } from "@/features/profile/queries/profile-queries";
import { getActiveClinicContext } from "@/lib/auth/session";
import { CLINIC_ROLE_LABELS } from "@/lib/constants/clinic";

export const metadata: Metadata = {
  title: "Profil Saya",
};

export default async function DashboardProfilePage() {
  const [context, profile] = await Promise.all([
    getActiveClinicContext(),
    getCurrentUserProfile(),
  ]);

  if (!context || !profile) {
    redirect("/login");
  }

  return (
    <>
      <PageHeader
        title="Profil Saya"
        description="Kelola foto profil, nama tampilan, dan keamanan akun Anda."
      />
      <UserProfileWorkspace
        profile={profile}
        roleLabel={CLINIC_ROLE_LABELS[context.role]}
        clinicName={context.clinicName}
      />
    </>
  );
}
