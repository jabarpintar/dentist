import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { BillingWorkspace } from "@/features/billing/components/BillingWorkspace";
import { getClinicBillingData } from "@/features/billing/queries/billing-queries";
import { canAccessDashboardRoute } from "@/lib/auth/rbac";
import { getActiveClinicContext } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Kasir & Kuitansi",
};

export default async function DashboardBillingPage() {
  const context = await getActiveClinicContext();
  if (!context) {
    redirect("/onboarding");
  }
  if (!canAccessDashboardRoute(context.role, "/dashboard/billing")) {
    redirect("/dashboard");
  }

  const data = await getClinicBillingData(context.clinicId);
  const canManage = context.role === "clinic_admin" || context.role === "receptionist";

  return (
    <>
      <PageHeader
        title="Kasir &amp; Kuitansi Digital"
        description="Terbitkan kuitansi perawatan, catat pembayaran Tunai/QRIS/Transfer, cetak PDF, dan kirim tautan Google Review."
      />
      <BillingWorkspace
        data={data}
        clinicName={context.clinicName}
        clinicTimezone={context.clinicTimezone}
        canManage={canManage}
      />
    </>
  );
}
