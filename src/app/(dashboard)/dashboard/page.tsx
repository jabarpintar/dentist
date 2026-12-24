import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminDashboardView } from "@/features/clinics/components/AdminDashboardView";
import { DoctorDashboardView } from "@/features/clinics/components/DoctorDashboardView";
import { ReceptionistDashboardView } from "@/features/clinics/components/ReceptionistDashboardView";
import {
  getAdminDashboardData,
  getDoctorDashboardData,
  getReceptionistDashboardData,
} from "@/features/clinics/queries/dashboard-queries";
import { getActiveClinicContext } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Ringkasan Dashboard",
};

export default async function DashboardHomePage() {
  const context = await getActiveClinicContext();
  if (!context) {
    redirect("/onboarding");
  }

  if (context.role === "doctor") {
    const data = await getDoctorDashboardData(
      context.clinicId,
      context.memberId,
      context.clinicTimezone
    );
    return <DoctorDashboardView context={context} data={data} />;
  }

  if (context.role === "receptionist") {
    const data = await getReceptionistDashboardData(context.clinicId, context.clinicTimezone);
    return <ReceptionistDashboardView context={context} data={data} />;
  }

  const data = await getAdminDashboardData(context.clinicId, context.clinicTimezone);
  return <AdminDashboardView context={context} data={data} />;
}
